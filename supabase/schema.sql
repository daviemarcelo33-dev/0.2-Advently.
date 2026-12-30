-- ============================================================================
-- ADVENTLY — Relational Database Schema & Row Level Security (PostgreSQL/Supabase)
-- Apply this migration in the Supabase SQL Editor after creating your project.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES & APPEARANCE PREFERENCES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text unique not null,
  display_name text not null,
  bio text default '',
  avatar_url text,
  region text not null default 'Global',
  home_church text default '',
  role text not null default 'member' check (role in ('member', 'creator', 'community_admin', 'moderator', 'admin')),
  verification_status text not null default 'unverified' check (verification_status in ('unverified', 'pending', 'verified', 'expired', 'rejected')),
  verified_at timestamptz,
  verification_expires_at timestamptz,
  streak_days integer not null default 0,
  last_devotional_date date,
  is_private boolean not null default false,
  is_official boolean not null default false,
  phone_number text check (phone_number is null or phone_number ~ '^\+[1-9][0-9]{6,14}$'),
  phone_channel text default 'sms' check (phone_channel is null or phone_channel in ('sms', 'whatsapp')),
  phone_verified boolean not null default false,
  phone_verified_at timestamptz,
  follower_count integer not null default 0,
  following_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_profiles_single_official
  on public.profiles (is_official)
  where is_official = true;

create table if not exists public.official_account_config (
  singleton boolean primary key default true check (singleton = true),
  official_profile_id uuid references public.profiles(id) on delete set null,
  official_handle text not null default '@_.skilloo._',
  official_email text not null default 'daviemarcelo33@gmail.com',
  updated_at timestamptz not null default now()
);

insert into public.official_account_config (singleton, official_handle, official_email)
values (true, '@_.skilloo._', 'daviemarcelo33@gmail.com')
on conflict (singleton) do nothing;

create table if not exists public.theme_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  mode text not null default 'system' check (mode in ('light', 'dark', 'system')),
  palette text not null default 'ocean' check (palette in ('ocean', 'forest', 'sunset', 'royal', 'midnight', 'custom')),
  custom_primary text default '#0284c7',
  custom_accent text default '#6366f1',
  text_scale text not null default 'normal' check (text_scale in ('compact', 'normal', 'large', 'xl')),
  feed_density text not null default 'comfortable' check (feed_density in ('compact', 'comfortable', 'editorial')),
  nav_style text not null default 'labeled' check (nav_style in ('labeled', 'minimal', 'floating')),
  reduced_motion boolean not null default false,
  high_contrast boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 2. VERIFICATION REQUESTS (real workflow, never decorative badges)
create table if not exists public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  applicant_type text not null check (applicant_type in ('pastor_leader', 'church_org', 'creator', 'missionary', 'educator')),
  organization text not null,
  evidence_summary text not null,
  supporting_url text,
  status text not null default 'pending' check (status in ('pending', 'under_review', 'approved', 'rejected')),
  reviewer_notes text,
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. SOCIAL GRAPH, POSTS, COMMENTS, REACTIONS, BOOKMARKS
create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  is_auto_hidden boolean not null default false,
  source text not null default 'user' check (source in ('user', 'auto_official')),
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create index if not exists idx_follows_following_id on public.follows (following_id);
create index if not exists idx_follows_follower_visible on public.follows (follower_id) where is_auto_hidden = false;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  category text not null check (category in ('Faith', 'Mission', 'Youth', 'Health', 'Education', 'Family', 'News', 'Entertainment')),
  title text,
  body text not null,
  media_url text,
  media_type text check (media_type in ('image', 'video')),
  scripture_ref text,
  visibility text not null default 'public' check (visibility in ('public', 'followers', 'private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.post_reactions (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction text not null default 'amen' check (reaction in ('amen', 'like', 'pray', 'encourage')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.bookmarks (
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_type text not null check (item_type in ('post', 'short', 'devotional', 'study', 'course', 'track')),
  item_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, item_type, item_id)
);

-- 4. STORIES (24-hour expiring, privacy controlled)
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  media_url text,
  media_type text not null default 'text' check (media_type in ('text', 'image', 'video')),
  caption text not null default '',
  theme_bg text default '#0b1e48',
  privacy text not null default 'public' check (privacy in ('public', 'followers', 'close_circle')),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz not null default now()
);

-- 5. SHORTS / VERTICAL VIDEO
create table if not exists public.shorts (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text default '',
  category text not null,
  video_url text,
  poster_url text,
  duration_seconds integer not null default 30,
  offline_permitted boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.watch_history (
  user_id uuid not null references public.profiles(id) on delete cascade,
  short_id uuid not null references public.shorts(id) on delete cascade,
  watched_at timestamptz not null default now(),
  primary key (user_id, short_id)
);

-- 6. DIRECT & GROUP MESSAGING
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  title text,
  is_group boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'accepted' check (status in ('accepted', 'request', 'declined')),
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  media_url text,
  created_at timestamptz not null default now()
);

-- 7. COMMUNITIES & EVENTS
create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null,
  category text not null,
  region text not null default 'Global',
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  admin_id uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.community_members (
  community_id uuid not null references public.communities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'moderator', 'admin')),
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid references public.profiles(id),
  title text not null,
  event_type text not null,
  description text not null,
  region text not null default 'Global',
  location text not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  is_online boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.event_registrations (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reminder_enabled boolean not null default true,
  registered_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

-- 8. FAITH, STUDY NOTES, COURSES, MISSION & VOLUNTEERING
create table if not exists public.study_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  scripture_ref text not null,
  title text not null,
  content text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.volunteer_signups (
  id uuid primary key default gen_random_uuid(),
  project_id text not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  skills text not null,
  availability text not null,
  status text not null default 'submitted',
  created_at timestamptz not null default now()
);

-- 9. MODERATION, COPYRIGHT, SUPPORT & NOTIFICATIONS
create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null,
  target_id text not null,
  reason text not null,
  details text default '',
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

create table if not exists public.copyright_claims (
  id uuid primary key default gen_random_uuid(),
  claimant_id uuid not null references public.profiles(id) on delete cascade,
  work_title text not null,
  target_ref text not null,
  claim_type text not null check (claim_type in ('ownership', 'licensing', 'attribution', 'takedown')),
  statement text not null,
  status text not null default 'submitted',
  created_at timestamptz not null default now()
);

create table if not exists public.support_cases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  category text not null,
  subject text not null,
  description text not null,
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  category text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.official_account_config enable row level security;
alter table public.theme_preferences enable row level security;
alter table public.verification_requests enable row level security;
alter table public.follows enable row level security;
alter table public.posts enable row level security;
alter table public.post_reactions enable row level security;
alter table public.post_comments enable row level security;
alter table public.bookmarks enable row level security;
alter table public.stories enable row level security;
alter table public.shorts enable row level security;
alter table public.watch_history enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.events enable row level security;
alter table public.event_registrations enable row level security;
alter table public.study_notes enable row level security;
alter table public.volunteer_signups enable row level security;
alter table public.content_reports enable row level security;
alter table public.user_blocks enable row level security;
alter table public.copyright_claims enable row level security;
alter table public.support_cases enable row level security;
alter table public.notifications enable row level security;

-- Core policies
create policy "Public profiles readable" on public.profiles for select using (not is_private or auth.uid() = id);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users manage own theme prefs" on public.theme_preferences for all using (auth.uid() = user_id);
create policy "Users view own verification" on public.verification_requests for select using (auth.uid() = user_id);
create policy "Users submit verification" on public.verification_requests for insert with check (auth.uid() = user_id);
create policy "Public posts readable" on public.posts for select using (visibility = 'public' or author_id = auth.uid());
create policy "Users create own posts" on public.posts for insert with check (auth.uid() = author_id);
create policy "Users modify own posts" on public.posts for update using (auth.uid() = author_id);
create policy "Users delete own posts" on public.posts for delete using (auth.uid() = author_id);
create policy "Active stories readable" on public.stories for select using (expires_at > now() and (privacy = 'public' or author_id = auth.uid()));
create policy "Users manage own stories" on public.stories for insert with check (auth.uid() = author_id);
create policy "Members read conversation messages" on public.messages for select using (
  exists (select 1 from public.conversation_members m where m.conversation_id = messages.conversation_id and m.user_id = auth.uid())
);
create policy "Members send conversation messages" on public.messages for insert with check (
  sender_id = auth.uid() and exists (select 1 from public.conversation_members m where m.conversation_id = messages.conversation_id and m.user_id = auth.uid())
);
create policy "Users manage own bookmarks" on public.bookmarks for all using (auth.uid() = user_id);
create policy "Users manage own study notes" on public.study_notes for all using (auth.uid() = user_id);
create policy "Users manage own watch history" on public.watch_history for all using (auth.uid() = user_id);
create policy "Users manage own blocks" on public.user_blocks for all using (auth.uid() = blocker_id);
create policy "Users read own notifications" on public.notifications for select using (auth.uid() = user_id);
create policy "Users create reports" on public.content_reports for insert with check (auth.uid() = reporter_id);
create policy "Users create copyright claims" on public.copyright_claims for insert with check (auth.uid() = claimant_id);
create policy "Users view own support cases" on public.support_cases for select using (auth.uid() = user_id);
create policy "Users create support cases" on public.support_cases for insert with check (auth.uid() = user_id or user_id is null);
create policy "Visible follows readable" on public.follows for select using (is_auto_hidden = false);
create policy "Users follow others normally" on public.follows for insert with check (
  follower_id = auth.uid() and is_auto_hidden = false and source = 'user' and following_id <> auth.uid()
);
create policy "Users unfollow normal follows" on public.follows for delete using (
  follower_id = auth.uid() and is_auto_hidden = false
);

-- After applying this base schema, also run:
--   supabase/migrations/20261230_official_auto_follow.sql
--   supabase/migrations/20261230_phone_verification.sql
-- to install the auth/profile auto-follow triggers, follower count triggers,
-- secure RPCs (ensure_official_follow, get_my_visible_following, get_official_account_stats),
-- and tamper-proof SMS/WhatsApp phone verification sync.

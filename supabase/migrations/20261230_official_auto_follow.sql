-- ============================================================================
-- ADVENTLY — Automatic Hidden Official Account Following Migration
-- Apply this file in the Supabase SQL Editor (idempotent, safe to re-run).
-- ============================================================================
-- Guarantees:
-- 1. Designates the owner's account (daviemarcelo33@gmail.com) as the single
--    official @_.skilloo._ account — immediately if it already exists, or
--    automatically the moment that email signs up.
-- 2. Every other auth.users signup (email, OAuth, magic link, mobile) and
--    every existing profile automatically follows the official ADVENTLY account.
-- 3. Relationship is stored permanently in public.follows with
--    is_auto_hidden = true and source = 'auto_official'.
-- 4. Primary key (follower_id, following_id) prevents duplicate follows even
--    across repeated sign-ins or concurrent requests.
-- 5. RLS hides auto-follow rows from every user's visible Following list,
--    keeps official_account_config private (no public email exposure), and
--    prevents users from deleting/unfollowing the official relationship.
-- 6. Triggers maintain accurate follower_count (includes auto-follows) and
--    following_count (strictly excludes hidden official auto-follows).
-- ============================================================================

-- 1. Extend profiles with official designation, verification expiry, and trigger-maintained counts
alter table public.profiles
  add column if not exists is_official boolean not null default false,
  add column if not exists follower_count integer not null default 0,
  add column if not exists following_count integer not null default 0,
  add column if not exists verification_expires_at timestamptz;

do $$
begin
  if exists (
    select 1 from pg_constraint
    where conname = 'profiles_verification_status_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles drop constraint profiles_verification_status_check;
  end if;
  alter table public.profiles
    add constraint profiles_verification_status_check
    check (verification_status in ('unverified', 'pending', 'verified', 'expired', 'rejected'));
end $$;

create unique index if not exists idx_profiles_single_official
  on public.profiles (is_official)
  where is_official = true;

-- 2. Private singleton config table (RLS enabled with NO public select policy
--    so the owner's email is never exposed to anonymous/client reads)
create table if not exists public.official_account_config (
  singleton boolean primary key default true check (singleton = true),
  official_profile_id uuid references public.profiles(id) on delete set null,
  official_handle text not null default '@_.skilloo._',
  official_email text not null default 'daviemarcelo33@gmail.com',
  updated_at timestamptz not null default now()
);

alter table public.official_account_config
  add column if not exists official_email text not null default 'daviemarcelo33@gmail.com';

insert into public.official_account_config (singleton, official_handle, official_email)
values (true, '@_.skilloo._', 'daviemarcelo33@gmail.com')
on conflict (singleton) do update
  set official_handle = '@_.skilloo._',
      official_email = 'daviemarcelo33@gmail.com',
      updated_at = now();

alter table public.official_account_config enable row level security;
drop policy if exists "Official config readable" on public.official_account_config;

-- 3. Extend follows table to support permanent, hidden official auto-follows
alter table public.follows
  add column if not exists is_auto_hidden boolean not null default false,
  add column if not exists source text not null default 'user';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'follows_source_check'
      and conrelid = 'public.follows'::regclass
  ) then
    alter table public.follows
      add constraint follows_source_check check (source in ('user', 'auto_official'));
  end if;
end $$;

create index if not exists idx_follows_following_id
  on public.follows (following_id);

create index if not exists idx_follows_follower_visible
  on public.follows (follower_id)
  where is_auto_hidden = false;

-- 4. Lock down follows RLS so auto_official rows stay hidden and permanent
drop policy if exists "Follows readable" on public.follows;
drop policy if exists "Visible follows readable" on public.follows;
create policy "Visible follows readable"
  on public.follows
  for select
  using (is_auto_hidden = false);

drop policy if exists "Users follow others normally" on public.follows;
create policy "Users follow others normally"
  on public.follows
  for insert
  with check (
    follower_id = auth.uid()
    and is_auto_hidden = false
    and source = 'user'
    and following_id <> auth.uid()
  );

drop policy if exists "Users unfollow normal follows" on public.follows;
create policy "Users unfollow normal follows"
  on public.follows
  for delete
  using (
    follower_id = auth.uid()
    and is_auto_hidden = false
  );

-- 5. Helper: Resolve the official ADVENTLY profile UUID
create or replace function public.resolve_official_account_id()
returns uuid
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_email text;
begin
  select official_profile_id, official_email into v_id, v_email
  from public.official_account_config
  where singleton = true
  limit 1;

  if v_id is not null and exists (select 1 from public.profiles where id = v_id) then
    return v_id;
  end if;

  select id into v_id
  from public.profiles
  where is_official = true
  limit 1;

  if v_id is not null then
    return v_id;
  end if;

  if v_email is not null and trim(v_email) <> '' then
    select p.id into v_id
    from public.profiles p
    join auth.users u on u.id = p.id
    where lower(u.email) = lower(trim(v_email))
    limit 1;
    if v_id is not null then
      return v_id;
    end if;
  end if;

  select id into v_id
  from public.profiles
  where lower(ltrim(handle, '@')) = lower(
    ltrim(
      coalesce(
        (select official_handle from public.official_account_config where singleton = true),
        '@_.skilloo._'
      ),
      '@'
    )
  )
  limit 1;

  return v_id;
end;
$$;

-- 6. Guard official/count/role/verification columns from direct client updates:
--    - Official @_.skilloo._ account is permanently verified forever (no expiry).
--    - All other verified subscribers require timely renewal every 365 days.
create or replace function public.protect_profile_official_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Permanent verification lock: the official account can never be unverified, demoted, or expire
  if old.is_official = true then
    new.is_official := true;
    new.verification_status := 'verified';
    new.verified_at := coalesce(old.verified_at, now());
    new.verification_expires_at := null;
    new.role := 'admin';
  else
    -- Non-official subscribers: assign 12-month renewal window when newly verified
    if new.verification_status = 'verified' and new.verification_expires_at is null then
      new.verification_expires_at := now() + interval '365 days';
    end if;
    -- Automatically expire non-official verification past its renewal date
    if new.verification_status = 'verified'
       and new.verification_expires_at is not null
       and new.verification_expires_at <= now() then
      new.verification_status := 'expired';
    end if;
  end if;

  if current_setting('role', true) in ('authenticated', 'anon')
     and coalesce(current_setting('advently.allow_counter_update', true), 'false') <> 'true' then
    new.is_official := old.is_official;
    new.follower_count := old.follower_count;
    new.following_count := old.following_count;
    new.role := old.role;
    new.verification_status := old.verification_status;
    new.verified_at := old.verified_at;
    new.verification_expires_at := old.verification_expires_at;
  end if;
  return new;
end;
$$;

-- Scheduled / on-demand helper to expire non-official verifications past their renewal date
create or replace function public.expire_lapsed_subscriber_verifications()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_updated integer := 0;
begin
  perform set_config('advently.allow_counter_update', 'true', true);
  with lapsed as (
    update public.profiles
    set verification_status = 'expired',
        updated_at = now()
    where is_official = false
      and verification_status = 'verified'
      and verification_expires_at is not null
      and verification_expires_at <= now()
    returning 1
  )
  select count(*)::integer into v_updated from lapsed;
  return v_updated;
end;
$$;

drop trigger if exists trg_protect_profile_official_fields on public.profiles;
create trigger trg_protect_profile_official_fields
  before update on public.profiles
  for each row
  execute function public.protect_profile_official_fields();

-- 7. Recalculate accurate follower/following counts
create or replace function public.recalculate_follow_counts(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user_id is null then
    return;
  end if;

  perform set_config('advently.allow_counter_update', 'true', true);

  update public.profiles p
  set
    follower_count = (
      select count(*)::integer
      from public.follows f
      where f.following_id = p_user_id
    ),
    following_count = (
      select count(*)::integer
      from public.follows f
      where f.follower_id = p_user_id
        and f.is_auto_hidden = false
    )
  where p.id = p_user_id;
end;
$$;

create or replace function public.handle_follow_counts_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    perform public.recalculate_follow_counts(new.follower_id);
    perform public.recalculate_follow_counts(new.following_id);
    return new;
  elsif tg_op = 'DELETE' then
    perform public.recalculate_follow_counts(old.follower_id);
    perform public.recalculate_follow_counts(old.following_id);
    return old;
  elsif tg_op = 'UPDATE' then
    perform public.recalculate_follow_counts(new.follower_id);
    perform public.recalculate_follow_counts(new.following_id);
    if old.follower_id <> new.follower_id then
      perform public.recalculate_follow_counts(old.follower_id);
    end if;
    if old.following_id <> new.following_id then
      perform public.recalculate_follow_counts(old.following_id);
    end if;
    return new;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_follows_update_counts on public.follows;
create trigger trg_follows_update_counts
  after insert or update or delete on public.follows
  for each row
  execute function public.handle_follow_counts_change();

-- 8. Core idempotent auto-follow helper (prevents duplicates and self-follow)
create or replace function public.auto_follow_official_account(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_official_id uuid;
begin
  if p_user_id is null then
    return false;
  end if;

  v_official_id := public.resolve_official_account_id();
  if v_official_id is null or v_official_id = p_user_id then
    return false;
  end if;

  insert into public.follows (follower_id, following_id, is_auto_hidden, source)
  values (p_user_id, v_official_id, true, 'auto_official')
  on conflict (follower_id, following_id) do update
    set is_auto_hidden = true,
        source = 'auto_official'
    where public.follows.is_auto_hidden = false
       or public.follows.source <> 'auto_official';

  perform public.recalculate_follow_counts(v_official_id);
  perform public.recalculate_follow_counts(p_user_id);
  return true;
end;
$$;

-- 9. Promote the designated owner account to official @_.skilloo._ and backfill followers
create or replace function public.promote_official_account_by_id(p_official_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_handle_taken boolean;
begin
  if p_official_id is null then
    return;
  end if;

  perform set_config('advently.allow_counter_update', 'true', true);

  -- Remove any accidental self-follow row
  delete from public.follows
  where follower_id = p_official_id
    and following_id = p_official_id;

  -- Clear any previous official flag
  update public.profiles
  set is_official = false
  where is_official = true
    and id <> p_official_id;

  -- Assign @_.skilloo._ handle if unused by another profile
  select exists(
    select 1 from public.profiles
    where lower(ltrim(handle, '@')) = '_.skilloo._' and id <> p_official_id
  ) into v_handle_taken;

  update public.profiles
  set
    is_official = true,
    role = 'admin',
    verification_status = 'verified',
    verified_at = coalesce(verified_at, now()),
    verification_expires_at = null,
    handle = case when v_handle_taken then handle else '@_.skilloo._' end,
    updated_at = now()
  where id = p_official_id;

  update public.official_account_config
  set official_profile_id = p_official_id,
      updated_at = now()
  where singleton = true;

  perform public.backfill_official_followers();
end;
$$;

-- 10. Backfill helper: registers all existing non-official users as hidden followers
create or replace function public.backfill_official_followers()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_official_id uuid;
  v_added integer := 0;
begin
  v_official_id := public.resolve_official_account_id();
  if v_official_id is null then
    return 0;
  end if;

  with inserted as (
    insert into public.follows (follower_id, following_id, is_auto_hidden, source)
    select p.id, v_official_id, true, 'auto_official'
    from public.profiles p
    where p.id <> v_official_id
    on conflict (follower_id, following_id) do update
      set is_auto_hidden = true,
          source = 'auto_official'
      where public.follows.is_auto_hidden = false
         or public.follows.source <> 'auto_official'
    returning 1
  )
  select count(*)::integer into v_added from inserted;

  perform public.recalculate_follow_counts(v_official_id);
  return v_added;
end;
$$;

create or replace function public.handle_official_config_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.official_profile_id is not null and (tg_op = 'INSERT' or old.official_profile_id is distinct from new.official_profile_id) then
    perform set_config('advently.allow_counter_update', 'true', true);
    update public.profiles set is_official = false where is_official = true and id <> new.official_profile_id;
    update public.profiles set is_official = true, role = 'admin', verification_status = 'verified', verified_at = coalesce(verified_at, now()) where id = new.official_profile_id;
    perform public.backfill_official_followers();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_official_config_backfill on public.official_account_config;
create trigger trg_official_config_backfill
  after insert or update on public.official_account_config
  for each row
  execute function public.handle_official_config_change();

-- 11. Trigger on public.profiles insert
create or replace function public.handle_profile_created_auto_follow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_official_email text;
  v_user_email text;
begin
  select official_email into v_official_email
  from public.official_account_config
  where singleton = true
  limit 1;

  select email into v_user_email
  from auth.users
  where id = new.id;

  if v_official_email is not null and v_user_email is not null and lower(trim(v_user_email)) = lower(trim(v_official_email)) then
    perform public.promote_official_account_by_id(new.id);
  else
    perform public.auto_follow_official_account(new.id);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profile_auto_follow_official on public.profiles;
create trigger trg_profile_auto_follow_official
  after insert on public.profiles
  for each row
  execute function public.handle_profile_created_auto_follow();

-- 12. Trigger on auth.users signup (works for email, OAuth, mobile, magic links)
create or replace function public.handle_auth_user_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_base_handle text;
  v_handle text;
  v_region text;
  v_official_email text;
begin
  select official_email into v_official_email
  from public.official_account_config
  where singleton = true
  limit 1;

  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'ADVENTLY Member'
  );
  v_region := coalesce(nullif(trim(new.raw_user_meta_data->>'region'), ''), 'Global');
  v_base_handle := lower(regexp_replace(v_name, '[^a-zA-Z0-9]', '', 'g'));
  if length(v_base_handle) < 2 then
    v_base_handle := 'member';
  end if;
  v_handle := '@' || left(v_base_handle, 14) || '_' || left(replace(new.id::text, '-', ''), 6);

  insert into public.profiles (id, handle, display_name, region)
  values (new.id, v_handle, v_name, v_region)
  on conflict (id) do nothing;

  if v_official_email is not null and new.email is not null and lower(trim(new.email)) = lower(trim(v_official_email)) then
    perform public.promote_official_account_by_id(new.id);
  else
    perform public.auto_follow_official_account(new.id);
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_advently on auth.users;
create trigger on_auth_user_created_advently
  after insert on auth.users
  for each row
  execute function public.handle_auth_user_created();

-- 13. Secure client-callable RPCs (strictly scoped to auth.uid(), never expose owner email)
create or replace function public.ensure_official_follow()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_email text;
  v_official_email text;
  v_official_id uuid;
  v_count integer := 0;
  v_followed boolean := false;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select email into v_email from auth.users where id = v_uid;
  select official_email into v_official_email from public.official_account_config where singleton = true limit 1;

  -- If the owner signs in and wasn't promoted yet, promote cleanly now
  if v_official_email is not null and v_email is not null and lower(trim(v_email)) = lower(trim(v_official_email)) then
    perform public.promote_official_account_by_id(v_uid);
  end if;

  v_official_id := public.resolve_official_account_id();
  if v_official_id is null then
    return jsonb_build_object('ok', false, 'configured', false, 'follower_count', 0, 'is_official', false);
  end if;

  if v_uid <> v_official_id then
    v_followed := public.auto_follow_official_account(v_uid);
  end if;

  select follower_count into v_count
  from public.profiles
  where id = v_official_id;

  return jsonb_build_object(
    'ok', true,
    'configured', true,
    'official_account_id', v_official_id,
    'followed', v_followed,
    'is_official', (v_uid = v_official_id),
    'follower_count', coalesce(v_count, 0)
  );
end;
$$;

revoke all on function public.ensure_official_follow() from public;
grant execute on function public.ensure_official_follow() to authenticated;

create or replace function public.get_my_visible_following()
returns table (following_id uuid)
language sql
stable
security definer
set search_path = public
as $$
  select f.following_id
  from public.follows f
  where f.follower_id = auth.uid()
    and f.is_auto_hidden = false
    and f.following_id <> coalesce(public.resolve_official_account_id(), '00000000-0000-0000-0000-000000000000'::uuid);
$$;

revoke all on function public.get_my_visible_following() from public;
grant execute on function public.get_my_visible_following() to authenticated;

create or replace function public.get_official_account_stats()
returns table (
  id uuid,
  handle text,
  display_name text,
  follower_count integer
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.handle, p.display_name, p.follower_count
  from public.profiles p
  where p.id = public.resolve_official_account_id()
  limit 1;
$$;

revoke all on function public.get_official_account_stats() from public;
grant execute on function public.get_official_account_stats() to anon, authenticated;

-- Restrict direct execution of internal helpers
revoke all on function public.auto_follow_official_account(uuid) from public, anon, authenticated;
revoke all on function public.promote_official_account_by_id(uuid) from public, anon, authenticated;
revoke all on function public.backfill_official_followers() from public, anon, authenticated;
revoke all on function public.recalculate_follow_counts(uuid) from public, anon, authenticated;
revoke all on function public.resolve_official_account_id() from public;
revoke all on function public.expire_lapsed_subscriber_verifications() from public, anon, authenticated;

-- 14. Automatically promote owner account right now if it already exists in auth.users
do $$
declare
  v_owner_id uuid;
  v_owner_email text;
begin
  select official_email into v_owner_email
  from public.official_account_config
  where singleton = true
  limit 1;

  select id into v_owner_id
  from auth.users
  where lower(email) = lower(trim(v_owner_email))
  limit 1;

  if v_owner_id is not null then
    -- Ensure profile row exists before promoting
    insert into public.profiles (id, handle, display_name, region)
    select
      u.id,
      '@' || left(coalesce(nullif(lower(regexp_replace(coalesce(u.raw_user_meta_data->>'display_name', split_part(u.email, '@', 1)), '[^a-zA-Z0-9]', '', 'g')), ''), 'advently'), 14) || '_' || left(replace(u.id::text, '-', ''), 6),
      coalesce(nullif(trim(u.raw_user_meta_data->>'display_name'), ''), 'ADVENTLY'),
      coalesce(nullif(trim(u.raw_user_meta_data->>'region'), ''), 'Global')
    from auth.users u
    where u.id = v_owner_id
    on conflict (id) do nothing;

    perform public.promote_official_account_by_id(v_owner_id);
  else
    perform public.backfill_official_followers();
  end if;
end $$;

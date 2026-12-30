-- ============================================================================
-- ADVENTLY — Phone Number Verification (SMS & WhatsApp OTP) Migration
-- Apply this file in the Supabase SQL Editor (idempotent, safe to re-run).
-- ============================================================================
-- Guarantees:
-- 1. Stores phone_number (E.164 validated), preferred phone_channel
--    ('sms' | 'whatsapp'), phone_verified, and phone_verified_at on public.profiles.
-- 2. Prevents two accounts from claiming the same verified phone number.
-- 3. Blocks client-side spoofing of phone_verified / phone_verified_at —
--    verification status is synced strictly from auth.users.phone_confirmed_at
--    or a server-verified service_role update.
-- ============================================================================

alter table public.profiles
  add column if not exists phone_number text,
  add column if not exists phone_channel text default 'sms',
  add column if not exists phone_verified boolean not null default false,
  add column if not exists phone_verified_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_phone_number_e164_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_phone_number_e164_check
      check (phone_number is null or phone_number ~ '^\+[1-9][0-9]{6,14}$');
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_phone_channel_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_phone_channel_check
      check (phone_channel is null or phone_channel in ('sms', 'whatsapp'));
  end if;
end $$;

create unique index if not exists idx_profiles_unique_verified_phone
  on public.profiles (phone_number)
  where phone_number is not null and phone_verified = true;

-- Prevent clients from self-marking phone_verified = true via REST API
create or replace function public.protect_profile_phone_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('role', true) in ('service_role', 'postgres', 'supabase_admin') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.phone_verified := false;
    new.phone_verified_at := null;
    return new;
  end if;

  -- On UPDATE by an authenticated client, preserve existing verified state
  -- unless the phone number itself was changed (which resets verification).
  if new.phone_number is distinct from old.phone_number then
    new.phone_verified := false;
    new.phone_verified_at := null;
  else
    new.phone_verified := old.phone_verified;
    new.phone_verified_at := old.phone_verified_at;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_phone_fields on public.profiles;
create trigger trg_protect_profile_phone_fields
  before insert or update on public.profiles
  for each row execute function public.protect_profile_phone_fields();

-- Sync confirmed phone numbers automatically from Supabase Auth (SMS / WhatsApp OTP)
create or replace function public.sync_profile_phone_from_auth()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_e164 text;
  v_channel text;
begin
  if new.phone is null or trim(new.phone) = '' then
    return new;
  end if;

  v_e164 := case
    when left(trim(new.phone), 1) = '+' then trim(new.phone)
    else '+' || regexp_replace(new.phone, '\D', '', 'g')
  end;

  v_channel := lower(coalesce(new.raw_user_meta_data ->> 'phone_channel', 'sms'));
  if v_channel not in ('sms', 'whatsapp') then
    v_channel := 'sms';
  end if;

  if v_e164 ~ '^\+[1-9][0-9]{6,14}$' then
    update public.profiles
    set
      phone_number = v_e164,
      phone_channel = v_channel,
      phone_verified = (new.phone_confirmed_at is not null),
      phone_verified_at = new.phone_confirmed_at,
      updated_at = now()
    where id = new.id;
  end if;

  return new;
exception
  when unique_violation then
    return new;
end;
$$;

drop trigger if exists trg_sync_profile_phone_from_auth on auth.users;
create trigger trg_sync_profile_phone_from_auth
  after insert or update of phone, phone_confirmed_at on auth.users
  for each row execute function public.sync_profile_phone_from_auth();

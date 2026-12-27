-- ============================================================================
-- ShubhVivah - All-India Multi-Community Matrimony Schema (Supabase)
-- ============================================================================
-- Run this entire script in your NEW Supabase project's SQL Editor.
-- It creates:
--   1. Tables: profiles, profile_contacts, profile_photos, partner_preferences,
--      interests, shortlists, profile_views, blocks, reports,
--      conversations, messages, admins
--   2. Strict Row Level Security (RLS) & explicit authenticated GRANTS
--   3. Privacy isolation: phone/email NEVER stored in public profiles table;
--      only owner or mutually accepted (non-blocked) match can read contacts
--   4. Storage bucket 'profile-photos' with owner-scoped upload/delete RLS
--   5. Supabase Realtime enabled for instant 1-to-1 chat
--   6. SECURITY INVOKER RPCs for atomic interest/match/chat/block/admin actions
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

-- Public-safe biodata (NO phone or email stored here!)
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  profile_code text not null unique default ('SV' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 7))),
  created_for text not null default 'Self'
    check (created_for in ('Self', 'Son', 'Daughter', 'Brother', 'Sister', 'Friend', 'Relative')),
  full_name text not null check (length(trim(full_name)) >= 2),
  gender text not null check (gender in ('Male', 'Female', 'Other')),
  dob date not null,
  height_cm integer check (height_cm is null or (height_cm >= 120 and height_cm <= 230)),
  marital_status text not null default 'Never Married'
    check (marital_status in ('Never Married', 'Divorced', 'Widowed', 'Awaiting Divorce', 'Annulled')),
  religion text not null default 'Hindu',
  community text not null default 'Open to All',
  sub_community text,
  mother_tongue text not null default 'Hindi',
  country text not null default 'India',
  state text not null default 'Delhi',
  city text not null default 'New Delhi',
  education text,
  education_detail text,
  occupation text,
  company text,
  annual_income_lpa numeric(6, 2) check (annual_income_lpa is null or annual_income_lpa >= 0),
  work_location text,
  diet text default 'Vegetarian'
    check (diet is null or diet in ('Vegetarian', 'Non-Vegetarian', 'Eggetarian', 'Jain', 'Vegan')),
  smoke text default 'No' check (smoke is null or smoke in ('No', 'Occasionally', 'Yes')),
  drink text default 'No' check (drink is null or drink in ('No', 'Occasionally', 'Yes')),
  family_type text default 'Nuclear' check (family_type is null or family_type in ('Nuclear', 'Joint', 'Other')),
  family_values text default 'Moderate' check (family_values is null or family_values in ('Traditional', 'Moderate', 'Liberal')),
  family_status text default 'Middle Class'
    check (family_status is null or family_status in ('Middle Class', 'Upper Middle Class', 'Rich / Affluent')),
  father_occupation text,
  mother_occupation text,
  siblings text,
  about_me text,
  primary_photo_path text,
  photo_privacy text not null default 'all' check (photo_privacy in ('all', 'accepted_only')),
  is_verified boolean not null default false,
  is_hidden boolean not null default false,
  is_suspended boolean not null default false,
  onboarding_completed boolean not null default false,
  last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Strictly private contact details (readable ONLY by owner or accepted match!)
create table if not exists public.profile_contacts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  phone text check (phone is null or phone ~ '^[0-9]{10}$'),
  whatsapp text check (whatsapp is null or whatsapp ~ '^[0-9]{10}$'),
  contact_person text default 'Self',
  updated_at timestamptz not null default now()
);

-- Photos metadata (files stored in 'profile-photos' Storage bucket)
create table if not exists public.profile_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null unique,
  is_primary boolean not null default false,
  visibility text not null default 'all' check (visibility in ('all', 'accepted_only')),
  is_approved boolean not null default true,
  created_at timestamptz not null default now()
);

-- Partner preferences for compatibility scoring & smart matching
create table if not exists public.partner_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  min_age integer not null default 21 check (min_age >= 18 and min_age <= 80),
  max_age integer not null default 35 check (max_age >= 18 and max_age <= 80),
  min_height_cm integer not null default 150 check (min_height_cm >= 120 and min_height_cm <= 230),
  max_height_cm integer not null default 195 check (max_height_cm >= 120 and max_height_cm <= 230),
  marital_statuses text[] not null default array['Never Married'],
  religions text[] not null default array['Open to All'],
  communities text[] not null default array['Open to All'],
  mother_tongues text[] not null default array['Open to All'],
  states text[] not null default array['Open to All'],
  diets text[] not null default array['Open to All'],
  min_income_lpa numeric(6, 2) default 0 check (min_income_lpa is null or min_income_lpa >= 0),
  about_partner text,
  updated_at timestamptz not null default now(),
  constraint chk_pref_age check (max_age >= min_age),
  constraint chk_pref_height check (max_height_cm >= min_height_cm)
);

-- Express Interest / Match requests
create table if not exists public.interests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  receiver_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  message text,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  constraint chk_interest_not_self check (sender_id <> receiver_id),
  constraint uq_interest_pair unique (sender_id, receiver_id)
);

-- Shortlisted / Bookmarked profiles
create table if not exists public.shortlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  target_user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint chk_shortlist_not_self check (user_id <> target_user_id),
  constraint uq_shortlist_pair unique (user_id, target_user_id)
);

-- Profile Views ("Who Viewed Me")
create table if not exists public.profile_views (
  id uuid primary key default gen_random_uuid(),
  viewer_id uuid not null references auth.users(id) on delete cascade,
  viewed_id uuid not null references auth.users(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  constraint chk_view_not_self check (viewer_id <> viewed_id),
  constraint uq_view_pair unique (viewer_id, viewed_id)
);

-- Blocked Users
create table if not exists public.blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint chk_block_not_self check (blocker_id <> blocked_id),
  constraint uq_block_pair unique (blocker_id, blocked_id)
);

-- Reports / Safety Moderation
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reported_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('Fake Profile', 'Inappropriate Photo', 'Harassment', 'Spam / Scam', 'Already Married', 'Other')),
  details text,
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed', 'action_taken')),
  created_at timestamptz not null default now(),
  constraint chk_report_not_self check (reporter_id <> reported_id)
);

-- 1-to-1 Conversations (canonical ordering: user_a < user_b)
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references auth.users(id) on delete cascade,
  user_b uuid not null references auth.users(id) on delete cascade,
  last_message_preview text,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint chk_conv_order check (user_a < user_b),
  constraint uq_conv_pair unique (user_a, user_b)
);

-- Real-time Chat Messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (length(trim(body)) >= 1 and length(body) <= 2000),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Admin users (add your own user_id manually in SQL Editor to become admin!)
-- Example: insert into public.admins (user_id) values ('YOUR-AUTH-USER-UUID');
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. INDEXES
-- ----------------------------------------------------------------------------

create index if not exists idx_profiles_gender_hidden on public.profiles (gender, is_hidden, is_suspended);
create index if not exists idx_profiles_religion_city on public.profiles (religion, state, city);
create index if not exists idx_profiles_dob on public.profiles (dob);
create index if not exists idx_profiles_last_active on public.profiles (last_active_at desc);
create index if not exists idx_photos_user on public.profile_photos (user_id, is_primary desc, created_at desc);
create index if not exists idx_interests_sender on public.interests (sender_id, status);
create index if not exists idx_interests_receiver on public.interests (receiver_id, status);
create index if not exists idx_shortlists_user on public.shortlists (user_id);
create index if not exists idx_views_viewed on public.profile_views (viewed_id, viewed_at desc);
create index if not exists idx_blocks_blocker on public.blocks (blocker_id);
create index if not exists idx_blocks_blocked on public.blocks (blocked_id);
create index if not exists idx_conv_user_a on public.conversations (user_a, last_message_at desc);
create index if not exists idx_conv_user_b on public.conversations (user_b, last_message_at desc);
create index if not exists idx_messages_conv_created on public.messages (conversation_id, created_at asc);

-- ----------------------------------------------------------------------------
-- 3. HELPER FUNCTIONS (SECURITY DEFINER for clean, fast RLS checks)
-- ----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.is_blocked_between(p_user1 uuid, p_user2 uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = p_user1 and blocked_id = p_user2)
       or (blocker_id = p_user2 and blocked_id = p_user1)
  );
$$;

create or replace function public.is_accepted_match(p_user1 uuid, p_user2 uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.interests
    where status = 'accepted'
      and (
        (sender_id = p_user1 and receiver_id = p_user2)
        or (sender_id = p_user2 and receiver_id = p_user1)
      )
  ) and not public.is_blocked_between(p_user1, p_user2);
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_blocked_between(uuid, uuid) from public;
revoke all on function public.is_accepted_match(uuid, uuid) from public;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_blocked_between(uuid, uuid) to authenticated;
grant execute on function public.is_accepted_match(uuid, uuid) to authenticated;

-- Updated_at trigger helper
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_contacts_updated_at on public.profile_contacts;
create trigger trg_contacts_updated_at
  before update on public.profile_contacts
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_prefs_updated_at on public.partner_preferences;
create trigger trg_prefs_updated_at
  before update on public.partner_preferences
  for each row execute function public.handle_updated_at();

-- Auto-update conversation preview when a message is sent
create or replace function public.handle_new_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
  set
    last_message_preview = left(trim(new.body), 80),
    last_message_at = new.created_at
  where id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists trg_messages_after_insert on public.messages;
create trigger trg_messages_after_insert
  after insert on public.messages
  for each row execute function public.handle_new_message();

-- Auto-create empty profile + contact + preferences shell on signup
create or replace function public.handle_new_matrimony_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_gender text;
  v_created_for text;
  v_phone text;
  v_dob date;
  v_pref_min_age integer;
  v_pref_max_age integer;
begin
  v_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'New Member');
  v_gender := coalesce(new.raw_user_meta_data ->> 'gender', 'Male');
  if v_gender not in ('Male', 'Female', 'Other') then v_gender := 'Male'; end if;

  v_created_for := coalesce(new.raw_user_meta_data ->> 'created_for', 'Self');
  if v_created_for not in ('Self', 'Son', 'Daughter', 'Brother', 'Sister', 'Friend', 'Relative') then
    v_created_for := 'Self';
  end if;

  v_phone := nullif(regexp_replace(coalesce(new.raw_user_meta_data ->> 'phone', ''), '\D', '', 'g'), '');
  if v_phone is not null and v_phone !~ '^[0-9]{10}$' then v_phone := null; end if;

  begin
    v_dob := (new.raw_user_meta_data ->> 'dob')::date;
  exception when others then
    v_dob := date '1997-01-01';
  end;
  if v_dob is null then v_dob := date '1997-01-01'; end if;

  if v_gender = 'Male' then
    v_pref_min_age := 21; v_pref_max_age := 30;
  else
    v_pref_min_age := 23; v_pref_max_age := 34;
  end if;

  insert into public.profiles (user_id, full_name, gender, created_for, dob, onboarding_completed)
  values (new.id, v_name, v_gender, v_created_for, v_dob, false)
  on conflict (user_id) do nothing;

  insert into public.profile_contacts (user_id, email, phone, whatsapp)
  values (new.id, new.email, v_phone, v_phone)
  on conflict (user_id) do nothing;

  insert into public.partner_preferences (user_id, min_age, max_age)
  values (new.id, v_pref_min_age, v_pref_max_age)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_matrimony_user();

-- ----------------------------------------------------------------------------
-- 4. TABLE GRANTS & ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

grant usage on schema public to authenticated;
grant select, insert, update, delete on table
  public.profiles,
  public.profile_contacts,
  public.profile_photos,
  public.partner_preferences,
  public.interests,
  public.shortlists,
  public.profile_views,
  public.blocks,
  public.reports,
  public.conversations,
  public.messages,
  public.admins
to authenticated;

alter table public.profiles enable row level security;
alter table public.profile_contacts enable row level security;
alter table public.profile_photos enable row level security;
alter table public.partner_preferences enable row level security;
alter table public.interests enable row level security;
alter table public.shortlists enable row level security;
alter table public.profile_views enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.admins enable row level security;

-- PROFILES
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or (
      not is_hidden
      and not is_suspended
      and not public.is_blocked_between(auth.uid(), user_id)
    )
  );

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin" on public.profiles
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- Prevent normal users from setting their own is_verified or is_suspended flags
create or replace function public.protect_profile_admin_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    new.is_verified := old.is_verified;
    new.is_suspended := old.is_suspended;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_admin_fields on public.profiles;
create trigger trg_protect_profile_admin_fields
  before update on public.profiles
  for each row execute function public.protect_profile_admin_fields();

-- PROFILE_CONTACTS (strictly private!)
drop policy if exists "contacts_select_authorized" on public.profile_contacts;
create policy "contacts_select_authorized" on public.profile_contacts
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or public.is_accepted_match(auth.uid(), user_id)
  );

drop policy if exists "contacts_insert_own" on public.profile_contacts;
create policy "contacts_insert_own" on public.profile_contacts
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "contacts_update_own" on public.profile_contacts;
create policy "contacts_update_own" on public.profile_contacts
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- PROFILE_PHOTOS
drop policy if exists "photos_select_authorized" on public.profile_photos;
create policy "photos_select_authorized" on public.profile_photos
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or (
      is_approved
      and not public.is_blocked_between(auth.uid(), user_id)
      and (visibility = 'all' or public.is_accepted_match(auth.uid(), user_id))
    )
  );

drop policy if exists "photos_insert_own" on public.profile_photos;
create policy "photos_insert_own" on public.profile_photos
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "photos_update_own_or_admin" on public.profile_photos;
create policy "photos_update_own_or_admin" on public.profile_photos
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "photos_delete_own_or_admin" on public.profile_photos;
create policy "photos_delete_own_or_admin" on public.profile_photos
  for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- PARTNER_PREFERENCES
drop policy if exists "prefs_select_own" on public.partner_preferences;
create policy "prefs_select_own" on public.partner_preferences
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "prefs_insert_own" on public.partner_preferences;
create policy "prefs_insert_own" on public.partner_preferences
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "prefs_update_own" on public.partner_preferences;
create policy "prefs_update_own" on public.partner_preferences
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- INTERESTS
drop policy if exists "interests_select_participant" on public.interests;
create policy "interests_select_participant" on public.interests
  for select to authenticated
  using (sender_id = auth.uid() or receiver_id = auth.uid() or public.is_admin());

drop policy if exists "interests_insert_sender" on public.interests;
create policy "interests_insert_sender" on public.interests
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and sender_id <> receiver_id
    and not public.is_blocked_between(sender_id, receiver_id)
  );

drop policy if exists "interests_update_receiver" on public.interests;
create policy "interests_update_receiver" on public.interests
  for update to authenticated
  using (receiver_id = auth.uid() or sender_id = auth.uid())
  with check (receiver_id = auth.uid() or sender_id = auth.uid());

drop policy if exists "interests_delete_sender" on public.interests;
create policy "interests_delete_sender" on public.interests
  for delete to authenticated
  using (sender_id = auth.uid() or receiver_id = auth.uid());

-- SHORTLISTS
drop policy if exists "shortlists_select_own" on public.shortlists;
create policy "shortlists_select_own" on public.shortlists
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "shortlists_insert_own" on public.shortlists;
create policy "shortlists_insert_own" on public.shortlists
  for insert to authenticated with check (user_id = auth.uid() and user_id <> target_user_id);

drop policy if exists "shortlists_delete_own" on public.shortlists;
create policy "shortlists_delete_own" on public.shortlists
  for delete to authenticated using (user_id = auth.uid());

-- PROFILE_VIEWS
drop policy if exists "views_select_own_or_viewed" on public.profile_views;
create policy "views_select_own_or_viewed" on public.profile_views
  for select to authenticated
  using (viewer_id = auth.uid() or viewed_id = auth.uid());

drop policy if exists "views_insert_own" on public.profile_views;
create policy "views_insert_own" on public.profile_views
  for insert to authenticated
  with check (viewer_id = auth.uid() and viewer_id <> viewed_id);

drop policy if exists "views_update_own" on public.profile_views;
create policy "views_update_own" on public.profile_views
  for update to authenticated
  using (viewer_id = auth.uid())
  with check (viewer_id = auth.uid());

-- BLOCKS
drop policy if exists "blocks_select_own" on public.blocks;
create policy "blocks_select_own" on public.blocks
  for select to authenticated using (blocker_id = auth.uid());

drop policy if exists "blocks_insert_own" on public.blocks;
create policy "blocks_insert_own" on public.blocks
  for insert to authenticated with check (blocker_id = auth.uid() and blocker_id <> blocked_id);

drop policy if exists "blocks_delete_own" on public.blocks;
create policy "blocks_delete_own" on public.blocks
  for delete to authenticated using (blocker_id = auth.uid());

-- REPORTS
drop policy if exists "reports_select_own_or_admin" on public.reports;
create policy "reports_select_own_or_admin" on public.reports
  for select to authenticated using (reporter_id = auth.uid() or public.is_admin());

drop policy if exists "reports_insert_own" on public.reports;
create policy "reports_insert_own" on public.reports
  for insert to authenticated with check (reporter_id = auth.uid() and reporter_id <> reported_id);

drop policy if exists "reports_update_admin" on public.reports;
create policy "reports_update_admin" on public.reports
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- CONVERSATIONS
drop policy if exists "conv_select_participant" on public.conversations;
create policy "conv_select_participant" on public.conversations
  for select to authenticated
  using (
    (user_a = auth.uid() or user_b = auth.uid())
    and not public.is_blocked_between(user_a, user_b)
  );

drop policy if exists "conv_insert_matched" on public.conversations;
create policy "conv_insert_matched" on public.conversations
  for insert to authenticated
  with check (
    (user_a = auth.uid() or user_b = auth.uid())
    and user_a < user_b
    and public.is_accepted_match(user_a, user_b)
  );

-- MESSAGES
drop policy if exists "messages_select_participant" on public.messages;
create policy "messages_select_participant" on public.messages
  for select to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.user_a = auth.uid() or c.user_b = auth.uid())
        and not public.is_blocked_between(c.user_a, c.user_b)
    )
  );

drop policy if exists "messages_insert_participant" on public.messages;
create policy "messages_insert_participant" on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.user_a = auth.uid() or c.user_b = auth.uid())
        and public.is_accepted_match(c.user_a, c.user_b)
    )
  );

drop policy if exists "messages_update_read" on public.messages;
create policy "messages_update_read" on public.messages
  for update to authenticated
  using (
    sender_id <> auth.uid()
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.user_a = auth.uid() or c.user_b = auth.uid())
    )
  )
  with check (sender_id <> auth.uid());

-- ADMINS
drop policy if exists "admins_select_self" on public.admins;
create policy "admins_select_self" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 5. ATOMIC RPC FUNCTIONS (SECURITY INVOKER)
-- ----------------------------------------------------------------------------

-- Send interest safely (blocks duplicates & reversed pending duplicates)
create or replace function public.send_interest(
  p_receiver_id uuid,
  p_message text default null
)
returns public.interests
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_row public.interests;
begin
  if v_me is null then raise exception 'Not authenticated'; end if;
  if v_me = p_receiver_id then raise exception 'Cannot send interest to yourself'; end if;
  if public.is_blocked_between(v_me, p_receiver_id) then
    raise exception 'Unable to send interest to this member';
  end if;

  -- Check if receiver already sent a pending interest -> auto-accept or notify
  select * into v_row from public.interests
  where sender_id = p_receiver_id and receiver_id = v_me;

  if found then
    raise exception 'This member has already sent you an interest. Respond from Interests tab!';
  end if;

  insert into public.interests (sender_id, receiver_id, message, status)
  values (v_me, p_receiver_id, nullif(trim(p_message), ''), 'pending')
  returning * into v_row;

  return v_row;
end;
$$;

-- Respond to received interest (creates conversation automatically on accept!)
create or replace function public.respond_interest(
  p_interest_id uuid,
  p_action text
)
returns public.interests
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_row public.interests;
  v_a uuid;
  v_b uuid;
begin
  if p_action not in ('accepted', 'declined') then
    raise exception 'Invalid action';
  end if;

  select * into v_row from public.interests
  where id = p_interest_id and receiver_id = v_me
  for update;

  if not found then
    raise exception 'Interest request not found';
  end if;

  update public.interests
  set status = p_action, responded_at = now()
  where id = p_interest_id
  returning * into v_row;

  if p_action = 'accepted' and not public.is_blocked_between(v_row.sender_id, v_row.receiver_id) then
    v_a := least(v_row.sender_id, v_row.receiver_id);
    v_b := greatest(v_row.sender_id, v_row.receiver_id);
    insert into public.conversations (user_a, user_b)
    values (v_a, v_b)
    on conflict (user_a, user_b) do nothing;
  end if;

  return v_row;
end;
$$;

-- Get or create conversation for an accepted match
create or replace function public.get_or_create_conversation(p_other_user_id uuid)
returns public.conversations
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_a uuid := least(v_me, p_other_user_id);
  v_b uuid := greatest(v_me, p_other_user_id);
  v_conv public.conversations;
begin
  if not public.is_accepted_match(v_me, p_other_user_id) then
    raise exception 'You can only message mutually accepted matches';
  end if;

  insert into public.conversations (user_a, user_b)
  values (v_a, v_b)
  on conflict (user_a, user_b) do nothing;

  select * into v_conv from public.conversations
  where user_a = v_a and user_b = v_b;

  return v_conv;
end;
$$;

-- Upsert profile view
create or replace function public.record_profile_view(p_viewed_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null or v_me = p_viewed_id then return; end if;
  if public.is_blocked_between(v_me, p_viewed_id) then return; end if;

  insert into public.profile_views (viewer_id, viewed_id, viewed_at)
  values (v_me, p_viewed_id, now())
  on conflict (viewer_id, viewed_id)
  do update set viewed_at = now();
end;
$$;

-- Block user & clean up interests + shortlist immediately
create or replace function public.block_user(p_target_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null or v_me = p_target_id then raise exception 'Invalid block target'; end if;

  insert into public.blocks (blocker_id, blocked_id)
  values (v_me, p_target_id)
  on conflict (blocker_id, blocked_id) do nothing;

  delete from public.interests
  where (sender_id = v_me and receiver_id = p_target_id)
     or (sender_id = p_target_id and receiver_id = v_me);

  delete from public.shortlists
  where (user_id = v_me and target_user_id = p_target_id)
     or (user_id = p_target_id and target_user_id = v_me);
end;
$$;

grant execute on function public.send_interest(uuid, text) to authenticated;
grant execute on function public.respond_interest(uuid, text) to authenticated;
grant execute on function public.get_or_create_conversation(uuid) to authenticated;
grant execute on function public.record_profile_view(uuid) to authenticated;
grant execute on function public.block_user(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 6. SUPABASE STORAGE BUCKET & POLICIES ('profile-photos')
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-photos',
  'profile-photos',
  true,
  3145728, -- 3 MB max (client auto-compresses to ~150 KB)
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "sv_photos_public_read" on storage.objects;
create policy "sv_photos_public_read" on storage.objects
  for select
  using (bucket_id = 'profile-photos');

drop policy if exists "sv_photos_owner_insert" on storage.objects;
create policy "sv_photos_owner_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "sv_photos_owner_update" on storage.objects;
create policy "sv_photos_owner_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "sv_photos_owner_delete" on storage.objects;
create policy "sv_photos_owner_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'profile-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ----------------------------------------------------------------------------
-- 7. ENABLE REALTIME FOR CHAT MESSAGES
-- ----------------------------------------------------------------------------

do $$
begin
  alter publication supabase_realtime add table public.messages;
exception
  when duplicate_object then null;
  when others then null;
end;
$$;

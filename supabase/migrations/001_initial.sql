-- Lionstar initial schema
-- Run in Supabase SQL editor or via supabase db push

create extension if not exists "pgcrypto";

-- Owners (maps to auth.users)
create table public.owners (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  email text not null unique,
  created_at timestamptz not null default now()
);

create table public.boat_bookings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.owners (id) on delete cascade,
  start_at timestamptz not null,
  end_at timestamptz not null,
  title text not null default 'Boat reserved',
  notes text,
  created_at timestamptz not null default now(),
  check (end_at > start_at)
);

create index boat_bookings_range_idx on public.boat_bookings (start_at, end_at);

create table public.duck_dodge_events (
  id uuid primary key default gen_random_uuid(),
  event_date date not null unique,
  skipper_owner_id uuid references public.owners (id) on delete set null,
  theme text,
  notes text,
  created_at timestamptz not null default now()
);

create table public.guest_signups (
  id uuid primary key default gen_random_uuid(),
  event_date date not null,
  guest_name text not null,
  guest_email text,
  guest_phone text,
  notes text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'denied')),
  approved_by uuid references public.owners (id) on delete set null,
  created_at timestamptz not null default now()
);

create index guest_signups_date_status_idx on public.guest_signups (event_date, status);

create table public.ban_list (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  reason text not null,
  severity text not null default 'lifetime'
    check (severity in ('lifetime', 'until_apology', 'probation')),
  image_path text,
  created_by uuid references public.owners (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null,
  caption text,
  guest_name text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'denied')),
  uploaded_by uuid references public.owners (id) on delete set null,
  approved_by uuid references public.owners (id) on delete set null,
  created_at timestamptz not null default now()
);

create index photos_status_idx on public.photos (status);

-- Helpers
create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.owners where id = auth.uid()
  );
$$;

create or replace function public.is_vamshi()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.owners
    where id = auth.uid() and lower(name) = 'vamshi'
  );
$$;

-- Only Vamshi may change who the skipper is
create or replace function public.enforce_vamshi_skipper_change()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE'
     and old.skipper_owner_id is distinct from new.skipper_owner_id
     and not public.is_vamshi() then
    raise exception 'Not authorized to assign Duck Dodge skippers';
  end if;
  return new;
end;
$$;

create trigger duck_dodge_vamshi_skipper
  before update on public.duck_dodge_events
  for each row
  execute function public.enforce_vamshi_skipper_change();

-- Force guest inserts to pending
create or replace function public.force_guest_pending()
returns trigger
language plpgsql
as $$
begin
  new.status := 'pending';
  new.approved_by := null;
  return new;
end;
$$;

create trigger guest_signups_force_pending
  before insert on public.guest_signups
  for each row
  execute function public.force_guest_pending();

-- Photo status: owners auto-approved, guests pending
create or replace function public.force_photo_status()
returns trigger
language plpgsql
as $$
begin
  if public.is_owner() then
    new.status := 'approved';
    new.approved_by := auth.uid();
    if new.uploaded_by is null then
      new.uploaded_by := auth.uid();
    end if;
  else
    new.status := 'pending';
    new.approved_by := null;
    new.uploaded_by := null;
  end if;
  return new;
end;
$$;

create trigger photos_force_status
  before insert on public.photos
  for each row
  execute function public.force_photo_status();

-- Hard cap: approved + pending < 10
create or replace function public.enforce_guest_hard_limit()
returns trigger
language plpgsql
as $$
declare
  active_count int;
begin
  select count(*) into active_count
  from public.guest_signups
  where event_date = new.event_date
    and status in ('pending', 'approved');

  if active_count >= 10 then
    raise exception 'Guest list is full (hard limit 10) for %', new.event_date;
  end if;

  return new;
end;
$$;

create trigger guest_signups_hard_limit
  before insert on public.guest_signups
  for each row
  execute function public.enforce_guest_hard_limit();

-- RLS
alter table public.owners enable row level security;
alter table public.boat_bookings enable row level security;
alter table public.duck_dodge_events enable row level security;
alter table public.guest_signups enable row level security;
alter table public.ban_list enable row level security;
alter table public.photos enable row level security;

-- owners
create policy "Owners are publicly readable"
  on public.owners for select
  using (true);

create policy "Owners can update own profile"
  on public.owners for update
  using (auth.uid() = id);

-- boat_bookings
create policy "Bookings are publicly readable"
  on public.boat_bookings for select
  using (true);

create policy "Owners can insert bookings"
  on public.boat_bookings for insert
  with check (public.is_owner() and owner_id = auth.uid());

create policy "Owners can update own bookings"
  on public.boat_bookings for update
  using (public.is_owner() and owner_id = auth.uid());

create policy "Owners can delete own bookings"
  on public.boat_bookings for delete
  using (public.is_owner() and owner_id = auth.uid());

-- duck_dodge_events
create policy "Duck Dodge events are publicly readable"
  on public.duck_dodge_events for select
  using (true);

create policy "Owners can insert duck dodge events"
  on public.duck_dodge_events for insert
  with check (public.is_owner());

create policy "Owners can update duck dodge events"
  on public.duck_dodge_events for update
  using (public.is_owner());

-- guest_signups
create policy "Guest signups are publicly readable"
  on public.guest_signups for select
  using (true);

create policy "Anyone can request a guest spot"
  on public.guest_signups for insert
  with check (true);

create policy "Owners can update guest signups"
  on public.guest_signups for update
  using (public.is_owner());

create policy "Owners can delete guest signups"
  on public.guest_signups for delete
  using (public.is_owner());

-- ban_list
create policy "Ban list is publicly readable"
  on public.ban_list for select
  using (true);

create policy "Owners can insert ban entries"
  on public.ban_list for insert
  with check (public.is_owner());

create policy "Owners can update ban entries"
  on public.ban_list for update
  using (public.is_owner());

create policy "Owners can delete ban entries"
  on public.ban_list for delete
  using (public.is_owner());

-- photos
create policy "Approved photos are publicly readable"
  on public.photos for select
  using (status = 'approved' or public.is_owner());

create policy "Anyone can submit a photo"
  on public.photos for insert
  with check (true);

create policy "Owners can update photos"
  on public.photos for update
  using (public.is_owner());

create policy "Owners can delete photos"
  on public.photos for delete
  using (public.is_owner());

-- Storage bucket for photos
insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;

create policy "Public can view photos"
  on storage.objects for select
  using (bucket_id = 'photos');

create policy "Anyone can upload photo files"
  on storage.objects for insert
  with check (bucket_id = 'photos');

create policy "Owners can update own photo objects"
  on storage.objects for update
  using (
    bucket_id = 'photos'
    and public.is_owner()
  );

create policy "Owners can delete own photo objects"
  on storage.objects for delete
  using (
    bucket_id = 'photos'
    and public.is_owner()
  );

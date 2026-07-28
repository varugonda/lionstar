-- Owner participation (RSVP) for Duck Dodge race nights

create table public.duck_dodge_owner_rsvps (
  id uuid primary key default gen_random_uuid(),
  event_date date not null,
  owner_id uuid not null references public.owners (id) on delete cascade,
  status text not null
    check (status in ('going', 'not_going')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_date, owner_id)
);

create index duck_dodge_owner_rsvps_date_idx
  on public.duck_dodge_owner_rsvps (event_date);

alter table public.duck_dodge_owner_rsvps enable row level security;

create policy "Owner RSVPs are publicly readable"
  on public.duck_dodge_owner_rsvps for select
  using (true);

create policy "Owners can insert own RSVP"
  on public.duck_dodge_owner_rsvps for insert
  with check (public.is_owner() and owner_id = auth.uid());

create policy "Owners can update own RSVP"
  on public.duck_dodge_owner_rsvps for update
  using (public.is_owner() and owner_id = auth.uid());

create policy "Owners can delete own RSVP"
  on public.duck_dodge_owner_rsvps for delete
  using (public.is_owner() and owner_id = auth.uid());

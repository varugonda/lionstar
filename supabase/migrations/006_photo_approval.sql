-- Guest photo uploads with owner approval

alter table public.photos
  add column if not exists status text not null default 'pending'
    check (status in ('pending', 'approved', 'denied'));

alter table public.photos
  add column if not exists guest_name text;

alter table public.photos
  add column if not exists approved_by uuid references public.owners (id) on delete set null;

-- Existing photos were owner uploads — show them
update public.photos set status = 'approved' where status = 'pending';

create index if not exists photos_status_idx on public.photos (status);

-- Force status on insert: owners auto-approved, everyone else pending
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

drop trigger if exists photos_force_status on public.photos;
create trigger photos_force_status
  before insert on public.photos
  for each row
  execute function public.force_photo_status();

-- Replace photo RLS policies
drop policy if exists "Photos are publicly readable" on public.photos;
drop policy if exists "Owners can insert photos" on public.photos;
drop policy if exists "Owners can update own photos" on public.photos;
drop policy if exists "Owners can delete own photos" on public.photos;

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

-- Allow guest uploads to storage
drop policy if exists "Owners can upload photos" on storage.objects;

create policy "Anyone can upload photo files"
  on storage.objects for insert
  with check (bucket_id = 'photos');

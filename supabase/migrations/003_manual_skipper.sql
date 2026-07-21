-- Remove skipper rotation infrastructure; Vamshi assigns skippers manually.

-- Drop assignment history table
drop policy if exists "Skipper assignments are publicly readable" on public.skipper_assignments;
drop policy if exists "Owners can manage skipper assignments" on public.skipper_assignments;
drop policy if exists "Owners can update skipper assignments" on public.skipper_assignments;
drop policy if exists "Owners can delete skipper assignments" on public.skipper_assignments;
drop table if exists public.skipper_assignments;

-- rotation_order was only used for fair rotation
alter table public.owners drop constraint if exists owners_rotation_order_check;
alter table public.owners drop constraint if exists owners_rotation_order_key;
alter table public.owners drop column if exists rotation_order;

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

drop trigger if exists duck_dodge_vamshi_skipper on public.duck_dodge_events;
create trigger duck_dodge_vamshi_skipper
  before update on public.duck_dodge_events
  for each row
  execute function public.enforce_vamshi_skipper_change();

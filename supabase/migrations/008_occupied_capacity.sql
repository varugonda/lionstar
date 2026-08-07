-- Occupied seats = approved guests + owners marked going.
-- Pending guest requests no longer hold a spot.

drop trigger if exists guest_signups_hard_limit on public.guest_signups;
drop function if exists public.enforce_guest_hard_limit();

create or replace function public.occupied_duck_dodge_seats(p_event_date date)
returns int
language sql
stable
security definer
set search_path = public
as $$
  select
    (
      select count(*)::int
      from public.guest_signups
      where event_date = p_event_date
        and status = 'approved'
    )
    +
    (
      select count(*)::int
      from public.duck_dodge_owner_rsvps
      where event_date = p_event_date
        and status = 'going'
    );
$$;

-- Block approving a guest when the boat is already at hard capacity.
create or replace function public.enforce_guest_approve_capacity()
returns trigger
language plpgsql
as $$
declare
  occupied int;
begin
  if new.status = 'approved'
     and (tg_op = 'INSERT' or old.status is distinct from 'approved') then
    select public.occupied_duck_dodge_seats(new.event_date) into occupied;
    -- Current row is not yet counted if this is an update from non-approved,
    -- so include it (+1). For insert-as-approved, count already excludes it.
    if tg_op = 'UPDATE' and old.status is distinct from 'approved' then
      occupied := occupied + 1;
    elsif tg_op = 'INSERT' then
      occupied := occupied + 1;
    end if;

    if occupied > 10 then
      raise exception
        'Boat is full (hard capacity 10) for % — cannot approve more guests',
        new.event_date;
    end if;
  end if;

  return new;
end;
$$;

create trigger guest_signups_approve_capacity
  before insert or update of status on public.guest_signups
  for each row
  execute function public.enforce_guest_approve_capacity();

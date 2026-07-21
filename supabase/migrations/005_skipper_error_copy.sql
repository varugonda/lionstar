-- Soften skipper-assignment error message (behavior unchanged)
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

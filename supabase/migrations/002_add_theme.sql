-- Add theme column for official Duck Dodge race themes
alter table public.duck_dodge_events
  add column if not exists theme text;

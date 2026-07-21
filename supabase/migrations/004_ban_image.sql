-- Optional mugshot / evidence photo for ban list entries
alter table public.ban_list
  add column if not exists image_path text;

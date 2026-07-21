-- Seed after creating auth users in Supabase Auth.
-- Replace the UUIDs below with the actual auth.users ids for each owner.
--
-- Suggested flow:
-- 1. In Supabase Dashboard → Authentication → Users, create:
--    vamshi@lionstar.boat, doug@lionstar.boat, erik@lionstar.boat, logan@lionstar.boat
-- 2. Copy each user's UUID into the inserts below
-- 3. Run this script in the SQL editor

-- Example (replace UUIDs):
-- insert into public.owners (id, name, email) values
--   ('00000000-0000-0000-0000-000000000001', 'Vamshi', 'vamshi@lionstar.boat'),
--   ('00000000-0000-0000-0000-000000000002', 'Doug', 'doug@lionstar.boat'),
--   ('00000000-0000-0000-0000-000000000003', 'Erik', 'erik@lionstar.boat'),
--   ('00000000-0000-0000-0000-000000000004', 'Logan', 'logan@lionstar.boat')
-- on conflict (id) do update set
--   name = excluded.name,
--   email = excluded.email;

-- Starter ban list (satirical). Run after owners exist; set created_by to an owner id or null.
insert into public.ban_list (name, reason, severity) values
  (
    'Captain Brunch',
    'Brought a charcuterie board with no actual food — only decorative olives. Crew nearly mutinied at mile marker 3.',
    'until_apology'
  ),
  (
    'Sir Regatta-Too-Much',
    'Yelled "STARBOARD" at a kayak, a buoy, and his own reflection. Also wore dock shoes onto the foredeck.',
    'probation'
  ),
  (
    'The Absolute Unit Who Said "Just Tie It Somewhere"',
    'Left a bowline that somehow became a Gordian knot. Still untangling. Possibly cursed.',
    'lifetime'
  ),
  (
    'DJ Horizon',
    'Played sea shanties at 140 BPM during a calm evening sail. The seals filed a formal complaint.',
    'until_apology'
  );

-- Optional demo seed — safe to skip in production.
-- Creates a handful of boys/girls and one active event so the app is
-- runnable immediately after `supabase db reset`.

insert into users (id, name, gender, role) values
  ('11111111-1111-1111-1111-111111111101', 'Kasun Perera', 'boy', 'admin'),
  ('11111111-1111-1111-1111-111111111102', 'Nuwan Fernando', 'boy', 'data_entry'),
  ('11111111-1111-1111-1111-111111111103', 'Chamara Silva', 'boy', 'student'),
  ('11111111-1111-1111-1111-111111111104', 'Ravindu Jayasuriya', 'boy', 'student'),
  ('22222222-2222-2222-2222-222222222201', 'Ishara Wickramasinghe', 'girl', 'student'),
  ('22222222-2222-2222-2222-222222222202', 'Dinithi Rathnayake', 'girl', 'student'),
  ('22222222-2222-2222-2222-222222222203', 'Sanduni Gunawardena', 'girl', 'student'),
  ('22222222-2222-2222-2222-222222222204', 'Hansika Bandara', 'girl', 'student')
on conflict (id) do nothing;

insert into events (id, title, date, status, created_by) values
  ('33333333-3333-3333-3333-333333333301', 'Batch 2026 Freshers'' Night', current_date, 'active',
   '11111111-1111-1111-1111-111111111101')
on conflict (id) do nothing;

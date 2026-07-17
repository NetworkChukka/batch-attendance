-- Optional demo seed for event-by-event roles. Skip in production.
-- Nuwan is Data Entry (Venue) for the demo event; Chamara is Data Entry
-- (Checkpoint: Hostel). Kasun is the fixed admin and needs no row here.

insert into event_staff (event_id, user_id, assigned_role, checkpoint_name, assigned_by) values
  ('33333333-3333-3333-3333-333333333301', '11111111-1111-1111-1111-111111111102',
   'data_entry_venue', null, '11111111-1111-1111-1111-111111111101'),
  ('33333333-3333-3333-3333-333333333301', '11111111-1111-1111-1111-111111111103',
   'data_entry_checkpoint', 'Hostel', '11111111-1111-1111-1111-111111111101')
on conflict (event_id, user_id) do nothing;

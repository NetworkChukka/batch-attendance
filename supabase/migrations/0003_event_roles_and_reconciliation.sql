-- ============================================================================
-- Event-by-event role management + physical sheet reconciliation
-- ============================================================================

-- ----------------------------------------------------------------------------
-- event_staff
-- Assigns a permission level to a user for ONE specific event. Nothing here
-- carries over to the next event - a new event starts with zero rows, which
-- is exactly the "resets every event" behavior the admin wants.
-- ----------------------------------------------------------------------------
create table if not exists event_staff (
  id               uuid primary key default gen_random_uuid(),
  event_id         uuid references events(id) on delete cascade,
  user_id          uuid references users(id) on delete cascade,
  assigned_role    varchar(20) check (assigned_role in ('data_entry_venue', 'data_entry_checkpoint')),
  checkpoint_name  varchar(50), -- null if assigned to Main Venue
  assigned_by      uuid references users(id),
  created_at       timestamptz not null default now(),
  unique (event_id, user_id)
);

create index if not exists idx_event_staff_event on event_staff(event_id);
create index if not exists idx_event_staff_user on event_staff(event_id, user_id);

-- A checkpoint assignment must carry a checkpoint_name; a venue assignment must not.
create or replace function enforce_event_staff_shape()
returns trigger as $$
begin
  if new.assigned_role = 'data_entry_checkpoint' and (new.checkpoint_name is null or trim(new.checkpoint_name) = '') then
    raise exception 'checkpoint_name is required when assigned_role is data_entry_checkpoint.';
  end if;
  if new.assigned_role = 'data_entry_venue' and new.checkpoint_name is not null then
    raise exception 'checkpoint_name must be null when assigned_role is data_entry_venue.';
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_enforce_event_staff_shape on event_staff;
create trigger trg_enforce_event_staff_shape
  before insert or update on event_staff
  for each row execute function enforce_event_staff_shape();

alter table event_staff enable row level security;

create policy "read event_staff" on event_staff for select
  using (auth.role() = 'authenticated');

create policy "admin manage event_staff" on event_staff for all
  using (current_user_role() = 'admin') with check (current_user_role() = 'admin');

-- ----------------------------------------------------------------------------
-- Physical sheet counts on events, for reconciliation against the live system.
-- ----------------------------------------------------------------------------
alter table events add column if not exists physical_sheet_count_boys int default 0;
alter table events add column if not exists physical_sheet_count_girls int default 0;

-- ----------------------------------------------------------------------------
-- Helper functions for role checks scoped to a specific event.
-- current_user_role() (from 0001) still tells us if someone is the fixed
-- system admin; these add the per-event lookup.
-- ----------------------------------------------------------------------------
create or replace function current_app_user_id()
returns uuid as $$
  select id from users where auth_id = auth.uid();
$$ language sql stable;

create or replace function is_admin()
returns boolean as $$
  select current_user_role() = 'admin';
$$ language sql stable;

-- Returns the assigned_role for the current user on a given event, or null
-- if they have no assignment (i.e. view-only).
create or replace function event_role(p_event_id uuid)
returns text as $$
  select assigned_role from event_staff
  where event_id = p_event_id and user_id = current_app_user_id();
$$ language sql stable;

create or replace function event_checkpoint_name(p_event_id uuid)
returns text as $$
  select checkpoint_name from event_staff
  where event_id = p_event_id and user_id = current_app_user_id();
$$ language sql stable;

-- ----------------------------------------------------------------------------
-- Replace attendance / checkpoint_logs / absences write policies so they key
-- off the per-event assignment instead of the old blanket
-- current_user_role() in ('admin','data_entry') check.
-- ----------------------------------------------------------------------------
drop policy if exists "write attendance" on attendance;
drop policy if exists "update attendance" on attendance;
drop policy if exists "delete attendance" on attendance;

create policy "write attendance" on attendance for insert
  with check (is_admin() or event_role(event_id) = 'data_entry_venue');

create policy "update attendance" on attendance for update
  using (is_admin() or event_role(event_id) = 'data_entry_venue');

-- Deleting / reassigning supervisors post-event stays admin-only (Reconcile screen).
create policy "delete attendance" on attendance for delete
  using (is_admin());

drop policy if exists "write checkpoint_logs" on checkpoint_logs;

-- Checkpoint staff can only log sightings at the checkpoint they were
-- assigned to; admins can log at any location.
create policy "write checkpoint_logs" on checkpoint_logs for insert
  with check (
    is_admin()
    or (event_role(event_id) = 'data_entry_checkpoint' and location_name = event_checkpoint_name(event_id))
  );

drop policy if exists "write absences" on absences;
drop policy if exists "update absences" on absences;

-- Marking someone "not coming" is a Main Venue duty, same as attendance.
create policy "write absences" on absences for insert
  with check (is_admin() or event_role(event_id) = 'data_entry_venue');

create policy "update absences" on absences for update
  using (is_admin() or event_role(event_id) = 'data_entry_venue');

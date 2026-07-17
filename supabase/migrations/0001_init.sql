-- ============================================================================
-- Batch Event Attendance & Sub-Group Tracking System
-- Initial schema migration
-- ============================================================================
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- users
-- Mirrors auth.users (id shared with auth.uid()) plus batch-specific fields.
-- ----------------------------------------------------------------------------
create table if not exists users (
  id           uuid primary key default gen_random_uuid(),
  auth_id      uuid unique references auth.users(id) on delete set null,
  name         text not null,
  gender       text not null check (gender in ('boy', 'girl')),
  role         text not null default 'student' check (role in ('admin', 'data_entry', 'student')),
  phone        text,
  created_at   timestamptz not null default now()
);

create index if not exists idx_users_gender on users(gender);
create index if not exists idx_users_role on users(role);
create index if not exists idx_users_name_trgm on users using gin (name gin_trgm_ops);
create extension if not exists pg_trgm;

-- ----------------------------------------------------------------------------
-- events
-- ----------------------------------------------------------------------------
create table if not exists events (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  date         date not null,
  status       text not null default 'active' check (status in ('active', 'ended')),
  created_by   uuid references users(id),
  created_at   timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- attendance
-- Main Venue check-ins ONLY. This is the table that drives the live headcount.
-- supervisor_id links a girl's attendance row to the boy who brought her.
-- For a boy's own attendance row, supervisor_id is null.
-- ----------------------------------------------------------------------------
create table if not exists attendance (
  id             uuid primary key default gen_random_uuid(),
  event_id       uuid not null references events(id) on delete cascade,
  student_id     uuid not null references users(id) on delete cascade,
  supervisor_id  uuid references users(id) on delete set null,
  marked_by      uuid references users(id),
  marked_at      timestamptz not null default now(),
  unique (event_id, student_id)
);

create index if not exists idx_attendance_event on attendance(event_id);
create index if not exists idx_attendance_supervisor on attendance(event_id, supervisor_id);

-- A girl's attendance row must carry a supervisor; a boy's must not.
-- Enforced with a trigger since it depends on a join to users.gender.
create or replace function enforce_supervisor_rule()
returns trigger as $$
declare
  student_gender text;
  supervisor_gender text;
begin
  select gender into student_gender from users where id = new.student_id;

  if student_gender = 'girl' and new.supervisor_id is null then
    raise exception 'A girl''s attendance record requires a supervisor_id (the boy who brought her).';
  end if;

  if student_gender = 'boy' and new.supervisor_id is not null then
    raise exception 'A boy''s attendance record cannot have a supervisor_id.';
  end if;

  if new.supervisor_id is not null then
    select gender into supervisor_gender from users where id = new.supervisor_id;
    if supervisor_gender <> 'boy' then
      raise exception 'supervisor_id must reference a boy.';
    end if;
  end if;

  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_enforce_supervisor_rule on attendance;
create trigger trg_enforce_supervisor_rule
  before insert or update on attendance
  for each row execute function enforce_supervisor_rule();

-- ----------------------------------------------------------------------------
-- checkpoint_logs
-- External sightings (Hostel, Canteen, Gate B, etc). Does NOT affect headcount.
-- ----------------------------------------------------------------------------
create table if not exists checkpoint_logs (
  id             uuid primary key default gen_random_uuid(),
  event_id       uuid not null references events(id) on delete cascade,
  student_id     uuid not null references users(id) on delete cascade,
  location_name  text not null,
  logged_by      uuid references users(id),
  spotted_at     timestamptz not null default now()
);

create index if not exists idx_checkpoint_event on checkpoint_logs(event_id);
create index if not exists idx_checkpoint_student on checkpoint_logs(event_id, student_id);

-- ----------------------------------------------------------------------------
-- absences
-- ----------------------------------------------------------------------------
create table if not exists absences (
  id               uuid primary key default gen_random_uuid(),
  event_id         uuid not null references events(id) on delete cascade,
  student_id       uuid not null references users(id) on delete cascade,
  reason_type      text not null check (reason_type in ('medical', 'exam', 'transport', 'personal', 'other')),
  reason_category  text not null check (reason_category in ('medical', 'private')),
  reason_note      text,
  status           text not null default 'unsolved' check (status in ('unsolved', 'solved')),
  marked_by        uuid references users(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (event_id, student_id)
);

create index if not exists idx_absences_event on absences(event_id);
create index if not exists idx_absences_status on absences(event_id, status);

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_absences_updated_at on absences;
create trigger trg_absences_updated_at
  before update on absences
  for each row execute function set_updated_at();

-- ----------------------------------------------------------------------------
-- Convenience view: live stats per event
-- ----------------------------------------------------------------------------
create or replace view event_stats as
select
  e.id as event_id,
  e.title,
  e.status,
  count(a.id) filter (where u.gender = 'boy') as boys_present,
  count(a.id) filter (where u.gender = 'girl') as girls_present,
  count(a.id) as total_present,
  (select count(*) from absences ab where ab.event_id = e.id and ab.status = 'unsolved') as unresolved_absences,
  (select count(*) from absences ab where ab.event_id = e.id) as total_absences
from events e
left join attendance a on a.event_id = e.id
left join users u on u.id = a.student_id
group by e.id, e.title, e.status;

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------
alter table users enable row level security;
alter table events enable row level security;
alter table attendance enable row level security;
alter table checkpoint_logs enable row level security;
alter table absences enable row level security;

-- Helper: role of the currently authenticated user
create or replace function current_user_role()
returns text as $$
  select role from users where auth_id = auth.uid();
$$ language sql stable;

-- Everyone authenticated can read the roster/events (small trusted batch group).
create policy "read users" on users for select using (auth.role() = 'authenticated');
create policy "read events" on events for select using (auth.role() = 'authenticated');
create policy "read attendance" on attendance for select using (auth.role() = 'authenticated');
create policy "read checkpoint_logs" on checkpoint_logs for select using (auth.role() = 'authenticated');
create policy "read absences" on absences for select using (auth.role() = 'authenticated');

-- Data entry + admin can write attendance / checkpoints / absences while event is active.
create policy "write attendance" on attendance for insert
  with check (current_user_role() in ('admin', 'data_entry'));
create policy "update attendance" on attendance for update
  using (current_user_role() in ('admin', 'data_entry'));
create policy "delete attendance" on attendance for delete
  using (current_user_role() = 'admin');

create policy "write checkpoint_logs" on checkpoint_logs for insert
  with check (current_user_role() in ('admin', 'data_entry'));

create policy "write absences" on absences for insert
  with check (current_user_role() in ('admin', 'data_entry'));
create policy "update absences" on absences for update
  using (current_user_role() in ('admin', 'data_entry'));

-- Only admin can manage users/events.
create policy "admin manage users" on users for all
  using (current_user_role() = 'admin') with check (current_user_role() = 'admin');
create policy "admin manage events" on events for all
  using (current_user_role() = 'admin') with check (current_user_role() = 'admin');

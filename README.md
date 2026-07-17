# Batch Muster — Event Attendance & Sub-Group Tracking

Lightweight React + Supabase app for tracking attendance at batch events for 100+
students, with the boys-supervise-girls sub-group model, external checkpoint
sightings, compulsory categorized absence reasons, and a bilingual (English /
Sinhala) UI.

## Stack
- React 18 + Vite
- Tailwind CSS
- i18next / react-i18next (English + Sinhala)
- Supabase (Postgres + Realtime + RLS)

## Folder structure
```
supabase/migrations/
  0001_init.sql        tables, triggers, RLS, event_stats view
  0002_seed_demo.sql    optional demo roster + event
src/
  i18n/                 i18next config + en.json / si.json
  lib/supabaseClient.js Supabase client
  hooks/useEventData.js Central data hook (load + realtime + mutations)
  components/
    shared/LanguageToggle.jsx
    live/
      LiveAttendanceScreen.jsx   search boys, mark present, headcount
      BoyCard.jsx                boy row + expand-to-checklist
      GirlChecklist.jsx          slide-down girls checklist per boy
      CheckpointPanel.jsx        log external sightings
    admin/
      AdminDashboard.jsx         stats, unresolved absences, end event
      ReconcileScreen.jsx        post-event overrides (crucial screen)
      StatsCards.jsx
    absence/
      AbsenceModal.jsx           compulsory categorized reason picker
  App.jsx / main.jsx
```

## Setup

1. **Create a Supabase project**, then run the migrations:
   ```bash
   supabase link --project-ref <your-ref>
   supabase db push
   # or paste 0001_init.sql (and optionally 0002_seed_demo.sql) into the SQL editor
   ```

2. **Configure Supabase Auth** so each logged-in `auth.users` row maps to a row
   in `users` via `users.auth_id`. The RLS policies key off
   `current_user_role()`, which reads `users.role` for `auth.uid()`. For a
   trusted ~100-person batch, the simplest approach is for an admin to
   pre-create all 100+ `users` rows (already in this repo's seed as an
   example) and then invite each person via Supabase Auth, updating
   `auth_id` once they sign in for the first time.

3. **Install & run:**
   ```bash
   cp .env.example .env   # fill in your Supabase URL/anon key
   npm install
   npm run dev
   ```

   `App.jsx` currently reads `VITE_DEMO_EVENT_ID` / `VITE_DEMO_USER_ID` from
   `.env` as placeholders for "the active event" and "the logged-in user."
   Swap these for real Supabase Auth + an event-picker once you're ready —
   everything else (screens, hook, RLS) already expects that shape.

## Event-by-event roles (added)

- **Fixed admin:** `users.role = 'admin'` is a permanent system role — full
  access to everything, every event, always. Not affected by `event_staff`.
- **Everyone else defaults to view-only.** Editing rights come *only* from a
  row in `event_staff` for the *current* event:
  - `data_entry_venue` — can mark main attendance and link girls under boys.
  - `data_entry_checkpoint` — can log sightings, locked to the one
    `checkpoint_name` they were assigned (e.g. "Hostel"); they can't type in
    a different location.
  - No row at all → read-only: they can watch the Live dashboard update in
    real time but every write is rejected both client-side (buttons hidden)
    and server-side (RLS policies in `0003_event_roles_and_reconciliation.sql`).
- **Resets every event automatically** — `event_staff` rows are scoped to one
  `event_id`, so a brand-new event starts with zero assignments and the
  admin re-assigns staff from scratch on the Admin Dashboard's new **Staff
  Assignments** panel (`StaffAssignment.jsx`).
- `src/hooks/useEventRole.js` resolves `{ isAdmin, canMarkVenue,
  canLogCheckpoint, checkpointName }` for the logged-in user + event, and is
  what `LiveAttendanceScreen`, `BoyCard`, `GirlChecklist`, and
  `CheckpointPanel` use to hide/disable controls. This is a UX convenience
  only — the RLS policies are the real enforcement.

## Physical sheet reconciliation (added)

- `events.physical_sheet_count_boys` / `physical_sheet_count_girls` hold the
  manually-entered paper backup headcount.
- The Admin Dashboard's **Physical Sheet Reconciliation** panel
  (`ReconciliationPanel.jsx`) compares those against the live
  system-tracked `attendance` count and shows a variance per gender and in
  total — "Matches", "Missing: N" (physical sheet found more people than the
  system did), or "Extra in system: N" (system logged more than the sheet
  did), so organizers know exactly how many people to go track down.

## Business logic implemented

- **Main Venue vs checkpoints:** only rows in `attendance` count toward the
  headcount; `checkpoint_logs` is a separate table for "spotted at Hostel /
  Canteen / etc." sightings that never affect the total.
- **Supervisor rule:** a DB trigger (`enforce_supervisor_rule`) guarantees
  every girl's attendance row has a `supervisor_id` pointing at a boy, and
  that boys' rows never have one — enforced at the database level, not just
  in the UI.
- **Compulsory absence reasons:** the `absences` table requires
  `reason_type` and `reason_category` (`medical` / `private`); the UI's
  `AbsenceModal` won't submit without a reason selected.
- **Reconcile screen:** lets an admin reassign a girl to a different
  supervisor, remove a mis-marked entry, retroactively add someone who
  wasn't logged live, and fix absence reasons/categories/status — all after
  `events.status` flips to `ended`.
- **Realtime:** `useEventData` subscribes to `postgres_changes` on
  `attendance`, `absences`, and `checkpoint_logs` so every data-entry
  volunteer's phone stays in sync live.

## Notes / next steps for production hardening
- Wire up real Supabase Auth (magic link or phone OTP works well for a
  Sri Lankan student batch) instead of the `DEMO_USER` placeholder.
- Add an event picker if you'll run more than one event through this system.
- The `event_stats` SQL view is ready to use for a lighter-weight dashboard
  query if you'd rather not compute stats client-side from `attendance`.

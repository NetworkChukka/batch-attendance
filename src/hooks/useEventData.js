import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

/**
 * Central data hook for one event. Loads the roster, live attendance,
 * absences and checkpoint logs, keeps them in sync over Supabase Realtime,
 * and exposes the mutation functions the Live + Admin screens call.
 *
 * currentUser: { id, role } — the logged-in data-entry/admin user, used to
 * stamp marked_by / logged_by columns.
 */
export function useEventData(eventId, currentUser) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [event, setEvent] = useState(null);
  const [users, setUsers] = useState([]); // full roster
  const [attendance, setAttendance] = useState([]); // main venue check-ins
  const [absences, setAbsences] = useState([]);
  const [checkpoints, setCheckpoints] = useState([]);
  const [eventStaff, setEventStaff] = useState([]);

  const loadAll = useCallback(async () => {
    if (!eventId) return;
    setLoading(true);
    setError(null);
    try {
      const [eventRes, usersRes, attendanceRes, absencesRes, checkpointRes, staffRes] = await Promise.all([
        supabase.from('events').select('*').eq('id', eventId).single(),
        supabase.from('users').select('*').order('name'),
        supabase.from('attendance').select('*').eq('event_id', eventId),
        supabase.from('absences').select('*').eq('event_id', eventId),
        supabase.from('checkpoint_logs').select('*').eq('event_id', eventId).order('spotted_at', { ascending: false }),
        supabase.from('event_staff').select('*').eq('event_id', eventId),
      ]);

      if (eventRes.error) throw eventRes.error;
      if (usersRes.error) throw usersRes.error;
      if (attendanceRes.error) throw attendanceRes.error;
      if (absencesRes.error) throw absencesRes.error;
      if (checkpointRes.error) throw checkpointRes.error;
      if (staffRes.error) throw staffRes.error;

      setEvent(eventRes.data);
      setUsers(usersRes.data ?? []);
      setAttendance(attendanceRes.data ?? []);
      setAbsences(absencesRes.data ?? []);
      setCheckpoints(checkpointRes.data ?? []);
      setEventStaff(staffRes.data ?? []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Realtime: keep attendance/absences in sync across every device marking
  // people in at the same time (this is the whole point of a live screen).
  useEffect(() => {
    if (!eventId) return;
    const channel = supabase
      .channel(`event-${eventId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance', filter: `event_id=eq.${eventId}` }, loadAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'absences', filter: `event_id=eq.${eventId}` }, loadAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'checkpoint_logs', filter: `event_id=eq.${eventId}` }, loadAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'event_staff', filter: `event_id=eq.${eventId}` }, loadAll)
      .on('postgres_changes', { event: 'update', schema: 'public', table: 'events', filter: `id=eq.${eventId}` }, loadAll)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [eventId, loadAll]);

  // ---- derived lookups -----------------------------------------------------
  const boys = users.filter((u) => u.gender === 'boy');
  const girls = users.filter((u) => u.gender === 'girl');
  const presentIds = new Set(attendance.map((a) => a.student_id));
  const absentIds = new Set(absences.map((a) => a.student_id));

  const girlsBySupervisor = (supervisorId) =>
    attendance.filter((a) => a.supervisor_id === supervisorId);

  // ---- mutations ------------------------------------------------------------
  const markBoyPresent = useCallback(
    async (boyId) => {
      const { error: err } = await supabase.from('attendance').insert({
        event_id: eventId,
        student_id: boyId,
        supervisor_id: null,
        marked_by: currentUser?.id,
      });
      if (err && err.code !== '23505') throw err; // ignore duplicate (already present)
    },
    [eventId, currentUser]
  );

  const checkInGirl = useCallback(
    async (girlId, supervisorBoyId) => {
      const { error: err } = await supabase.from('attendance').insert({
        event_id: eventId,
        student_id: girlId,
        supervisor_id: supervisorBoyId,
        marked_by: currentUser?.id,
      });
      if (err && err.code !== '23505') throw err;
    },
    [eventId, currentUser]
  );

  const removeAttendance = useCallback(async (attendanceRowId) => {
    const { error: err } = await supabase.from('attendance').delete().eq('id', attendanceRowId);
    if (err) throw err;
  }, []);

  const reassignSupervisor = useCallback(async (attendanceRowId, newSupervisorId) => {
    const { error: err } = await supabase
      .from('attendance')
      .update({ supervisor_id: newSupervisorId })
      .eq('id', attendanceRowId);
    if (err) throw err;
  }, []);

  const logCheckpointSighting = useCallback(
    async (studentId, locationName) => {
      const { error: err } = await supabase.from('checkpoint_logs').insert({
        event_id: eventId,
        student_id: studentId,
        location_name: locationName,
        logged_by: currentUser?.id,
      });
      if (err) throw err;
    },
    [eventId, currentUser]
  );

  const markAbsent = useCallback(
    async ({ studentId, reasonType, reasonCategory, note }) => {
      const { error: err } = await supabase.from('absences').upsert(
        {
          event_id: eventId,
          student_id: studentId,
          reason_type: reasonType,
          reason_category: reasonCategory,
          reason_note: note || null,
          marked_by: currentUser?.id,
          status: 'unsolved',
        },
        { onConflict: 'event_id,student_id' }
      );
      if (err) throw err;
    },
    [eventId, currentUser]
  );

  const updateAbsenceStatus = useCallback(async (absenceId, status) => {
    const { error: err } = await supabase.from('absences').update({ status }).eq('id', absenceId);
    if (err) throw err;
  }, []);

  const updateAbsenceReason = useCallback(async (absenceId, patch) => {
    const { error: err } = await supabase.from('absences').update(patch).eq('id', absenceId);
    if (err) throw err;
  }, []);

  const endEvent = useCallback(async () => {
    const { error: err } = await supabase.from('events').update({ status: 'ended' }).eq('id', eventId);
    if (err) throw err;
  }, [eventId]);

  // ---- event-by-event role assignment (admin only, enforced by RLS) --------
  const assignStaff = useCallback(
    async ({ userId, assignedRole, checkpointName }) => {
      const { error: err } = await supabase.from('event_staff').upsert(
        {
          event_id: eventId,
          user_id: userId,
          assigned_role: assignedRole,
          checkpoint_name: assignedRole === 'data_entry_checkpoint' ? checkpointName : null,
          assigned_by: currentUser?.id,
        },
        { onConflict: 'event_id,user_id' }
      );
      if (err) throw err;
    },
    [eventId, currentUser]
  );

  const removeStaff = useCallback(async (eventStaffRowId) => {
    const { error: err } = await supabase.from('event_staff').delete().eq('id', eventStaffRowId);
    if (err) throw err;
  }, []);

  // ---- physical sheet reconciliation ----------------------------------------
  const updatePhysicalCounts = useCallback(
    async ({ boys: physicalBoys, girls: physicalGirls }) => {
      const { error: err } = await supabase
        .from('events')
        .update({
          physical_sheet_count_boys: physicalBoys,
          physical_sheet_count_girls: physicalGirls,
        })
        .eq('id', eventId);
      if (err) throw err;
    },
    [eventId]
  );

  return {
    loading,
    error,
    event,
    users,
    boys,
    girls,
    attendance,
    absences,
    checkpoints,
    eventStaff,
    presentIds,
    absentIds,
    girlsBySupervisor,
    refresh: loadAll,
    markBoyPresent,
    checkInGirl,
    removeAttendance,
    reassignSupervisor,
    logCheckpointSighting,
    markAbsent,
    updateAbsenceStatus,
    updateAbsenceReason,
    endEvent,
    assignStaff,
    removeStaff,
    updatePhysicalCounts,
  };
}

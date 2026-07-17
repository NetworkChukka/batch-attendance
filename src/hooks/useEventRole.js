import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

/**
 * Resolves what the current user is allowed to do on this event:
 * - admin: fixed system role, full access always
 * - data_entry_venue: can mark main attendance + link girls under boys
 * - data_entry_checkpoint: can log sightings at their one assigned checkpoint
 * - none: view-only (no event_staff row for this event)
 *
 * This mirrors the RLS policies in 0003_event_roles_and_reconciliation.sql —
 * it exists so the UI can hide/disable controls a request would be rejected
 * for anyway, not as the source of truth (the database still enforces it).
 */
export function useEventRole(eventId, currentUser) {
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState({
    isAdmin: false,
    canMarkVenue: false,
    canLogCheckpoint: false,
    checkpointName: null,
  });

  useEffect(() => {
    let cancelled = false;

    async function resolve() {
      if (!eventId || !currentUser?.id) {
        setLoading(false);
        return;
      }
      setLoading(true);

      const isAdmin = currentUser.role === 'admin';

      if (isAdmin) {
        if (!cancelled) {
          setRole({ isAdmin: true, canMarkVenue: true, canLogCheckpoint: true, checkpointName: null });
          setLoading(false);
        }
        return;
      }

      const { data, error } = await supabase
        .from('event_staff')
        .select('assigned_role, checkpoint_name')
        .eq('event_id', eventId)
        .eq('user_id', currentUser.id)
        .maybeSingle();

      if (cancelled) return;

      if (error || !data) {
        setRole({ isAdmin: false, canMarkVenue: false, canLogCheckpoint: false, checkpointName: null });
      } else {
        setRole({
          isAdmin: false,
          canMarkVenue: data.assigned_role === 'data_entry_venue',
          canLogCheckpoint: data.assigned_role === 'data_entry_checkpoint',
          checkpointName: data.checkpoint_name,
        });
      }
      setLoading(false);
    }

    resolve();
    return () => {
      cancelled = true;
    };
  }, [eventId, currentUser?.id, currentUser?.role]);

  return { ...role, loading };
}

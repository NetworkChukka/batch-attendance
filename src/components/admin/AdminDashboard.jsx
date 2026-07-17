import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useEventData } from '../../hooks/useEventData';
import StatsCards from './StatsCards';
import StaffAssignment from './StaffAssignment';
import ReconciliationPanel from './ReconciliationPanel';
import LanguageToggle from '../shared/LanguageToggle';

export default function AdminDashboard({ eventId, currentUser, onOpenReconcile }) {
  const { t } = useTranslation();
  const {
    loading,
    error,
    event,
    users,
    attendance,
    absences,
    checkpoints,
    eventStaff,
    updateAbsenceStatus,
    endEvent,
    assignStaff,
    removeStaff,
    updatePhysicalCounts,
  } = useEventData(eventId, currentUser);

  const [ending, setEnding] = useState(false);

  if (loading) return <div className="p-6 text-venue-sub">{t('common.loading')}</div>;
  if (error) return <div className="p-6 text-danger">{t('common.error')}</div>;

  const nameFor = (id) => users.find((u) => u.id === id)?.name || '—';
  const boysPresent = attendance.filter((a) => a.supervisor_id === null).length;
  const girlsPresent = attendance.length - boysPresent;
  const unresolved = absences.filter((a) => a.status === 'unsolved');

  const handleEnd = async () => {
    setEnding(true);
    try {
      await endEvent();
    } finally {
      setEnding(false);
    }
  };

  return (
    <div className="mx-auto min-h-screen max-w-3xl px-4 pb-16 pt-4">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-venue-text">{t('admin.title')}</h1>
          <p className="text-xs text-venue-sub">{event?.title} · {event?.date}</p>
        </div>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <button
            onClick={onOpenReconcile}
            className="rounded-full bg-venue-panel2 px-3.5 py-1.5 text-xs font-semibold text-venue-text ring-1 ring-venue-line hover:ring-boy/60"
          >
            {t('nav.reconcile')}
          </button>
        </div>
      </header>

      <StatsCards
        items={[
          { label: t('admin.stat_boys_present'), value: boysPresent, color: 'text-boy' },
          { label: t('admin.stat_girls_present'), value: girlsPresent, color: 'text-girl' },
          { label: t('admin.stat_total_present'), value: attendance.length, color: 'text-ok' },
          { label: t('admin.stat_unresolved'), value: unresolved.length, color: 'text-warn' },
        ]}
      />

      <div className="mt-6">
        <StaffAssignment
          users={users}
          eventStaff={eventStaff}
          onAssign={assignStaff}
          onRemove={removeStaff}
        />
      </div>

      <section className="mt-6 rounded-xl2 border border-venue-line bg-venue-panel p-4">
        <h2 className="mb-3 font-display text-sm font-semibold text-venue-text">{t('admin.unresolved_list')}</h2>
        {unresolved.length === 0 ? (
          <p className="text-sm text-venue-sub">{t('admin.no_unresolved')}</p>
        ) : (
          <ul className="divide-y divide-venue-line">
            {unresolved.map((a) => (
              <li key={a.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="text-sm font-medium text-venue-text">{nameFor(a.student_id)}</p>
                  <p className="text-xs text-venue-sub">
                    {a.reason_category === 'medical' ? t('absence.category_medical') : t('absence.category_private')}
                    {a.reason_note ? ` · ${a.reason_note}` : ''}
                  </p>
                </div>
                <button
                  onClick={() => updateAbsenceStatus(a.id, 'solved')}
                  className="rounded-full bg-ok/15 px-3 py-1.5 text-xs font-semibold text-ok hover:bg-ok/25"
                >
                  {t('admin.mark_solved')}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6 rounded-xl2 border border-venue-line bg-venue-panel p-4">
        <h2 className="mb-3 font-display text-sm font-semibold text-venue-text">{t('admin.checkpoints_seen')}</h2>
        {checkpoints.length === 0 ? (
          <p className="text-sm text-venue-sub">—</p>
        ) : (
          <ul className="max-h-56 space-y-1.5 overflow-y-auto scrollbar-thin pr-1">
            {checkpoints.slice(0, 20).map((log) => (
              <li key={log.id} className="flex items-center justify-between text-xs text-venue-sub">
                <span className="text-venue-text">{nameFor(log.student_id)}</span>
                <span>{log.location_name}</span>
                <span>{new Date(log.spotted_at).toLocaleTimeString()}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-6">
        <ReconciliationPanel
          event={event}
          boysPresent={boysPresent}
          girlsPresent={girlsPresent}
          onSave={updatePhysicalCounts}
        />
      </div>

      {event?.status === 'active' ? (
        <button
          onClick={handleEnd}
          disabled={ending}
          className="mt-6 w-full rounded-xl2 bg-danger py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          {t('admin.end_event')}
        </button>
      ) : (
        <div className="mt-6 rounded-xl2 border border-venue-line py-3 text-center text-sm text-venue-sub">
          {t('admin.event_ended')}
        </div>
      )}
    </div>
  );
}

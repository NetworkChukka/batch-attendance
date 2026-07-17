import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useEventData } from '../../hooks/useEventData';
import LanguageToggle from '../shared/LanguageToggle';

const REASON_OPTIONS = [
  { value: 'medical', category: 'medical', labelKey: 'absence.reason_medical' },
  { value: 'exam', category: 'private', labelKey: 'absence.reason_exam' },
  { value: 'transport', category: 'private', labelKey: 'absence.reason_transport' },
  { value: 'personal', category: 'private', labelKey: 'absence.reason_personal' },
  { value: 'other', category: 'private', labelKey: 'absence.reason_other' },
];

export default function ReconcileScreen({ eventId, currentUser, onBack }) {
  const { t } = useTranslation();
  const {
    loading,
    error,
    users,
    boys,
    girls,
    attendance,
    absences,
    presentIds,
    girlsBySupervisor,
    checkInGirl,
    removeAttendance,
    reassignSupervisor,
    updateAbsenceReason,
    updateAbsenceStatus,
  } = useEventData(eventId, currentUser);

  const [addSelections, setAddSelections] = useState({}); // boyId -> girlId pending selection
  const [quickAddBoy, setQuickAddBoy] = useState('');
  const [quickAddGirl, setQuickAddGirl] = useState('');
  const [flash, setFlash] = useState('');

  const boysPresent = useMemo(() => boys.filter((b) => presentIds.has(b.id)), [boys, presentIds]);
  const unassignedGirls = useMemo(() => girls.filter((g) => !presentIds.has(g.id)), [girls, presentIds]);

  const nameFor = (id) => users.find((u) => u.id === id)?.name || '—';

  const flashSaved = () => {
    setFlash(t('reconcile.saved'));
    setTimeout(() => setFlash(''), 1400);
  };

  const handleAddGirl = async (boyId) => {
    const girlId = addSelections[boyId];
    if (!girlId) return;
    await checkInGirl(girlId, boyId);
    setAddSelections((prev) => ({ ...prev, [boyId]: '' }));
    flashSaved();
  };

  const handleReassign = async (attendanceRowId, newBoyId) => {
    if (!newBoyId) return;
    await reassignSupervisor(attendanceRowId, newBoyId);
    flashSaved();
  };

  const handleRemove = async (attendanceRowId) => {
    await removeAttendance(attendanceRowId);
    flashSaved();
  };

  const handleQuickAdd = async () => {
    if (!quickAddBoy || !quickAddGirl) return;
    await checkInGirl(quickAddGirl, quickAddBoy);
    setQuickAddBoy('');
    setQuickAddGirl('');
    flashSaved();
  };

  const handleReasonChange = async (absenceId, reasonType) => {
    const opt = REASON_OPTIONS.find((r) => r.value === reasonType);
    await updateAbsenceReason(absenceId, { reason_type: opt.value, reason_category: opt.category });
    flashSaved();
  };

  const handleNoteChange = async (absenceId, note) => {
    await updateAbsenceReason(absenceId, { reason_note: note });
  };

  if (loading) return <div className="p-6 text-venue-sub">{t('common.loading')}</div>;
  if (error) return <div className="p-6 text-danger">{t('common.error')}</div>;

  return (
    <div className="mx-auto min-h-screen max-w-3xl px-4 pb-16 pt-4">
      <header className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="text-venue-sub hover:text-venue-text">←</button>
          <div>
            <h1 className="font-display text-xl font-bold text-venue-text">{t('reconcile.title')}</h1>
            <p className="max-w-sm text-xs text-venue-sub">{t('reconcile.subtitle')}</p>
          </div>
        </div>
        <LanguageToggle />
      </header>

      {flash && <p className="mb-3 text-xs font-medium text-ok">{flash}</p>}

      {/* Supervisor assignment editor */}
      <section className="mt-4 space-y-3">
        {boysPresent.map((boy) => {
          const rows = girlsBySupervisor(boy.id);
          return (
            <div key={boy.id} className="rounded-xl2 border border-venue-line bg-venue-panel p-4">
              <p className="font-medium text-venue-text">{boy.name}</p>

              {rows.length > 0 && (
                <ul className="mt-2 divide-y divide-venue-line">
                  {rows.map((row) => (
                    <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <span className="text-sm text-venue-text">{nameFor(row.student_id)}</span>
                      <div className="flex items-center gap-2">
                        <select
                          defaultValue=""
                          onChange={(e) => handleReassign(row.id, e.target.value)}
                          className="rounded-lg border border-venue-line bg-venue-bg px-2 py-1 text-xs text-venue-text"
                        >
                          <option value="">{t('reconcile.reassign')}</option>
                          {boys.filter((b) => b.id !== boy.id).map((b) => (
                            <option key={b.id} value={b.id}>{b.name}</option>
                          ))}
                        </select>
                        <button
                          onClick={() => handleRemove(row.id)}
                          className="text-xs font-medium text-venue-sub hover:text-danger"
                        >
                          {t('reconcile.remove')}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-3 flex gap-2">
                <select
                  value={addSelections[boy.id] || ''}
                  onChange={(e) => setAddSelections((prev) => ({ ...prev, [boy.id]: e.target.value }))}
                  className="flex-1 rounded-lg border border-venue-line bg-venue-bg px-2 py-2 text-xs text-venue-text"
                >
                  <option value="">{t('reconcile.add_girl')}</option>
                  {unassignedGirls.map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
                <button
                  onClick={() => handleAddGirl(boy.id)}
                  disabled={!addSelections[boy.id]}
                  className="rounded-lg bg-boy px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Girls not yet present - quick assign */}
      <section className="mt-6 rounded-xl2 border border-venue-line bg-venue-panel p-4">
        <h2 className="mb-3 font-display text-sm font-semibold text-venue-text">{t('reconcile.unassigned_girls')}</h2>
        {unassignedGirls.length === 0 ? (
          <p className="text-sm text-venue-sub">—</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <select
              value={quickAddGirl}
              onChange={(e) => setQuickAddGirl(e.target.value)}
              className="rounded-lg border border-venue-line bg-venue-bg px-2 py-2 text-xs text-venue-text"
            >
              <option value="">{t('reconcile.select_girl')}</option>
              {unassignedGirls.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
            <select
              value={quickAddBoy}
              onChange={(e) => setQuickAddBoy(e.target.value)}
              className="rounded-lg border border-venue-line bg-venue-bg px-2 py-2 text-xs text-venue-text"
            >
              <option value="">{t('reconcile.select_boy')}</option>
              {boys.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <button
              onClick={handleQuickAdd}
              disabled={!quickAddBoy || !quickAddGirl}
              className="rounded-lg bg-boy px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              {t('reconcile.reassign')}
            </button>
          </div>
        )}
      </section>

      {/* Absence reason editor */}
      <section className="mt-6 rounded-xl2 border border-venue-line bg-venue-panel p-4">
        <h2 className="mb-3 font-display text-sm font-semibold text-venue-text">{t('reconcile.absences_column')}</h2>
        {absences.length === 0 ? (
          <p className="text-sm text-venue-sub">—</p>
        ) : (
          <ul className="divide-y divide-venue-line">
            {absences.map((a) => (
              <li key={a.id} className="space-y-2 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-venue-text">{nameFor(a.student_id)}</span>
                  <button
                    onClick={() => updateAbsenceStatus(a.id, a.status === 'solved' ? 'unsolved' : 'solved')}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      a.status === 'solved' ? 'bg-ok/15 text-ok' : 'bg-warn/15 text-warn'
                    }`}
                  >
                    {a.status === 'solved' ? t('absence.status_solved') : t('absence.status_unsolved')}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    defaultValue={a.reason_type}
                    onChange={(e) => handleReasonChange(a.id, e.target.value)}
                    className="rounded-lg border border-venue-line bg-venue-bg px-2 py-1.5 text-xs text-venue-text"
                  >
                    {REASON_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>{t(r.labelKey)}</option>
                    ))}
                  </select>
                  <input
                    defaultValue={a.reason_note || ''}
                    onBlur={(e) => handleNoteChange(a.id, e.target.value)}
                    placeholder={t('absence.note_placeholder')}
                    className="flex-1 rounded-lg border border-venue-line bg-venue-bg px-2 py-1.5 text-xs text-venue-text placeholder:text-venue-sub"
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

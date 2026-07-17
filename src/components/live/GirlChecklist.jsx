import { useState } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Slide-down checklist of batch girls, scoped to one supervising boy.
 * - girlsUnderThisBoy: attendance rows already checked in under this boy
 * - availableGirls: girls with no attendance row yet (any boy can claim them)
 */
export default function GirlChecklist({
  boy,
  availableGirls,
  girlsUnderThisBoy,
  allUsers,
  onCheckIn,
  onRemove,
  canEdit = true,
}) {
  const { t } = useTranslation();
  const [busyId, setBusyId] = useState(null);

  const userName = (id) => allUsers.find((u) => u.id === id)?.name || '—';

  const handleToggle = async (girlId, alreadyIn, attendanceRowId) => {
    if (!canEdit) return;
    setBusyId(girlId);
    try {
      if (alreadyIn) {
        await onRemove(attendanceRowId);
      } else {
        await onCheckIn(girlId, boy.id);
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="animate-slide-down mt-3 rounded-xl2 border border-venue-line bg-venue-bg/60 p-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-girl">
        {t('live.girls_under', { name: boy.name })}
      </p>

      {girlsUnderThisBoy.length > 0 && (
        <ul className="mb-2 space-y-1.5">
          {girlsUnderThisBoy.map((row) => (
            <li
              key={row.id}
              className="flex items-center justify-between rounded-lg bg-girl-soft/70 px-3 py-2 text-sm"
            >
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-girl" />
                {userName(row.student_id)}
              </span>
              {canEdit && (
                <button
                  disabled={busyId === row.student_id}
                  onClick={() => handleToggle(row.student_id, true, row.id)}
                  className="text-xs font-medium text-venue-sub hover:text-danger disabled:opacity-40"
                >
                  {t('reconcile.remove')}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {availableGirls.length === 0 ? (
        <p className="px-1 text-xs text-venue-sub">{t('live.no_girls_left')}</p>
      ) : (
        <ul className="max-h-56 space-y-1 overflow-y-auto scrollbar-thin pr-1">
          {availableGirls.map((girl) => (
            <li key={girl.id}>
              <label className="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-venue-panel2">
                <span>{girl.name}</span>
                <input
                  type="checkbox"
                  checked={false}
                  disabled={busyId === girl.id || !canEdit}
                  onChange={() => handleToggle(girl.id, false, null)}
                  className="h-4 w-4 accent-girl disabled:cursor-not-allowed disabled:opacity-40"
                />
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

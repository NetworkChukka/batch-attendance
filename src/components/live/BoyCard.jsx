import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import GirlChecklist from './GirlChecklist';

export default function BoyCard({
  boy,
  isPresent,
  isAbsent,
  girlsUnderThisBoy,
  availableGirls,
  allUsers,
  onMarkPresent,
  onCheckInGirl,
  onRemoveAttendance,
  onOpenAbsence,
  canEdit = true,
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [marking, setMarking] = useState(false);

  const handleMarkPresent = async () => {
    if (!canEdit) return;
    setMarking(true);
    try {
      await onMarkPresent(boy.id);
      setExpanded(true);
    } finally {
      setMarking(false);
    }
  };

  // View-only users can still expand an already-present boy's checklist to
  // see who's under him, just can't check anyone in/out.
  const handleRowClick = () => {
    if (isPresent) {
      setExpanded((v) => !v);
    } else if (canEdit) {
      handleMarkPresent();
    }
  };

  return (
    <div
      className={`rounded-xl2 border p-4 transition ${
        isPresent ? 'border-boy/50 bg-boy-soft/60' : 'border-venue-line bg-venue-panel'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <button className="flex flex-1 items-center gap-3 text-left" onClick={handleRowClick}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-boy/20 font-display font-semibold text-boy">
            {boy.name.charAt(0)}
          </span>
          <span>
            <span className="block font-medium text-venue-text">{boy.name}</span>
            {isPresent && (
              <span className="block text-xs text-venue-sub">
                {girlsUnderThisBoy.length} {t('live.girls').toLowerCase?.() ?? ''}
              </span>
            )}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-2">
          {isAbsent && (
            <span className="rounded-full bg-danger/15 px-2.5 py-1 text-xs font-semibold text-danger">
              {t('live.mark_absent')}
            </span>
          )}
          {isPresent ? (
            <span className="flex items-center gap-1 rounded-full bg-ok/15 px-3 py-1.5 text-xs font-semibold text-ok">
              ✓ {t('live.present')}
            </span>
          ) : (
            canEdit && (
              <button
                disabled={marking}
                onClick={handleMarkPresent}
                className="rounded-full bg-boy px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm shadow-boy/30 transition hover:bg-boy/90 disabled:opacity-50"
              >
                {t('live.mark_present')}
              </button>
            )
          )}
          {!isPresent && !isAbsent && canEdit && (
            <button
              onClick={() => onOpenAbsence(boy)}
              className="rounded-full border border-venue-line px-2.5 py-1.5 text-xs text-venue-sub hover:border-danger/60 hover:text-danger"
            >
              {t('live.mark_absent')}
            </button>
          )}
        </div>
      </div>

      {isPresent && expanded && (
        <GirlChecklist
          boy={boy}
          allUsers={allUsers}
          girlsUnderThisBoy={girlsUnderThisBoy}
          availableGirls={availableGirls}
          onCheckIn={onCheckInGirl}
          onRemove={onRemoveAttendance}
          canEdit={canEdit}
        />
      )}
    </div>
  );
}

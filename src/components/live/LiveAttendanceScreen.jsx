import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useEventData } from '../../hooks/useEventData';
import { useEventRole } from '../../hooks/useEventRole';
import BoyCard from './BoyCard';
import CheckpointPanel from './CheckpointPanel';
import AbsenceModal from '../absence/AbsenceModal';
import LanguageToggle from '../shared/LanguageToggle';

export default function LiveAttendanceScreen({ eventId, currentUser }) {
  const { t } = useTranslation();
  const {
    loading,
    error,
    event,
    users,
    boys,
    girls,
    attendance,
    absentIds,
    presentIds,
    checkpoints,
    girlsBySupervisor,
    markBoyPresent,
    checkInGirl,
    removeAttendance,
    logCheckpointSighting,
    markAbsent,
  } = useEventData(eventId, currentUser);

  const { isAdmin, canMarkVenue, canLogCheckpoint, checkpointName, loading: roleLoading } = useEventRole(
    eventId,
    currentUser
  );
  const canEditVenue = isAdmin || canMarkVenue;

  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('roster'); // 'roster' | 'checkpoint'
  const [absenceTarget, setAbsenceTarget] = useState(null);

  const filteredBoys = useMemo(() => {
    if (!search.trim()) return boys;
    const q = search.toLowerCase();
    return boys.filter((b) => b.name.toLowerCase().includes(q));
  }, [boys, search]);

  const availableGirls = (excludeSupervisorId) =>
    girls.filter((g) => !presentIds.has(g.id));

  const boysPresentCount = attendance.filter((a) => a.supervisor_id === null).length;
  const girlsPresentCount = attendance.length - boysPresentCount;

  if (loading) {
    return <div className="flex h-screen items-center justify-center text-venue-sub">{t('common.loading')}</div>;
  }
  if (error) {
    return <div className="flex h-screen items-center justify-center text-danger">{t('common.error')}</div>;
  }

  return (
    <div className="mx-auto min-h-screen max-w-lg pb-24">
      <header className="sticky top-0 z-10 border-b border-venue-line bg-venue-bg/95 px-4 pb-3 pt-4 backdrop-blur">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-lg font-bold text-venue-text">{event?.title}</h1>
            <p className="text-xs text-venue-sub">{event?.date}</p>
          </div>
          <LanguageToggle />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 font-mono">
          <StatBadge label={t('live.boys')} value={boysPresentCount} color="text-boy" />
          <StatBadge label={t('live.girls')} value={girlsPresentCount} color="text-girl" />
          <StatBadge label={t('live.total')} value={attendance.length} color="text-ok" />
        </div>

        <div className="mt-3 flex gap-1 rounded-full bg-venue-panel p-1">
          <TabButton active={tab === 'roster'} onClick={() => setTab('roster')} label={t('nav.live')} />
          <TabButton active={tab === 'checkpoint'} onClick={() => setTab('checkpoint')} label={t('live.checkpoint_tab')} />
        </div>
      </header>

      <main className="px-4 pt-4">
        {!roleLoading && !isAdmin && !canMarkVenue && !canLogCheckpoint && (
          <div className="mb-4 rounded-xl2 border border-warn/30 bg-warn/10 px-4 py-3 text-xs text-warn">
            {t('roles.view_only_banner')}
          </div>
        )}
        {tab === 'roster' ? (
          <>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('live.search_placeholder')}
              className="mb-4 w-full rounded-xl2 border border-venue-line bg-venue-panel px-4 py-3 text-sm text-venue-text placeholder:text-venue-sub focus:border-boy focus:outline-none"
            />

            <div className="space-y-3">
              {filteredBoys.map((boy) => (
                <BoyCard
                  key={boy.id}
                  boy={boy}
                  isPresent={presentIds.has(boy.id)}
                  isAbsent={absentIds.has(boy.id)}
                  girlsUnderThisBoy={girlsBySupervisor(boy.id)}
                  availableGirls={availableGirls(boy.id)}
                  allUsers={users}
                  onMarkPresent={markBoyPresent}
                  onCheckInGirl={checkInGirl}
                  onRemoveAttendance={removeAttendance}
                  onOpenAbsence={setAbsenceTarget}
                  canEdit={canEditVenue}
                />
              ))}
            </div>
          </>
        ) : (
          <CheckpointPanel
            users={users}
            onLogSighting={logCheckpointSighting}
            recentLogs={checkpoints}
            canLog={isAdmin || canLogCheckpoint}
            lockedLocation={isAdmin ? null : checkpointName}
          />
        )}
      </main>

      {canEditVenue && (
        <AbsenceModal student={absenceTarget} onClose={() => setAbsenceTarget(null)} onSave={markAbsent} />
      )}
    </div>
  );
}

function StatBadge({ label, value, color }) {
  return (
    <div className="rounded-xl2 border border-venue-line bg-venue-panel px-3 py-2 text-center">
      <div className={`text-xl font-bold ${color}`}>{value}</div>
      <div className="text-[10px] uppercase tracking-wide text-venue-sub">{label}</div>
    </div>
  );
}

function TabButton({ active, onClick, label }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 rounded-full py-2 text-xs font-semibold transition ${
        active ? 'bg-boy text-white' : 'text-venue-sub'
      }`}
    >
      {label}
    </button>
  );
}

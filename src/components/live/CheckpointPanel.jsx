import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function CheckpointPanel({ users, onLogSighting, recentLogs, canLog = true, lockedLocation = null }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [location, setLocation] = useState(lockedLocation || '');
  const [saving, setSaving] = useState(false);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return users.filter((u) => u.name.toLowerCase().includes(q)).slice(0, 6);
  }, [query, users]);

  const nameFor = (id) => users.find((u) => u.id === id)?.name || '—';

  const handleLog = async () => {
    const effectiveLocation = (lockedLocation || location).trim();
    if (!selected || !effectiveLocation) return;
    setSaving(true);
    try {
      await onLogSighting(selected.id, effectiveLocation);
      setSelected(null);
      setLocation(lockedLocation || '');
      setQuery('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl2 border border-venue-line bg-venue-panel p-4">
      {!canLog && (
        <div className="mb-3 rounded-lg border border-warn/30 bg-warn/10 px-3 py-2 text-xs text-warn">
          {t('roles.view_only_banner')}
        </div>
      )}

      {canLog && (
        <div className="space-y-3">
          <input
            value={selected ? selected.name : query}
            onChange={(e) => {
              setSelected(null);
              setQuery(e.target.value);
            }}
            placeholder={t('live.search_placeholder')}
            className="w-full rounded-lg border border-venue-line bg-venue-bg px-3 py-2.5 text-sm text-venue-text placeholder:text-venue-sub focus:border-boy focus:outline-none"
          />

          {results.length > 0 && !selected && (
            <ul className="divide-y divide-venue-line overflow-hidden rounded-lg border border-venue-line">
              {results.map((u) => (
                <li key={u.id}>
                  <button
                    onClick={() => {
                      setSelected(u);
                      setQuery('');
                    }}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-venue-panel2"
                  >
                    <span>{u.name}</span>
                    <span className={`h-1.5 w-1.5 rounded-full ${u.gender === 'boy' ? 'bg-boy' : 'bg-girl'}`} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <input
            value={lockedLocation || location}
            onChange={(e) => !lockedLocation && setLocation(e.target.value)}
            readOnly={!!lockedLocation}
            placeholder={t('live.checkpoint_location_placeholder')}
            className={`w-full rounded-lg border border-venue-line bg-venue-bg px-3 py-2.5 text-sm text-venue-text placeholder:text-venue-sub focus:border-boy focus:outline-none ${
              lockedLocation ? 'cursor-not-allowed opacity-70' : ''
            }`}
          />

          <button
            disabled={!selected || !(lockedLocation || location).trim() || saving}
            onClick={handleLog}
            className="w-full rounded-lg bg-venue-panel2 py-2.5 text-sm font-semibold text-venue-text ring-1 ring-venue-line transition hover:ring-boy/60 disabled:opacity-40"
          >
            {t('live.log_sighting')}
          </button>
        </div>
      )}

      {recentLogs.length > 0 && (
        <ul className="mt-4 max-h-48 space-y-1.5 overflow-y-auto scrollbar-thin pr-1">
          {recentLogs.slice(0, 10).map((log) => (
            <li key={log.id} className="flex items-center justify-between text-xs text-venue-sub">
              <span className="text-venue-text">{nameFor(log.student_id)}</span>
              <span>{log.location_name}</span>
              <span>{new Date(log.spotted_at).toLocaleTimeString()}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

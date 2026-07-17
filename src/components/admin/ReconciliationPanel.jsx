import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function ReconciliationPanel({ event, boysPresent, girlsPresent, onSave }) {
  const { t } = useTranslation();
  const [physicalBoys, setPhysicalBoys] = useState(event?.physical_sheet_count_boys ?? 0);
  const [physicalGirls, setPhysicalGirls] = useState(event?.physical_sheet_count_girls ?? 0);
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState('');

  useEffect(() => {
    setPhysicalBoys(event?.physical_sheet_count_boys ?? 0);
    setPhysicalGirls(event?.physical_sheet_count_girls ?? 0);
  }, [event?.physical_sheet_count_boys, event?.physical_sheet_count_girls]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({ boys: Number(physicalBoys) || 0, girls: Number(physicalGirls) || 0 });
      setFlash(t('common.confirm'));
      setTimeout(() => setFlash(''), 1200);
    } finally {
      setSaving(false);
    }
  };

  const boysDiff = Number(physicalBoys) - boysPresent;
  const girlsDiff = Number(physicalGirls) - girlsPresent;
  const totalDiff = boysDiff + girlsDiff;

  const Variance = ({ diff }) => {
    if (diff === 0) return <span className="font-semibold text-ok">{t('reconciliation.matched')}</span>;
    if (diff > 0) return <span className="font-semibold text-warn">{t('reconciliation.missing')}: {diff}</span>;
    return <span className="font-semibold text-danger">{t('reconciliation.extra')}: {Math.abs(diff)}</span>;
  };

  return (
    <section className="rounded-xl2 border border-venue-line bg-venue-panel p-4">
      <h2 className="font-display text-sm font-semibold text-venue-text">{t('reconciliation.title')}</h2>
      <p className="mt-0.5 text-xs text-venue-sub">{t('reconciliation.subtitle')}</p>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-xs text-venue-sub">{t('reconciliation.physical_boys')}</span>
          <input
            type="number"
            min="0"
            value={physicalBoys}
            onChange={(e) => setPhysicalBoys(e.target.value)}
            className="mt-1 w-full rounded-lg border border-venue-line bg-venue-bg px-3 py-2 text-sm text-venue-text focus:border-boy focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-xs text-venue-sub">{t('reconciliation.physical_girls')}</span>
          <input
            type="number"
            min="0"
            value={physicalGirls}
            onChange={(e) => setPhysicalGirls(e.target.value)}
            className="mt-1 w-full rounded-lg border border-venue-line bg-venue-bg px-3 py-2 text-sm text-venue-text focus:border-girl focus:outline-none"
          />
        </label>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="mt-3 w-full rounded-lg bg-venue-panel2 py-2.5 text-sm font-semibold text-venue-text ring-1 ring-venue-line hover:ring-boy/60 disabled:opacity-50"
      >
        {t('reconciliation.save')}
      </button>
      {flash && <p className="mt-1 text-center text-xs text-ok">{flash}</p>}

      <div className="mt-4 space-y-1.5 rounded-lg bg-venue-bg/60 p-3 font-mono text-xs">
        <div className="flex justify-between">
          <span className="text-venue-sub">{t('live.boys')}</span>
          <span>
            {t('reconciliation.system_count')}: {boysPresent} · {t('reconciliation.physical_count')}: {physicalBoys || 0}
          </span>
          <Variance diff={boysDiff} />
        </div>
        <div className="flex justify-between">
          <span className="text-venue-sub">{t('live.girls')}</span>
          <span>
            {t('reconciliation.system_count')}: {girlsPresent} · {t('reconciliation.physical_count')}: {physicalGirls || 0}
          </span>
          <Variance diff={girlsDiff} />
        </div>
        <div className="flex justify-between border-t border-venue-line pt-1.5 font-semibold">
          <span className="text-venue-sub">{t('live.total')}</span>
          <span>
            {t('reconciliation.system_count')}: {boysPresent + girlsPresent} · {t('reconciliation.physical_count')}:{' '}
            {(Number(physicalBoys) || 0) + (Number(physicalGirls) || 0)}
          </span>
          <Variance diff={totalDiff} />
        </div>
      </div>
    </section>
  );
}

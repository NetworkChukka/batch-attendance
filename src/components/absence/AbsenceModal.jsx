import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const REASONS = [
  { value: 'medical', category: 'medical', labelKey: 'absence.reason_medical' },
  { value: 'exam', category: 'private', labelKey: 'absence.reason_exam' },
  { value: 'transport', category: 'private', labelKey: 'absence.reason_transport' },
  { value: 'personal', category: 'private', labelKey: 'absence.reason_personal' },
  { value: 'other', category: 'private', labelKey: 'absence.reason_other' },
];

export default function AbsenceModal({ student, onClose, onSave }) {
  const { t } = useTranslation();
  const [reasonType, setReasonType] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!student) return null;

  const handleSave = async () => {
    if (!reasonType) {
      setError(t('absence.reason_required'));
      return;
    }
    setSaving(true);
    try {
      const reason = REASONS.find((r) => r.value === reasonType);
      await onSave({
        studentId: student.id,
        reasonType: reason.value,
        reasonCategory: reason.category,
        note,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center">
      <div className="w-full max-w-md rounded-t-xl2 border border-venue-line bg-venue-panel p-5 sm:rounded-xl2">
        <h2 className="font-display text-lg font-semibold text-venue-text">
          {t('absence.title')} — {student.name}
        </h2>

        <div className="mt-4 space-y-2">
          <label className="text-xs font-medium uppercase tracking-wide text-venue-sub">
            {t('absence.reason_type')}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {REASONS.map((r) => (
              <button
                key={r.value}
                onClick={() => {
                  setReasonType(r.value);
                  setError('');
                }}
                className={`rounded-lg border px-3 py-2 text-sm transition ${
                  reasonType === r.value
                    ? 'border-boy bg-boy/15 text-venue-text'
                    : 'border-venue-line text-venue-sub hover:border-boy/40'
                }`}
              >
                {t(r.labelKey)}
              </button>
            ))}
          </div>
          {error && <p className="text-xs text-danger">{error}</p>}
        </div>

        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t('absence.note_placeholder')}
          rows={2}
          className="mt-3 w-full resize-none rounded-lg border border-venue-line bg-venue-bg px-3 py-2 text-sm text-venue-text placeholder:text-venue-sub focus:border-boy focus:outline-none"
        />

        <div className="mt-4 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 rounded-lg border border-venue-line py-2.5 text-sm font-medium text-venue-sub"
          >
            {t('common.cancel')}
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 rounded-lg bg-danger py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {t('absence.save')}
          </button>
        </div>
      </div>
    </div>
  );
}

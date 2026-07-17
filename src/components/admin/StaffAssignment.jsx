import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function StaffAssignment({ users, eventStaff, onAssign, onRemove }) {
  const { t } = useTranslation();
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState('');
  const [checkpointName, setCheckpointName] = useState('');
  const [saving, setSaving] = useState(false);

  const nameFor = (id) => users.find((u) => u.id === id)?.name || '—';
  const assignedUserIds = new Set(eventStaff.map((s) => s.user_id));
  // Admins are a fixed system role (users.role === 'admin') and don't need an
  // event_staff row; everyone else defaults to view-only until assigned here.
  const assignableUsers = users.filter((u) => u.role !== 'admin');

  const handleAssign = async () => {
    if (!userId || !role) return;
    if (role === 'data_entry_checkpoint' && !checkpointName.trim()) return;
    setSaving(true);
    try {
      await onAssign({ userId, assignedRole: role, checkpointName: checkpointName.trim() });
      setUserId('');
      setRole('');
      setCheckpointName('');
    } finally {
      setSaving(false);
    }
  };

  const roleLabel = (s) =>
    s.assigned_role === 'data_entry_venue'
      ? t('roles.data_entry_venue')
      : `${t('roles.data_entry_checkpoint')} — ${s.checkpoint_name}`;

  return (
    <section className="rounded-xl2 border border-venue-line bg-venue-panel p-4">
      <h2 className="font-display text-sm font-semibold text-venue-text">{t('staff.title')}</h2>
      <p className="mt-0.5 text-xs text-venue-sub">{t('staff.subtitle')}</p>

      <div className="mt-3 flex flex-wrap gap-2">
        <select
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          className="flex-1 rounded-lg border border-venue-line bg-venue-bg px-2 py-2 text-xs text-venue-text"
        >
          <option value="">{t('staff.select_user')}</option>
          {assignableUsers.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} {assignedUserIds.has(u.id) ? `(${t('staff.already_assigned')})` : ''}
            </option>
          ))}
        </select>

        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="rounded-lg border border-venue-line bg-venue-bg px-2 py-2 text-xs text-venue-text"
        >
          <option value="">{t('staff.select_role')}</option>
          <option value="data_entry_venue">{t('roles.data_entry_venue')}</option>
          <option value="data_entry_checkpoint">{t('roles.data_entry_checkpoint')}</option>
        </select>

        {role === 'data_entry_checkpoint' && (
          <input
            value={checkpointName}
            onChange={(e) => setCheckpointName(e.target.value)}
            placeholder={t('staff.checkpoint_name_placeholder')}
            className="rounded-lg border border-venue-line bg-venue-bg px-2 py-2 text-xs text-venue-text placeholder:text-venue-sub"
          />
        )}

        <button
          onClick={handleAssign}
          disabled={saving || !userId || !role || (role === 'data_entry_checkpoint' && !checkpointName.trim())}
          className="rounded-lg bg-boy px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
        >
          {t('staff.assign')}
        </button>
      </div>

      <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-venue-sub">
        {t('staff.current_assignments')}
      </h3>
      {eventStaff.length === 0 ? (
        <p className="mt-1 text-sm text-venue-sub">{t('staff.no_staff')}</p>
      ) : (
        <ul className="mt-2 divide-y divide-venue-line">
          {eventStaff.map((s) => (
            <li key={s.id} className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm text-venue-text">{nameFor(s.user_id)}</p>
                <p className="text-xs text-venue-sub">{roleLabel(s)}</p>
              </div>
              <button
                onClick={() => onRemove(s.id)}
                className="text-xs font-medium text-venue-sub hover:text-danger"
              >
                {t('staff.remove')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

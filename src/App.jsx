import { useState } from 'react';
import LiveAttendanceScreen from './components/live/LiveAttendanceScreen';
import AdminDashboard from './components/admin/AdminDashboard';
import ReconcileScreen from './components/admin/ReconcileScreen';

// TODO: replace with real auth (Supabase Auth) + active event lookup.
// For now these are placeholders wired to env/config so the app is runnable
// against a seeded database.
const DEMO_EVENT_ID = import.meta.env.VITE_DEMO_EVENT_ID || '';
// role here only matters for the fixed 'admin' check — everyone else's real
// permissions come from the event_staff table via useEventRole, per-event.
const DEMO_USER = {
  id: import.meta.env.VITE_DEMO_USER_ID || '',
  role: import.meta.env.VITE_DEMO_USER_ROLE || 'admin',
};

export default function App() {
  const [screen, setScreen] = useState('live'); // 'live' | 'admin' | 'reconcile'
  const isAdmin = DEMO_USER.role === 'admin';

  if (!DEMO_EVENT_ID) {
    return (
      <div className="flex h-screen items-center justify-center px-6 text-center text-venue-sub">
        Set VITE_DEMO_EVENT_ID (and VITE_DEMO_USER_ID) in your .env to load an event.
      </div>
    );
  }

  // The Admin dashboard and Reconcile screen are gated to the fixed system
  // admin only — event_staff roles only ever grant Live-screen data entry,
  // never admin/settings/reconcile access.
  const effectiveScreen = !isAdmin && screen !== 'live' ? 'live' : screen;

  return (
    <>
      {effectiveScreen === 'live' && (
        <LiveAttendanceScreen eventId={DEMO_EVENT_ID} currentUser={DEMO_USER} />
      )}
      {effectiveScreen === 'admin' && (
        <AdminDashboard
          eventId={DEMO_EVENT_ID}
          currentUser={DEMO_USER}
          onOpenReconcile={() => setScreen('reconcile')}
        />
      )}
      {effectiveScreen === 'reconcile' && (
        <ReconcileScreen
          eventId={DEMO_EVENT_ID}
          currentUser={DEMO_USER}
          onBack={() => setScreen('admin')}
        />
      )}

      {isAdmin && (
        <nav className="fixed bottom-0 left-0 right-0 flex justify-center border-t border-venue-line bg-venue-panel/95 backdrop-blur">
          <div className="flex w-full max-w-lg">
            {['live', 'admin'].map((s) => (
              <button
                key={s}
                onClick={() => setScreen(s)}
                className={`flex-1 py-3 text-xs font-semibold ${
                  screen === s || (s === 'admin' && screen === 'reconcile') ? 'text-boy' : 'text-venue-sub'
                }`}
              >
                {s === 'live' ? 'Live' : 'Admin'}
              </button>
            ))}
          </div>
        </nav>
      )}
    </>
  );
}

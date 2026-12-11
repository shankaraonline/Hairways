import { useEffect, useState } from 'react';
import { api, getToken, setToken } from './api/client';
import { SALON_NAME } from './utils/format';
import ThemeToggle from './components/ThemeToggle';
import FrontView from './components/FrontView';
import AdminLogin from './components/AdminLogin';
import AdminPanel from './components/AdminPanel';

export default function App() {
  const [view, setView] = useState('front'); // 'front' | 'admin'
  const [adminUser, setAdminUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    api
      .me()
      .then((res) => setAdminUser(res.username))
      .catch(() => {
        setToken('');
        setAdminUser(null);
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  const handleLogout = () => {
    setToken('');
    setAdminUser(null);
  };

  return (
    <>
      <header className="app-header">
        <div className="app-header-inner">
          <div className="brand" onClick={() => setView('front')} title="Go to Front Desk">
            <img src="/images/logo.webp" alt={SALON_NAME} className="header-logo" />
          </div>

          <div className="header-actions">
            {view === 'front' ? (
              <button
                type="button"
                className="btn-hdr btn-hdr-primary"
                onClick={() => setView('admin')}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                Admin Panel
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn-hdr btn-hdr-ghost"
                  onClick={() => setView('front')}
                >
                  ← Front Desk
                </button>
                {adminUser && (
                  <button
                    type="button"
                    className="btn-hdr btn-hdr-danger"
                    onClick={handleLogout}
                  >
                    Log out
                  </button>
                )}
              </>
            )}

            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="wrap">
        {view === 'front' ? (
          <FrontView />
        ) : checkingAuth ? (
          <div className="card">
            <p className="mu">Verifying admin session…</p>
          </div>
        ) : adminUser ? (
          <AdminPanel onLogout={handleLogout} />
        ) : (
          <AdminLogin onSuccess={(user) => setAdminUser(user)} />
        )}
      </main>
    </>
  );
}

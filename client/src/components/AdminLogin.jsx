import { useState } from 'react';
import { api, setToken } from '../api/client';
import { SALON_NAME } from '../utils/format';

export default function AdminLogin({ onSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const res = await api.login(username.trim(), password);
      setToken(res.token);
      onSuccess(res.username);
    } catch (e) {
      setErr(e.message || 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="card login" onSubmit={handleSubmit}>
      <h1>{SALON_NAME}</h1>
      <p className="mu">Secured Admin Login — Sign in to manage employees, missed entries, dashboard &amp; payroll.</p>

      <div className="f" style={{ gridTemplateColumns: '1fr' }}>
        <div>
          <label>Admin Username</label>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
          />
        </div>

        <div>
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </div>

        <button className="b" type="submit" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in to Admin Panel'}
        </button>
      </div>

      {err && <p className="er">{err}</p>}
    </form>
  );
}

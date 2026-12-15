import { useEffect, useState } from 'react';
import { api } from '../api/client';

export default function AdminServices({ onAuthError }) {
  const [services, setServices] = useState([]);
  const [newService, setNewService] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadServices = async () => {
    setLoading(true);
    setErr('');
    try {
      const list = await api.getRoles();
      setServices(list);
    } catch (e) {
      if (e.status === 401 || e.status === 403) onAuthError?.();
      else setErr(e.message || 'Failed to load services.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  const handleAddService = async (e) => {
    e.preventDefault();
    if (!newService.trim()) return;
    setErr('');
    setMsg('');
    setSaving(true);
    try {
      const created = await api.createRole(newService.trim());
      setServices((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setNewService('');
      setMsg(`Service "${created.name}" added.`);
    } catch (e) {
      if (e.status === 401 || e.status === 403) onAuthError?.();
      else setErr(e.message || 'Could not add service.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteService = async (svc) => {
    if (!window.confirm(`Remove service "${svc.name}"?`)) return;
    setErr('');
    setMsg('');
    try {
      await api.deleteRole(svc._id);
      setServices((prev) => prev.filter((x) => x._id !== svc._id));
      setMsg(`Service "${svc.name}" removed.`);
    } catch (e) {
      if (e.status === 401 || e.status === 403) onAuthError?.();
      else setErr(e.message || 'Could not remove service.');
    }
  };

  return (
    <div>
      <form className="card" onSubmit={handleAddService}>
        <h2>Add Service</h2>
        <p className="mu" style={{ marginTop: -6, fontSize: 13 }}>
          Create services (e.g. Haircut, Beard Shaving, Hair Color). All employees can perform any
          service listed here, and they appear in the Front View dropdown.
        </p>

        <div style={{ display: 'flex', gap: 12, maxWidth: 500, alignItems: 'center' }}>
          <input
            value={newService}
            onChange={(e) => setNewService(e.target.value)}
            placeholder="Enter service name (e.g. Beard Shaving)"
            required
          />
          <button className="b" type="submit" disabled={saving} style={{ whiteSpace: 'nowrap' }}>
            {saving ? 'Adding…' : 'Add Service'}
          </button>
        </div>

        {msg && <p className="ok" style={{ marginBottom: 0 }}>{msg}</p>}
        {err && <p className="er" style={{ marginBottom: 0 }}>{err}</p>}
      </form>

      <div className="card">
        <h2>Available Services ({services.length})</h2>
        {loading ? (
          <p className="mu">Loading services…</p>
        ) : services.length > 0 ? (
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Service Name</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {services.map((s) => (
                  <tr key={s._id}>
                    <td><b>{s.name}</b></td>
                    <td className="n">
                      <button
                        type="button"
                        className="g d"
                        onClick={() => handleDeleteService(s)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mu">No services added yet.</p>
        )}
      </div>
    </div>
  );
}

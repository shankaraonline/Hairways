import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { inr, todayLocal } from '../utils/format';

const BLANK_EMP = {
  name: '',
  phone: '',
  joiningDate: todayLocal(),
  fixedSalary: '',
};

export default function AdminEmployees({ onAuthError }) {
  const [employees, setEmployees] = useState([]);
  const [services, setServices] = useState([]);
  const [newService, setNewService] = useState('');
  const [form, setForm] = useState(BLANK_EMP);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadAll = async () => {
    try {
      setErr('');
      const [empList, svcList] = await Promise.all([api.getEmployees(), api.getRoles()]);
      setEmployees(empList);
      setServices(svcList);
    } catch (e) {
      if (e.status === 401 || e.status === 403) onAuthError?.();
      else setErr(e.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAddService = async (e) => {
    e.preventDefault();
    if (!newService.trim()) return;
    setErr('');
    setMsg('');
    try {
      const created = await api.createRole(newService.trim());
      setServices((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      setNewService('');
      setMsg(`Service "${created.name}" added.`);
    } catch (e) {
      if (e.status === 401 || e.status === 403) onAuthError?.();
      else setErr(e.message || 'Could not add service.');
    }
  };

  const handleDeleteService = async (svc) => {
    if (!window.confirm(`Remove service "${svc.name}"?`)) return;
    try {
      await api.deleteRole(svc._id);
      setServices((prev) => prev.filter((x) => x._id !== svc._id));
    } catch (e) {
      if (e.status === 401 || e.status === 403) onAuthError?.();
      else setErr(e.message || 'Could not remove service.');
    }
  };

  const handleSaveEmployee = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (!form.name.trim() || !form.joiningDate) {
      setErr('Employee name and joining date are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        joiningDate: form.joiningDate,
        fixedSalary: Number(form.fixedSalary) || 0,
      };

      if (editId) {
        const updated = await api.updateEmployee(editId, payload);
        setEmployees((prev) => prev.map((x) => (x._id === editId ? updated : x)));
        setMsg(`Updated ${updated.name}.`);
      } else {
        const created = await api.createEmployee(payload);
        setEmployees((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
        setMsg(`Added ${created.name}.`);
      }

      setEditId(null);
      setForm(BLANK_EMP);
    } catch (e) {
      if (e.status === 401 || e.status === 403) onAuthError?.();
      else setErr(e.message || 'Failed to save employee.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (emp) => {
    if (!window.confirm(`Remove ${emp.name}? Past entries and payroll history are preserved.`)) return;
    try {
      await api.deleteEmployee(emp._id);
      setEmployees((prev) => prev.filter((x) => x._id !== emp._id));
      setMsg(`Removed ${emp.name}.`);
    } catch (e) {
      if (e.status === 401 || e.status === 403) onAuthError?.();
      else setErr(e.message || 'Could not remove employee.');
    }
  };

  return (
    <div>
      <form className="card" onSubmit={handleAddService}>
        <h2>Services (Haircut, Beard Shaving, Hair Color…)</h2>
        <p className="mu" style={{ marginTop: -6, fontSize: 13 }}>
          All employees can perform any of these services. They appear in the Front View dropdown.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
          {services.map((s) => (
            <span
              key={s._id}
              className="badge"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px' }}
            >
              {s.name}
              <button
                type="button"
                onClick={() => handleDeleteService(s)}
                title={`Remove ${s.name}`}
                style={{
                  border: 0,
                  background: 'transparent',
                  color: 'var(--mu)',
                  cursor: 'pointer',
                  padding: 0,
                  fontSize: 12,
                  lineHeight: 1,
                }}
              >
                ✕
              </button>
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 10, maxWidth: 460 }}>
          <input
            value={newService}
            onChange={(e) => setNewService(e.target.value)}
            placeholder="Add new service (e.g. Beard Shaving)"
          />
          <button className="b" type="submit" style={{ whiteSpace: 'nowrap' }}>
            Add Service
          </button>
        </div>
      </form>

      <form className="card" onSubmit={handleSaveEmployee}>
        <h2>{editId ? 'Edit Employee' : 'Add Employee'}</h2>
        <p className="mu" style={{ marginTop: -6, fontSize: 13 }}>
          Fixed <b>5% incentive</b> on every bill is automatically applied to all employees.
        </p>
        <div className="f">
          <div>
            <label>Employee Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Full name"
              required
            />
          </div>

          <div>
            <label>Phone (optional)</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="Phone number"
            />
          </div>

          <div>
            <label>Joining Date</label>
            <input
              type="date"
              value={form.joiningDate}
              onChange={(e) => setForm((f) => ({ ...f, joiningDate: e.target.value }))}
              required
            />
          </div>

          <div>
            <label>Fixed Salary (₹ / month)</label>
            <input
              type="number"
              min="0"
              value={form.fixedSalary}
              onChange={(e) => setForm((f) => ({ ...f, fixedSalary: e.target.value }))}
              placeholder="15000"
            />
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button className="b" type="submit" disabled={saving}>
              {saving ? 'Saving…' : editId ? 'Update' : 'Save Employee'}
            </button>
            {editId && (
              <button
                type="button"
                className="g"
                onClick={() => {
                  setEditId(null);
                  setForm(BLANK_EMP);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        {msg && <p className="ok" style={{ marginBottom: 0 }}>{msg}</p>}
        {err && <p className="er" style={{ marginBottom: 0 }}>{err}</p>}
      </form>

      <div className="card">
        <h2>Saved Employees ({employees.length})</h2>
        {loading ? (
          <p className="mu">Loading employees…</p>
        ) : employees.length > 0 ? (
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Joining Date</th>
                  <th className="n">Fixed Salary</th>
                  <th className="n">Incentive</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => (
                  <tr key={emp._id}>
                    <td><b>{emp.name}</b></td>
                    <td>{emp.phone || '—'}</td>
                    <td>{emp.joiningDate}</td>
                    <td className="n">{inr(emp.fixedSalary)}</td>
                    <td className="n"><span className="badge ok">5% on bills</span></td>
                    <td className="n">
                      <button
                        type="button"
                        className="g"
                        onClick={() => {
                          setEditId(emp._id);
                          setForm({
                            name: emp.name,
                            phone: emp.phone || '',
                            joiningDate: emp.joiningDate,
                            fixedSalary: String(emp.fixedSalary),
                          });
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                      >
                        Edit
                      </button>{' '}
                      <button type="button" className="g d" onClick={() => handleRemove(emp)}>
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mu">No employees added yet.</p>
        )}
      </div>
    </div>
  );
}

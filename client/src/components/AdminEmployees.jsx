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
  const [form, setForm] = useState(BLANK_EMP);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadEmployees = async () => {
    try {
      setErr('');
      const empList = await api.getEmployees();
      setEmployees(empList);
    } catch (e) {
      if (e.status === 401 || e.status === 403) onAuthError?.();
      else setErr(e.message || 'Failed to load employees.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  const handleSaveEmployee = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    const cleanName = form.name.trim();
    const cleanPhone = form.phone.trim();
    const normPhone = (p) => p.replace(/[\s\-()]/g, '').trim();

    if (!cleanName || !form.joiningDate) {
      setErr('Employee name and joining date are required.');
      return;
    }

    const dupName = employees.some(
      (x) => x._id !== editId && x.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (dupName) {
      setErr('An employee with this name already exists.');
      return;
    }

    const targetPhone = normPhone(cleanPhone);
    if (targetPhone) {
      const dupPhone = employees.some(
        (x) => x._id !== editId && normPhone(x.phone || '') === targetPhone
      );
      if (dupPhone) {
        setErr('An employee with this phone number already exists.');
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        name: cleanName,
        phone: cleanPhone,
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

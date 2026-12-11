import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { inr, SALON_NAME, todayLocal } from '../utils/format';
import ExportButtons from './ExportButtons';

export default function AdminEntries({ from, to, periodLabel, onAuthError }) {
  const [employees, setEmployees] = useState([]);
  const [services, setServices] = useState([]);
  const [entries, setEntries] = useState([]);
  const [form, setForm] = useState({
    date: from === to ? from : todayLocal(),
    employeeId: '',
    service: '',
    billAmount: '',
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (from === to) {
      setForm((f) => ({ ...f, date: from }));
    }
  }, [from, to]);

  const loadData = async () => {
    setLoading(true);
    setErr('');
    try {
      const [empList, svcList, entryList] = await Promise.all([
        api.getEmployees(),
        api.getRoles(),
        api.getEntries(from, to),
      ]);
      setEmployees(empList);
      setServices(svcList);
      setEntries(entryList);
    } catch (e) {
      if (e.status === 401 || e.status === 403) onAuthError?.();
      else setErr(e.message || 'Failed to load entries.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [from, to]);

  const handleAdd = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    if (!form.employeeId || !form.service || !(Number(form.billAmount) > 0)) {
      setErr('Please select employee, service, and valid bill amount.');
      return;
    }

    setSubmitting(true);
    try {
      await api.createAdminEntry({
        date: form.date,
        employeeId: form.employeeId,
        service: form.service,
        billAmount: Number(form.billAmount),
      });
      setForm((f) => ({ ...f, service: '', billAmount: '' }));
      setMsg(`Entry added for ${form.date}.`);
      await loadData();
    } catch (e) {
      if (e.status === 401 || e.status === 403) onAuthError?.();
      else setErr(e.message || 'Could not add entry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this entry?')) return;
    try {
      await api.deleteEntry(id);
      setEntries((prev) => prev.filter((x) => x._id !== id));
    } catch (e) {
      if (e.status === 401 || e.status === 403) onAuthError?.();
      else setErr(e.message || 'Could not delete entry.');
    }
  };

  const totalBill = entries.reduce((sum, x) => sum + x.billAmount, 0);
  const totalInc = entries.reduce((sum, x) => sum + x.incentiveAmount, 0);

  return (
    <div>
      <form className="card" onSubmit={handleAdd}>
        <h2>Manual / Missed Entry (Admin)</h2>
        <p className="mu" style={{ marginTop: -4, fontSize: 13 }}>
          Admin can select any date to enter missed service bills reported by employees (5% incentive applied automatically).
        </p>

        <div className="f">
          <div>
            <label>Date (Any Date)</label>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              required
            />
          </div>

          <div>
            <label>Employee</label>
            <select
              value={form.employeeId}
              onChange={(e) => setForm((f) => ({ ...f, employeeId: e.target.value }))}
              required
            >
              <option value="">Select employee…</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Service Taken</label>
            <select
              value={form.service}
              onChange={(e) => setForm((f) => ({ ...f, service: e.target.value }))}
              required
            >
              <option value="">Select service…</option>
              {services.map((s) => (
                <option key={s._id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Bill Amount (₹)</label>
            <input
              type="number"
              min="1"
              value={form.billAmount}
              onChange={(e) => setForm((f) => ({ ...f, billAmount: e.target.value }))}
              placeholder="0"
              required
            />
          </div>

          <div>
            <button className="b" type="submit" disabled={submitting}>
              {submitting ? 'Saving…' : 'Add Entry'}
            </button>
          </div>
        </div>

        {msg && <p className="ok" style={{ marginBottom: 0 }}>{msg}</p>}
        {err && <p className="er" style={{ marginBottom: 0 }}>{err}</p>}
      </form>

      <div className="card">
        <h2>
          Entries for {periodLabel} ({entries.length})
        </h2>
        <p className="mu" style={{ marginTop: -4 }}>
          Bill {inr(totalBill)} · Incentive (5%) {inr(totalInc)} · Revenue{' '}
          <b className="ok">{inr(totalBill - totalInc)}</b>
        </p>

        {entries.length > 0 && (
          <ExportButtons
            title={`${SALON_NAME} - Entries ${periodLabel}`}
            file={`entries_${periodLabel.replace(/\s+/g, '_')}`}
            moneyCols={[3, 4, 5]}
            head={['Date', 'Employee', 'Service', 'Bill', 'Incentive (5%)', 'Revenue', 'Source']}
            body={[
              ...entries.map((e) => [
                e.date,
                e.employeeName,
                e.service,
                e.billAmount,
                e.incentiveAmount,
                e.billAmount - e.incentiveAmount,
                e.isMissedEntry ? 'Missed Entry (Admin)' : e.createdBy === 'admin' ? 'Admin' : 'Front Desk',
              ]),
              ['Total', '', '', totalBill, totalInc, totalBill - totalInc, ''],
            ]}
          />
        )}

        {loading ? (
          <p className="mu">Loading entries…</p>
        ) : entries.length > 0 ? (
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Employee</th>
                  <th>Service</th>
                  <th>Source</th>
                  <th className="n">Bill</th>
                  <th className="n">Incentive (5%)</th>
                  <th className="n">Revenue</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e._id}>
                    <td>{e.date}</td>
                    <td><b>{e.employeeName}</b></td>
                    <td><span className="badge">{e.service}</span></td>
                    <td>
                      {e.isMissedEntry ? (
                        <span className="badge warn">Missed (Admin)</span>
                      ) : (
                        <span className="badge">
                          {e.createdBy === 'admin' ? 'Admin' : 'Front'}
                        </span>
                      )}
                    </td>
                    <td className="n">{inr(e.billAmount)}</td>
                    <td className="n">{inr(e.incentiveAmount)}</td>
                    <td className="n ok">
                      <b>{inr(e.billAmount - e.incentiveAmount)}</b>
                    </td>
                    <td className="n">
                      <button
                        type="button"
                        className="g d"
                        onClick={() => handleDelete(e._id)}
                        title="Delete entry"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mu">No entries for this period.</p>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { inr, todayLocal } from '../utils/format';

export default function FrontView() {
  const [employees, setEmployees] = useState([]);
  const [services, setServices] = useState([]);
  const [todayEntries, setTodayEntries] = useState([]);
  const [serverDate, setServerDate] = useState(todayLocal());
  const [form, setForm] = useState({
    employeeId: '',
    service: '',
    billAmount: '',
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadFrontData = async () => {
    try {
      setErr('');
      const [emps, svcList, todayData] = await Promise.all([
        api.getPublicEmployees(),
        api.getRoles(),
        api.getTodayEntries(),
      ]);
      setEmployees(emps);
      setServices(svcList);
      setTodayEntries(todayData.entries || []);
      if (todayData.date) setServerDate(todayData.date);
    } catch (e) {
      setErr(e.message || 'Unable to connect to server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFrontData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');

    if (!form.employeeId) {
      setErr('Please select an employee.');
      return;
    }
    if (!form.service) {
      setErr('Please select a service.');
      return;
    }
    if (!(Number(form.billAmount) > 0)) {
      setErr('Please enter a valid bill amount.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.submitFrontEntry({
        employeeId: form.employeeId,
        service: form.service,
        billAmount: Number(form.billAmount),
      });
      setTodayEntries((prev) => [created, ...prev]);
      setForm((prev) => ({
        ...prev,
        service: '',
        billAmount: '',
      }));
      setMsg('Entry saved for today.');
    } catch (e) {
      setErr(e.message || 'Could not save entry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="notice">
        <div>
          <b>Front Desk Entry</b> — Employees cannot change the date here. If you missed a previous
          day&apos;s entry, please inform the Admin to add it manually.
        </div>
        <div className="date-pill" title="Date locked to today">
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
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
          {serverDate}
        </div>
      </div>

      <form className="card" onSubmit={handleSubmit}>
        <h2>Log Service Entry</h2>

        {!loading && employees.length === 0 && (
          <p className="er">No employees found. Ask Admin to add employees first.</p>
        )}

        <div className="f-row-4">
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
              step="1"
              value={form.billAmount}
              onChange={(e) => setForm((f) => ({ ...f, billAmount: e.target.value }))}
              placeholder="0"
              required
            />
          </div>

          <div>
            <button className="b" type="submit" disabled={submitting || employees.length === 0}>
              {submitting ? 'Saving…' : 'Add Entry'}
            </button>
          </div>
        </div>

        {msg && <p className="ok" style={{ marginBottom: 0 }}>{msg}</p>}
        {err && <p className="er" style={{ marginBottom: 0 }}>{err}</p>}
      </form>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h2 style={{ margin: 0 }}>Today&apos;s Entries ({todayEntries.length})</h2>
          <button type="button" className="g" onClick={loadFrontData}>
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="mu">Loading today&apos;s entries…</p>
        ) : todayEntries.length > 0 ? (
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Employee</th>
                  <th>Service</th>
                  <th className="n">Bill Amount</th>
                </tr>
              </thead>
              <tbody>
                {todayEntries.map((entry) => (
                  <tr key={entry._id}>
                    <td>{entry.date}</td>
                    <td><b>{entry.employeeName}</b></td>
                    <td><span className="badge">{entry.service}</span></td>
                    <td className="n">
                      <b>{inr(entry.billAmount)}</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mu">No entries logged today yet.</p>
        )}
      </div>
    </div>
  );
}

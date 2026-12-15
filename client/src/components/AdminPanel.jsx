import { useState } from 'react';
import { getPeriodRange, todayLocal } from '../utils/format';
import CalendarPicker from './CalendarPicker';
import AdminDashboard from './AdminDashboard';
import AdminEntries from './AdminEntries';
import AdminEmployees from './AdminEmployees';
import AdminServices from './AdminServices';
import AdminPayroll from './AdminPayroll';

const TABS = [
  ['dash', 'Dashboard'],
  ['entries', 'Manual / Entries'],
  ['employees', 'Employees'],
  ['services', 'Services'],
  ['payroll', 'Payroll'],
];

export default function AdminPanel({ onLogout }) {
  const [tab, setTab] = useState('dash');
  const [mode, setMode] = useState('day');
  const [day, setDay] = useState(todayLocal());

  const month = day.slice(0, 7);
  const range = getPeriodRange(mode, day);
  const periodLabel = mode === 'day' ? day : mode === 'month' ? month : `${range[0]} to ${range[1]}`;

  return (
    <div>
      <div className="admin-bar">
        <div className="tabs">
          {TABS.map(([key, label]) => (
            <button
              type="button"
              key={key}
              className={`tab ${tab === key ? 'on' : ''}`}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="toolbar-controls">
          <select
            className="ctrl-select"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
          >
            <option value="day">Day</option>
            <option value="week">Week</option>
            <option value="month">Month</option>
          </select>

          <CalendarPicker
            mode={mode}
            day={day}
            setDay={setDay}
            range={range}
            month={month}
            periodLabel={periodLabel}
          />

          <button
            type="button"
            className="btn-hdr btn-hdr-ghost"
            onClick={() => {
              setMode('day');
              setDay(todayLocal());
            }}
          >
            Today
          </button>
        </div>
      </div>

      {tab === 'dash' && (
        <AdminDashboard
          from={range[0]}
          to={range[1]}
          periodLabel={periodLabel}
          onAuthError={onLogout}
        />
      )}

      {tab === 'entries' && (
        <AdminEntries
          from={range[0]}
          to={range[1]}
          periodLabel={periodLabel}
          onAuthError={onLogout}
        />
      )}

      {tab === 'employees' && <AdminEmployees onAuthError={onLogout} />}

      {tab === 'services' && <AdminServices onAuthError={onLogout} />}

      {tab === 'payroll' && <AdminPayroll month={month} onAuthError={onLogout} />}
    </div>
  );
}

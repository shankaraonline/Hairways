import { useEffect, useState } from 'react';
import { todayLocal } from '../utils/format';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function CalendarPicker({ mode, day, setDay, range, month, periodLabel }) {
  const [open, setOpen] = useState(false);
  const [vy, setVy] = useState(+day.slice(0, 4));
  const [vm, setVm] = useState(+day.slice(5, 7) - 1);

  useEffect(() => {
    setVy(+day.slice(0, 4));
    setVm(+day.slice(5, 7) - 1);
  }, [day, open]);

  const pad = (n) => String(n).padStart(2, '0');
  const today = todayLocal();

  const navigate = (delta) => {
    if (mode === 'month') {
      setVy((y) => y + delta);
      return;
    }
    const d = new Date(Date.UTC(vy, vm + delta, 1));
    setVy(d.getUTCFullYear());
    setVm(d.getUTCMonth());
  };

  const lead = (new Date(Date.UTC(vy, vm, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(vy, vm + 1, 0)).getUTCDate();

  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        className="btn-hdr btn-hdr-ghost"
        onClick={() => setOpen((o) => !o)}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
        {periodLabel.replace(' to ', ' – ')}
      </button>

      {open && <div className="ov" onClick={() => setOpen(false)} />}

      {open && (
        <div className="pop">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <button type="button" className="g" onClick={() => navigate(-1)}>‹</button>
            <b>{mode === 'month' ? vy : `${MONTHS[vm]} ${vy}`}</b>
            <button type="button" className="g" onClick={() => navigate(1)}>›</button>
          </div>

          {mode === 'month' ? (
            <div className="mg">
              {MONTHS.map((m, i) => {
                const ym = `${vy}-${pad(i + 1)}`;
                return (
                  <button
                    type="button"
                    key={m}
                    className={ym === month ? 'in' : ''}
                    onClick={() => {
                      setDay(`${ym}-01`);
                      setOpen(false);
                    }}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="cg">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                <span key={`h-${i}`}>{d}</span>
              ))}
              {Array.from({ length: lead }, (_, i) => (
                <span key={`e-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const ds = `${vy}-${pad(vm + 1)}-${pad(i + 1)}`;
                const inRange = ds >= range[0] && ds <= range[1];
                return (
                  <button
                    type="button"
                    key={ds}
                    className={`${inRange ? 'in' : ''} ${ds === today ? 'td' : ''}`}
                    onClick={() => {
                      setDay(ds);
                      setOpen(false);
                    }}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { inr } from '../utils/format';

function BillTrendChart({ series, totalBill, prevBill }) {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!series || series.length === 0) {
    return <p className="mu">No bill data to chart yet.</p>;
  }

  const maxVal = Math.max(...series.map((d) => d.billAmount), 100);
  const nonZero = series.filter((d) => d.billAmount > 0);
  const highDay = nonZero.length
    ? nonZero.reduce((a, b) => (b.billAmount > a.billAmount ? b : a), nonZero[0])
    : null;
  const lowDay = nonZero.length
    ? nonZero.reduce((a, b) => (b.billAmount < a.billAmount ? b : a), nonZero[0])
    : null;

  const diff = totalBill - (prevBill || 0);
  const isUp = diff >= 0;

  const width = 600;
  const height = 240;
  const padL = 52;
  const padR = 18;
  const padT = 20;
  const padB = 32;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const xStep = series.length > 1 ? plotW / (series.length - 1) : plotW;

  const getX = (i) => (series.length > 1 ? padL + i * xStep : padL + plotW / 2);
  const getY = (val) => padT + plotH - (val / maxVal) * plotH;

  // Running average line for smooth multi-line analytics look
  let runningSum = 0;
  const avgSeries = series.map((d, i) => {
    runningSum += d.billAmount;
    return runningSum / (i + 1);
  });

  const billPoints = series.map((d, i) => `${getX(i)},${getY(d.billAmount)}`).join(' ');
  const revPoints = series
    .map((d, i) => `${getX(i)},${getY(d.netRevenue ?? Math.round(d.billAmount * 0.95))}`)
    .join(' ');
  const avgPoints = avgSeries.map((val, i) => `${getX(i)},${getY(val)}`).join(' ');

  const areaPoints =
    series.length > 1
      ? `${getX(0)},${padT + plotH} ${billPoints} ${getX(series.length - 1)},${padT + plotH}`
      : '';

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    val: Math.round(maxVal * t),
    y: padT + plotH - t * plotH,
  }));

  const hovered = hoverIdx !== null ? series[hoverIdx] : null;

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          flexWrap: 'wrap',
          gap: 10,
          marginBottom: 10,
        }}
      >
        <div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{inr(totalBill)}</div>
          <div style={{ fontSize: 13 }} className={isUp ? 'ok' : 'er'}>
            {isUp ? '▲' : '▼'} {inr(Math.abs(diff))} vs previous ({inr(prevBill || 0)})
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: 12 }}>
          {highDay && (
            <span className="badge ok">
              High: {inr(highDay.billAmount)} ({highDay.date.slice(5)})
            </span>
          )}
          {lowDay && (
            <span className="badge warn">
              Low: {inr(lowDay.billAmount)} ({lowDay.date.slice(5)})
            </span>
          )}
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 16, fontSize: 12, marginBottom: 8, flexWrap: 'wrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 12, height: 3, background: '#22c55e', display: 'inline-block', borderRadius: 2 }} />
          Bill Amount
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 12, height: 3, background: '#3b82f6', display: 'inline-block', borderRadius: 2 }} />
          Net Revenue
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 12, height: 3, background: '#f43f5e', display: 'inline-block', borderRadius: 2 }} />
          Moving Avg
        </span>
      </div>

      <div className="chart-wrap" style={{ position: 'relative' }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <linearGradient id="billAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22c55e" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#22c55e" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Y-Axis Labels */}
          {yTicks.map((t, idx) => (
            <g key={idx}>
              <line
                x1={padL}
                y1={t.y}
                x2={width - padR}
                y2={t.y}
                stroke="var(--bd)"
                strokeWidth="1"
                strokeDasharray={idx === 0 ? undefined : '3 3'}
              />
              <text
                x={padL - 8}
                y={t.y + 4}
                textAnchor="end"
                fontSize="10"
                fill="var(--mu)"
              >
                ₹{t.val.toLocaleString('en-IN')}
              </text>
            </g>
          ))}

          {/* Vertical Gridlines & X-Axis Labels */}
          {series.map((d, i) => {
            const x = getX(i);
            const showLabel = series.length <= 10 || i % Math.ceil(series.length / 8) === 0 || i === series.length - 1;
            return (
              <g key={d.date}>
                <line
                  x1={x}
                  y1={padT}
                  x2={x}
                  y2={padT + plotH}
                  stroke="var(--bd)"
                  strokeWidth="1"
                  strokeOpacity="0.45"
                />
                {showLabel && (
                  <text
                    x={x}
                    y={height - 10}
                    textAnchor="middle"
                    fontSize="10"
                    fill="var(--mu)"
                  >
                    {d.date.slice(5)}
                  </text>
                )}
              </g>
            );
          })}

          {/* Subtle green area under Bill Amount */}
          {areaPoints && <polygon points={areaPoints} fill="url(#billAreaGrad)" />}

          {/* Moving Avg Line (Pink/Red) */}
          {series.length > 1 && (
            <polyline
              fill="none"
              stroke="#f43f5e"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={avgPoints}
            />
          )}

          {/* Net Revenue Line (Blue) */}
          {series.length > 1 && (
            <polyline
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={revPoints}
            />
          )}

          {/* Bill Amount Line (Green) */}
          {series.length > 1 && (
            <polyline
              fill="none"
              stroke="#22c55e"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={billPoints}
            />
          )}

          {/* Data Points & Hover Targets */}
          {series.map((d, i) => {
            const x = getX(i);
            const y = getY(d.billAmount);
            const isHovered = hoverIdx === i;
            return (
              <g
                key={d.date}
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
                style={{ cursor: 'pointer' }}
              >
                {isHovered && (
                  <line
                    x1={x}
                    y1={padT}
                    x2={x}
                    y2={padT + plotH}
                    stroke="var(--tx)"
                    strokeWidth="1"
                    strokeOpacity="0.35"
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r={isHovered ? 5.5 : 3.5}
                  fill="#22c55e"
                  stroke="var(--card)"
                  strokeWidth="1.5"
                />
                <rect
                  x={x - (series.length > 1 ? xStep / 2 : 20)}
                  y={padT}
                  width={series.length > 1 ? xStep : 40}
                  height={plotH}
                  fill="transparent"
                />
              </g>
            );
          })}
        </svg>

        {hovered && (
          <div
            style={{
              marginTop: 8,
              padding: '8px 12px',
              borderRadius: 8,
              background: 'var(--bg)',
              border: '1px solid var(--bd)',
              fontSize: 12,
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <b>{hovered.date}</b>
            <span>Bill: <b>{inr(hovered.billAmount)}</b></span>
            <span className="ok">
              Revenue: <b>{inr(hovered.netRevenue ?? Math.round(hovered.billAmount * 0.95))}</b>
            </span>
            <span>Customers: <b>{hovered.customers}</b></span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminDashboard({ from, to, periodLabel, onAuthError }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErr('');
    api
      .getDashboard(from, to)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((e) => {
        if (e.status === 401 || e.status === 403) onAuthError?.();
        else if (active) setErr(e.message || 'Failed to load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [from, to]);

  if (loading) return <div className="card"><p className="mu">Loading dashboard…</p></div>;
  if (err) return <div className="card"><p className="er">{err}</p></div>;
  if (!data) return null;

  const { summary, billSeries, topEmployees = [], topService, employeeStats = [], serviceStats = [] } = data;
  const custDiff = summary.totalCustomers - (summary.prevCustomers || 0);

  return (
    <div>
      {/* Two-Column Executive Overview */}
      <div className="dash-split">
        {/* LEFT SIDE: Bill Amount Graph + Number of Customers Served */}
        <div className="dash-col">
          <div className="card" style={{ marginBottom: 0 }}>
            <h2>Bill Amount Trend · {periodLabel}</h2>
            <BillTrendChart
              series={billSeries}
              totalBill={summary.totalBill}
              prevBill={summary.prevBill}
            />
          </div>

          <div className="stat">
            <span>Customers Served · {periodLabel}</span>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 6 }}>
              <b style={{ fontSize: 30, marginBottom: 0 }}>{summary.totalCustomers}</b>
              <span className={custDiff >= 0 ? 'ok' : 'er'} style={{ fontSize: 13 }}>
                {custDiff >= 0 ? '▲' : '▼'} {Math.abs(custDiff)} vs previous ({summary.prevCustomers || 0})
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE: Total Revenue Generated + Top Employees 1, 2, 3 + Most Provided Service */}
        <div className="dash-col">
          <div className="highlight-card">
            <div className="label">Total Revenue Generated · {periodLabel}</div>
            <div className="title ok" style={{ fontSize: 28 }}>
              {inr(summary.netRevenue)}
            </div>
            <div className="mu" style={{ fontSize: 13 }}>
              Total Bill <b>{inr(summary.totalBill)}</b> − 5% Incentives{' '}
              <b>{inr(summary.totalIncentive)}</b>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 0 }}>
            <h2>Top Employees (1, 2, 3)</h2>
            {topEmployees.length > 0 ? (
              <div className="rank-list">
                {topEmployees.map((emp, idx) => (
                  <div
                    key={emp.employeeId}
                    className={`rank-item ${idx === 0 ? 'rank-1' : ''}`}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="rank-num">#{idx + 1}</span>
                      <div>
                        <div style={{ fontWeight: 700 }}>{emp.name}</div>
                        <div className="mu" style={{ fontSize: 12 }}>
                          {emp.customers} customers
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700 }}>{inr(emp.billAmount)}</div>
                      <div className="ok" style={{ fontSize: 12 }}>
                        Rev {inr(emp.netRevenue)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mu" style={{ marginBottom: 0 }}>No employee entries for this period yet.</p>
            )}
          </div>

          <div className="card" style={{ marginBottom: 0 }}>
            <h2>Most Provided Service</h2>
            {topService ? (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="badge ok" style={{ fontSize: 14, padding: '5px 12px' }}>
                    #1 {topService.service}
                  </span>
                  <b>{topService.customers} times · {inr(topService.billAmount)}</b>
                </div>
                {serviceStats.slice(1, 4).length > 0 && (
                  <div className="mu" style={{ fontSize: 13 }}>
                    Next: {serviceStats.slice(1, 4).map((s) => `${s.service} (${s.customers})`).join(' · ')}
                  </div>
                )}
              </div>
            ) : (
              <p className="mu" style={{ marginBottom: 0 }}>No services logged in this period yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Detailed Tables Below */}
      <div className="card">
        <h2>Employee Performance</h2>
        {employeeStats.some((r) => r.customers > 0) ? (
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Employee</th>
                  <th className="n">Customers</th>
                  <th className="n">Bill Amount</th>
                  <th className="n">Incentive (5%)</th>
                  <th className="n">Net Revenue</th>
                </tr>
              </thead>
              <tbody>
                {employeeStats.map((r, idx) => (
                  <tr key={r.employeeId}>
                    <td>{r.customers > 0 ? `#${idx + 1}` : '—'}</td>
                    <td>
                      <b>{r.name}</b>{' '}
                      {idx === 0 && r.customers > 0 && <span className="badge ok">Top</span>}
                    </td>
                    <td className="n">{r.customers}</td>
                    <td className="n">{inr(r.billAmount)}</td>
                    <td className="n">{inr(r.incentiveAmount)}</td>
                    <td className="n ok"><b>{inr(r.netRevenue)}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mu">No customer entries for this period yet.</p>
        )}
      </div>

      <div className="card">
        <h2>Service-wise Performance</h2>
        {serviceStats.length > 0 ? (
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Service</th>
                  <th className="n">Customers</th>
                  <th className="n">Bill Amount</th>
                  <th className="n">Incentive (5%)</th>
                  <th className="n">Net Revenue</th>
                </tr>
              </thead>
              <tbody>
                {serviceStats.map((s, idx) => (
                  <tr key={s.service}>
                    <td>
                      <b>{s.service}</b>{' '}
                      {idx === 0 && <span className="badge ok">Most Provided</span>}
                    </td>
                    <td className="n">{s.customers}</td>
                    <td className="n">{inr(s.billAmount)}</td>
                    <td className="n">{inr(s.incentiveAmount)}</td>
                    <td className="n ok"><b>{inr(s.netRevenue)}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mu">No service entries for this period yet.</p>
        )}
      </div>
    </div>
  );
}

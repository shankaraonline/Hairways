import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { inr, SALON_NAME } from '../utils/format';
import ExportButtons from './ExportButtons';

export default function AdminPayroll({ month, onAuthError }) {
  const [payroll, setPayroll] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  const loadPayroll = async () => {
    setLoading(true);
    setErr('');
    try {
      const res = await api.getPayroll(month);
      setPayroll(res);
    } catch (e) {
      if (e.status === 401 || e.status === 403) onAuthError?.();
      else setErr(e.message || 'Failed to load payroll.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayroll();
  }, [month]);

  const handleAdvanceBlur = async (employeeId, value) => {
    try {
      await api.saveAdvance(month, employeeId, Number(value) || 0);
      await loadPayroll();
    } catch (e) {
      if (e.status === 401 || e.status === 403) onAuthError?.();
      else setErr(e.message || 'Failed to save advance.');
    }
  };

  if (loading) return <div className="card"><p className="mu">Loading payroll…</p></div>;
  if (err) return <div className="card"><p className="er">{err}</p></div>;
  if (!payroll) return null;

  const { rows, totals } = payroll;

  return (
    <div className="card">
      <h2>Payroll for {month}</h2>

      {rows.length > 0 && (
        <ExportButtons
          title={`${SALON_NAME} - Payroll ${month}`}
          file={`payroll_${month}`}
          moneyCols={[2, 3, 4, 5, 6]}
          head={[
            'Employee',
            'Customers',
            'Bill Total',
            'Fixed Salary',
            'Incentive (5%)',
            'Advance',
            'Net Payable',
          ]}
          body={[
            ...rows.map((r) => [
              r.employee.name,
              r.customers,
              r.totalBill,
              r.employee.fixedSalary,
              r.totalIncentive,
              r.advance,
              r.netPayable,
            ]),
            [
              'Total',
              totals.customers,
              totals.totalBill,
              totals.fixedSalary,
              totals.totalIncentive,
              totals.advance,
              totals.netPayable,
            ],
          ]}
        />
      )}

      {rows.length > 0 ? (
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th className="n">Customers</th>
                <th className="n">Bill Total</th>
                <th className="n">Fixed Salary</th>
                <th className="n">Incentive (5%)</th>
                <th className="n">Advance / Deduction</th>
                <th className="n">Net Payable</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.employee._id}>
                  <td><b>{r.employee.name}</b></td>
                  <td className="n">{r.customers}</td>
                  <td className="n">{inr(r.totalBill)}</td>
                  <td className="n">{inr(r.employee.fixedSalary)}</td>
                  <td className="n ok">{inr(r.totalIncentive)}</td>
                  <td className="n">
                    <input
                      type="number"
                      min="0"
                      className="input-compact"
                      defaultValue={r.advance || ''}
                      key={`${month}-${r.employee._id}-${r.advance}`}
                      style={{ width: 120, textAlign: 'right' }}
                      onBlur={(e) => handleAdvanceBlur(r.employee._id, e.target.value)}
                    />
                  </td>
                  <td className="n"><b>{inr(r.netPayable)}</b></td>
                </tr>
              ))}
              <tr>
                <td><b>Total</b></td>
                <td className="n">{totals.customers}</td>
                <td className="n">{inr(totals.totalBill)}</td>
                <td className="n">{inr(totals.fixedSalary)}</td>
                <td className="n ok">{inr(totals.totalIncentive)}</td>
                <td className="n">{inr(totals.advance)}</td>
                <td className="n"><b>{inr(totals.netPayable)}</b></td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mu">Add employees to see monthly payroll.</p>
      )}

      <p className="note">Net payable = fixed monthly salary + 5% incentive − advance/deduction.</p>
    </div>
  );
}

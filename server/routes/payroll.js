import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import { getStore, saveStore } from '../config/store.js';
import { getServerToday } from '../utils/helpers.js';

const router = Router();

// Admin: Get monthly payroll + advances
router.get('/', requireAdmin, (req, res) => {
  const month = String(req.query.month || getServerToday().slice(0, 7));
  const from = `${month}-01`;
  const to = `${month}-31`;

  const store = getStore();
  const employees = store.employees
    .filter((e) => e.active !== false)
    .sort((a, b) => a.name.localeCompare(b.name));
  const entries = store.entries.filter((e) => e.date >= from && e.date <= to);
  const advances = store.advances.filter((a) => a.month === month);

  const advMap = {};
  for (const a of advances) {
    advMap[String(a.employee)] = a.amount;
  }

  const byEmp = {};
  for (const e of entries) {
    const id = String(e.employee);
    if (!byEmp[id]) byEmp[id] = { customers: 0, totalBill: 0, totalIncentive: 0 };
    byEmp[id].customers += 1;
    byEmp[id].totalBill += e.billAmount;
    byEmp[id].totalIncentive += e.incentiveAmount;
  }

  const rows = employees.map((emp) => {
    const id = String(emp._id);
    const stats = byEmp[id] || { customers: 0, totalBill: 0, totalIncentive: 0 };
    const advance = advMap[id] || 0;
    const netPayable = emp.fixedSalary + stats.totalIncentive - advance;
    return {
      employee: emp,
      customers: stats.customers,
      totalBill: stats.totalBill,
      totalIncentive: stats.totalIncentive,
      advance,
      netPayable,
    };
  });

  const totals = rows.reduce(
    (acc, r) => ({
      customers: acc.customers + r.customers,
      totalBill: acc.totalBill + r.totalBill,
      fixedSalary: acc.fixedSalary + r.employee.fixedSalary,
      totalIncentive: acc.totalIncentive + r.totalIncentive,
      advance: acc.advance + r.advance,
      netPayable: acc.netPayable + r.netPayable,
    }),
    { customers: 0, totalBill: 0, fixedSalary: 0, totalIncentive: 0, advance: 0, netPayable: 0 }
  );

  res.json({ month, rows, totals });
});

// Admin: Upsert monthly advance/deduction
router.put('/advance', requireAdmin, (req, res) => {
  const { month, employeeId, amount } = req.body || {};
  if (!month || !employeeId) {
    return res.status(400).json({ error: 'Month and employeeId are required.' });
  }
  const cleanAmount = Math.max(0, Number(amount) || 0);
  const store = getStore();
  const existing = store.advances.find(
    (a) => a.month === String(month) && a.employee === String(employeeId)
  );

  if (existing) {
    existing.amount = cleanAmount;
  } else {
    store.advances.push({
      month: String(month),
      employee: String(employeeId),
      amount: cleanAmount,
    });
  }

  saveStore();
  res.json({ month: String(month), employee: String(employeeId), amount: cleanAmount });
});

export default router;

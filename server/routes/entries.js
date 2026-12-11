import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import { genId, getStore, saveStore } from '../config/store.js';
import { computeIncentive, getServerToday } from '../utils/helpers.js';

const router = Router();
const FIXED_INCENTIVE_PCT = 5;

// Public server date so Front View displays locked server date
router.get('/server-date', (_req, res) => {
  res.json({ date: getServerToday() });
});

// Public Front View: Today's entries (non-sensitive fields only)
router.get('/today', (_req, res) => {
  const today = getServerToday();
  const store = getStore();
  const entries = store.entries
    .filter((e) => e.date === today)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    .slice(0, 100)
    .map(({ _id, date, employeeName, service, billAmount, createdAt }) => ({
      _id,
      date,
      employeeName,
      service,
      billAmount,
      createdAt,
    }));

  res.json({ date: today, entries });
});

// Public Front View: Employee submits a service entry (DATE IS LOCKED TO TODAY ON SERVER)
router.post('/front', (req, res) => {
  const { employeeId, service, billAmount } = req.body || {};
  const bill = Number(billAmount);

  if (!employeeId || !String(service || '').trim() || !(bill > 0)) {
    return res.status(400).json({
      error: 'Employee, service, and a valid bill amount are required.',
    });
  }

  const store = getStore();
  const emp = store.employees.find((e) => e._id === employeeId && e.active !== false);
  if (!emp) {
    return res.status(404).json({ error: 'Selected employee not found.' });
  }

  const today = getServerToday();
  const incentiveAmount = computeIncentive(bill, 'pct', FIXED_INCENTIVE_PCT);

  const entry = {
    _id: genId(),
    date: today,
    employee: emp._id,
    employeeName: emp.name,
    service: String(service).trim(),
    billAmount: bill,
    incentiveType: 'pct',
    incentiveValue: FIXED_INCENTIVE_PCT,
    incentiveAmount,
    isMissedEntry: false,
    createdBy: 'front',
    createdAt: new Date().toISOString(),
  };

  store.entries.unshift(entry);
  saveStore();

  res.status(201).json({
    _id: entry._id,
    date: entry.date,
    employeeName: entry.employeeName,
    service: entry.service,
    billAmount: entry.billAmount,
    createdAt: entry.createdAt,
  });
});

// Admin: Get all entries in date range
router.get('/', requireAdmin, (req, res) => {
  const today = getServerToday();
  const from = String(req.query.from || today);
  const to = String(req.query.to || today);
  const store = getStore();

  const entries = store.entries
    .filter((e) => e.date >= from && e.date <= to)
    .sort((a, b) => {
      const d = b.date.localeCompare(a.date);
      return d !== 0 ? d : (b.createdAt || '').localeCompare(a.createdAt || '');
    });

  res.json(entries);
});

// Admin: Manually add entry (including missed entries on past dates, fixed 5% incentive)
router.post('/admin', requireAdmin, (req, res) => {
  const { date, employeeId, service, billAmount } = req.body || {};

  const bill = Number(billAmount);
  const entryDate = String(date || getServerToday());

  if (!employeeId || !String(service || '').trim() || !(bill > 0)) {
    return res.status(400).json({
      error: 'Date, employee, service, and a valid bill amount are required.',
    });
  }

  const store = getStore();
  const emp = store.employees.find((e) => e._id === employeeId);
  if (!emp) {
    return res.status(404).json({ error: 'Employee not found.' });
  }

  const incentiveAmount = computeIncentive(bill, 'pct', FIXED_INCENTIVE_PCT);
  const today = getServerToday();

  const entry = {
    _id: genId(),
    date: entryDate,
    employee: emp._id,
    employeeName: emp.name,
    service: String(service).trim(),
    billAmount: bill,
    incentiveType: 'pct',
    incentiveValue: FIXED_INCENTIVE_PCT,
    incentiveAmount,
    isMissedEntry: entryDate !== today,
    createdBy: 'admin',
    createdAt: new Date().toISOString(),
  };

  store.entries.unshift(entry);
  saveStore();
  res.status(201).json(entry);
});

// Admin: Delete an entry
router.delete('/:id', requireAdmin, (req, res) => {
  const store = getStore();
  const before = store.entries.length;
  store.entries = store.entries.filter((e) => e._id !== req.params.id);
  if (store.entries.length === before) {
    return res.status(404).json({ error: 'Entry not found.' });
  }
  saveStore();
  res.json({ ok: true });
});

export default router;

import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import { genId, getStore, saveStore } from '../config/store.js';

const router = Router();

// Public list for Front View (only non-sensitive fields: _id, name)
router.get('/public', (_req, res) => {
  const store = getStore();
  const employees = store.employees
    .filter((e) => e.active !== false)
    .map(({ _id, name }) => ({ _id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
  res.json(employees);
});

// Admin list (all fields)
router.get('/', requireAdmin, (_req, res) => {
  const store = getStore();
  const employees = store.employees
    .filter((e) => e.active !== false)
    .sort((a, b) => a.name.localeCompare(b.name));
  res.json(employees);
});

const normName = (s) => String(s || '').trim().toLowerCase();
const normPhone = (s) => String(s || '').replace(/[\s\-()]/g, '').trim();

function findDuplicate(store, name, phone, excludeId = null) {
  const targetName = normName(name);
  const targetPhone = normPhone(phone);

  for (const e of store.employees) {
    if (e.active === false) continue;
    if (excludeId && e._id === excludeId) continue;
    if (normName(e.name) === targetName) {
      return 'An employee with this name already exists.';
    }
    if (targetPhone && normPhone(e.phone) === targetPhone) {
      return 'An employee with this phone number already exists.';
    }
  }
  return null;
}

// Admin create employee (fixed 5% incentive on bills)
router.post('/', requireAdmin, (req, res) => {
  const { name, phone = '', joiningDate, fixedSalary = 0 } = req.body || {};

  if (!String(name || '').trim() || !joiningDate) {
    return res.status(400).json({ error: 'Employee name and joining date are required.' });
  }

  const store = getStore();
  const dupError = findDuplicate(store, name, phone);
  if (dupError) {
    return res.status(409).json({ error: dupError });
  }

  const employee = {
    _id: genId(),
    name: String(name).trim(),
    phone: String(phone).trim(),
    joiningDate: String(joiningDate),
    fixedSalary: Number(fixedSalary) || 0,
    incentiveType: 'pct',
    incentiveValue: 5,
    active: true,
    createdAt: new Date().toISOString(),
  };

  store.employees.push(employee);
  saveStore();
  res.status(201).json(employee);
});

// Admin update employee
router.put('/:id', requireAdmin, (req, res) => {
  const { name, phone = '', joiningDate, fixedSalary = 0 } = req.body || {};

  if (!String(name || '').trim() || !joiningDate) {
    return res.status(400).json({ error: 'Employee name and joining date are required.' });
  }

  const store = getStore();
  const idx = store.employees.findIndex((e) => e._id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Employee not found.' });
  }

  const dupError = findDuplicate(store, name, phone, req.params.id);
  if (dupError) {
    return res.status(409).json({ error: dupError });
  }

  const updated = {
    ...store.employees[idx],
    name: String(name).trim(),
    phone: String(phone).trim(),
    joiningDate: String(joiningDate),
    fixedSalary: Number(fixedSalary) || 0,
    incentiveType: 'pct',
    incentiveValue: 5,
  };

  store.employees[idx] = updated;
  saveStore();
  res.json(updated);
});

// Admin soft-delete employee (keeps historical entries & payroll records intact)
router.delete('/:id', requireAdmin, (req, res) => {
  const store = getStore();
  const emp = store.employees.find((e) => e._id === req.params.id);
  if (!emp) {
    return res.status(404).json({ error: 'Employee not found.' });
  }
  emp.active = false;
  saveStore();
  res.json({ ok: true });
});

export default router;

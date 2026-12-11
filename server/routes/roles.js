import { Router } from 'express';
import { requireAdmin } from '../middleware/auth.js';
import { genId, getStore, saveStore } from '../config/store.js';

const router = Router();

router.get('/', (_req, res) => {
  const store = getStore();
  const roles = [...store.roles].sort((a, b) => a.name.localeCompare(b.name));
  res.json(roles);
});

router.post('/', requireAdmin, (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) {
    return res.status(400).json({ error: 'Role name is required.' });
  }

  const store = getStore();
  const existing = store.roles.find(
    (r) => r.name.toLowerCase() === name.toLowerCase()
  );
  if (existing) {
    return res.status(409).json({ error: 'Role already exists.' });
  }

  const role = { _id: genId(), name };
  store.roles.push(role);
  saveStore();
  res.status(201).json(role);
});

router.delete('/:id', requireAdmin, (req, res) => {
  const store = getStore();
  store.roles = store.roles.filter((r) => r._id !== req.params.id);
  saveStore();
  res.json({ ok: true });
});

export default router;

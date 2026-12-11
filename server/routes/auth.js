import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    const expectedUser = process.env.ADMIN_USERNAME || 'admin';
    const expectedHash = process.env.ADMIN_PASSWORD_HASH;
    const expectedPlain = process.env.ADMIN_PASSWORD || 'admin123';

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    if (String(username).trim() !== expectedUser) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const passwordOk = expectedHash
      ? await bcrypt.compare(String(password), expectedHash)
      : String(password) === expectedPlain;

    if (!passwordOk) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const secret = process.env.JWT_SECRET || 'dev-salon-secret-change-in-production';
    const token = jwt.sign(
      { username: expectedUser, role: 'admin' },
      secret,
      { expiresIn: '12h' }
    );

    res.json({ token, username: expectedUser });
  } catch (err) {
    res.status(500).json({ error: 'Login failed.' });
  }
});

router.get('/me', requireAdmin, (req, res) => {
  res.json({ username: req.admin.username, role: req.admin.role });
});

export default router;

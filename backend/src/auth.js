import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const hashPassword = (password, salt = randomBytes(16).toString('hex')) =>
  `scrypt:${salt}:${scryptSync(password, salt, 64).toString('hex')}`;

function matches(password, stored = '') {
  const [, salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const a = Buffer.from(hashPassword(password, salt)), b = Buffer.from(stored);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function createAuth(env) {
  const router = Router();
  const cookie = { httpOnly: true, sameSite: 'strict', secure: env.NODE_ENV === 'production', path: '/api/admin' };
  router.post('/login', rateLimit({ windowMs: 15 * 60_000, limit: 10, message: { message: 'Too many attempts. Try again in 15 minutes.' } }), (req, res) => {
    const { email, password } = req.body || {};
    const ok = typeof password === 'string' && password.length <= 200 && matches(password, env.ADMIN_PASSWORD_HASH) && email === env.ADMIN_EMAIL;
    if (!ok || !env.JWT_SECRET) return res.status(401).json({ message: 'Wrong email or password.' });
    res.cookie('session', jwt.sign({ role: 'admin' }, env.JWT_SECRET, { expiresIn: '2h' }), { ...cookie, maxAge: 2 * 3600_000 }).json({ ok: true });
  });
  router.post('/logout', (req, res) => res.clearCookie('session', cookie).json({ ok: true }));
  const requireAdmin = (req, res, next) => {
    const token = /(?:^|;\s*)session=([^;]+)/.exec(req.headers.cookie || '')?.[1];
    try {
      if (jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }).role !== 'admin') throw new Error();
      res.set('Cache-Control', 'no-store');
      next();
    } catch { res.status(401).json({ message: 'Please sign in.' }); }
  };
  return { router, requireAdmin };
}

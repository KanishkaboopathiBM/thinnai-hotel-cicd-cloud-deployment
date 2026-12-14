import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createHash, randomBytes } from 'node:crypto';
import { createAuth } from './auth.js';
import { DuplicateError } from './db.js';
import { validate } from './validate.js';

export function createApp(store, { mailer = null, env = process.env } = {}) {
  const app = express();
  app.set('trust proxy', 1); // one proxy (load balancer) in front
  app.use(helmet(), express.json({ limit: '10kb' }));

  app.get('/api/health', async (req, res) => {
    try { await store.ping(); res.json({ status: 'ok', version: process.env.APP_VERSION || 'dev' }); }
    catch { res.status(503).json({ status: 'unavailable' }); }
  });

  app.post('/api/enquiries', rateLimit({ windowMs: 15 * 60_000, limit: 20, message: { message: 'Too many enquiries. Try again in 15 minutes.' } }), async (req, res, next) => {
    const { value, errors, ok } = validate(req.body);
    if (!ok) return res.status(400).json({ message: 'Check the highlighted fields.', errors });
    try {
      const reference = 'TH-' + randomBytes(4).toString('hex').toUpperCase();
      const dedupeKey = createHash('sha256').update([value.email.toLowerCase(), value.room, value.checkIn, value.checkOut].join('|')).digest('hex');
      const now = new Date();
      const enquiry = { reference, ...value, status: 'New', emailStatus: mailer ? 'sending' : 'disabled', createdAt: now, updatedAt: now };
      await store.save({ ...enquiry, dedupeKey });
      // Sent in the background so a mail outage never loses or delays a booking
      mailer?.(enquiry)
        .then(() => store.setEmailStatus(reference, 'sent'))
        .catch((err) => { console.error('Email failed', reference, err.message); return store.setEmailStatus(reference, 'failed'); })
        .catch((err) => console.error(err.message));
      res.status(201).json({ reference });
    } catch (err) {
      if (err instanceof DuplicateError) return res.status(409).json({ message: 'We already have an enquiry for this email, room and dates.' });
      next(err);
    }
  });

  const { router, requireAdmin } = createAuth(env);
  app.use('/api/admin', router);
  app.get('/api/admin/enquiries', requireAdmin, async (req, res, next) => {
    try { res.json(await store.list()); } catch (err) { next(err); }
  });
  app.patch('/api/admin/enquiries/:reference', requireAdmin, async (req, res, next) => {
    const { status } = req.body || {};
    if (!['New', 'Pending', 'Confirmed', 'Rejected'].includes(status)) return res.status(400).json({ message: 'Unknown status.' });
    try {
      if (!(await store.setStatus(req.params.reference, status))) return res.status(404).json({ message: 'Enquiry not found.' });
      res.json({ ok: true });
    } catch (err) {
      if (err instanceof DuplicateError) return res.status(409).json({ message: 'Another active enquiry has the same email, room and dates.' });
      next(err);
    }
  });

  app.use((req, res) => res.status(404).json({ message: 'Not found' }));
  app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status >= 500) console.error(err.message);
    res.status(status).json({ message: status >= 500 ? 'We could not save your enquiry. Please try again.' : 'Invalid request.' });
  });
  return app;
}

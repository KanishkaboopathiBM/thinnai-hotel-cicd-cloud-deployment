import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/auth.js';
import { createStore } from '../src/db.js';
import { createMailer } from '../src/mailer.js';

test('enquiry, email, duplicate, auth and status flow', async (t) => {
  const { TEST_DATABASE_URL, TEST_MONGO_URL } = process.env;
  const store = await createStore({ DB_DRIVER: TEST_DATABASE_URL ? 'postgres' : TEST_MONGO_URL ? 'mongo' : 'memory', DATABASE_URL: TEST_DATABASE_URL, MONGO_URL: TEST_MONGO_URL });
  const mails = [];
  const mailer = createMailer({ OWNER_EMAIL: 'owner@example.com' }, { sendMail: async (m) => mails.push(m) });
  const env = { ADMIN_EMAIL: 'admin@example.com', ADMIN_PASSWORD_HASH: hashPassword('test-only-password'), JWT_SECRET: 'x'.repeat(32) };
  const server = createApp(store, { mailer, env }).listen(0);
  t.after(async () => { server.close(); await store.close(); });
  const call = (path, method = 'GET', body, cookie = '') => fetch(`http://127.0.0.1:${server.address().port}/api${path}`,
    { method, headers: { 'Content-Type': 'application/json', cookie }, body: body && JSON.stringify(body) });

  const good = { name: 'Asha Raman', email: `asha${Date.now()}@example.com`, phone: '9876543210', room: 'courtyard', checkIn: '2099-01-10', checkOut: '2099-01-12', guests: 2 };
  assert.equal((await call('/health')).status, 200);
  assert.equal((await call('/enquiries', 'POST', { ...good, guests: 3 })).status, 400);
  const created = await call('/enquiries', 'POST', good);
  assert.equal(created.status, 201);
  const { reference } = await created.json();
  assert.equal((await call('/enquiries', 'POST', good)).status, 409);
  assert.ok(mails[0].text.includes(reference));

  assert.equal((await call('/admin/enquiries')).status, 401);
  assert.equal((await call(`/admin/enquiries/${reference}`, 'PATCH', { status: 'Confirmed' })).status, 401);
  assert.equal((await call('/admin/login', 'POST', { email: env.ADMIN_EMAIL, password: 'wrong' })).status, 401);
  const login = await call('/admin/login', 'POST', { email: env.ADMIN_EMAIL, password: 'test-only-password' });
  const cookie = login.headers.get('set-cookie').split(';')[0];
  assert.equal((await call(`/admin/enquiries/${reference}`, 'PATCH', { status: 'Rejected' }, cookie)).status, 200);
  const rows = await (await call('/admin/enquiries', 'GET', null, cookie)).json();
  const row = rows.find((r) => r.reference === reference);
  assert.deepEqual([row.status, row.checkIn, row.emailStatus], ['Rejected', '2099-01-10', 'sent']);
  assert.equal((await call('/enquiries', 'POST', good)).status, 201); // allowed again after rejection
});

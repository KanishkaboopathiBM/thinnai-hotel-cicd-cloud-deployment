import 'dotenv/config';
import { createApp } from './app.js';
import { createStore } from './db.js';
import { createMailer } from './mailer.js';

const missing = ['ADMIN_EMAIL', 'ADMIN_PASSWORD_HASH', 'JWT_SECRET'].filter((k) => !process.env[k]);
if (missing.length || process.env.JWT_SECRET.length < 32) throw new Error(`Check backend/.env: ${missing.join(', ') || 'JWT_SECRET needs 32+ characters'}`);

const store = await createStore();
const port = process.env.PORT || 5000;
const server = createApp(store, { mailer: createMailer() }).listen(port, () => console.log(`API on :${port} (db: ${process.env.DB_DRIVER})`));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(async () => { await store.close(); process.exit(0); }));

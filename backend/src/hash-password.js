import { createInterface } from 'node:readline/promises';
import { hashPassword } from './auth.js';

const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = await rl.question('New admin password (12+ characters): ');
rl.close();
if (password.length < 12) { console.error('Too short.'); process.exit(1); }
console.log(`ADMIN_PASSWORD_HASH=${hashPassword(password)}`);

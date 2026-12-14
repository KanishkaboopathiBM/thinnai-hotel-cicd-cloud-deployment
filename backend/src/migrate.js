import 'dotenv/config';
import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';

const dir = new URL('../migrations/', import.meta.url);
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY)');
for (const name of (await readdir(dir)).sort()) {
  const done = await client.query('SELECT 1 FROM schema_migrations WHERE name=$1', [name]);
  if (done.rowCount) continue;
  await client.query('BEGIN');
  await client.query(await readFile(new URL(name, dir), 'utf8'));
  await client.query('INSERT INTO schema_migrations VALUES ($1)', [name]);
  await client.query('COMMIT');
  console.log('Applied', name);
}
await client.end();

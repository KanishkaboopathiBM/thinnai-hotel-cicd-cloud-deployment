import { MongoClient } from 'mongodb';
import pg from 'pg';

export class DuplicateError extends Error {}
const rethrow = (err) => { throw [11000, '23505'].includes(err.code) ? new DuplicateError() : err; };
const SELECT = `reference,name,email,phone,room,to_char(check_in,'YYYY-MM-DD') AS "checkIn",to_char(check_out,'YYYY-MM-DD') AS "checkOut",
  guests,message,status,email_status AS "emailStatus",created_at AS "createdAt",updated_at AS "updatedAt"`;

// Every driver: save, list, setStatus, setEmailStatus, ping, close
export async function createStore(env = process.env) {
  if (env.DB_DRIVER === 'mongo') {
    const client = await new MongoClient(env.MONGO_URL).connect();
    const db = client.db();
    const col = db.collection('enquiries');
    await col.createIndex({ reference: 1 }, { unique: true });
    await col.createIndex({ activeKey: 1 }, { unique: true, partialFilterExpression: { activeKey: { $exists: true } } });
    const hide = { projection: { _id: 0, dedupeKey: 0, activeKey: 0 } };
    const clean = (e) => ({ status: 'New', ...e });
    return {
      save: (e) => col.insertOne({ ...e, activeKey: e.dedupeKey }).catch(rethrow),
      list: async () => (await col.find({}, hide).sort({ createdAt: -1 }).toArray()).map(clean),
      async setStatus(reference, status) {
        const found = await col.findOne({ reference });
        if (!found) return false;
        const set = { status, updatedAt: new Date() };
        const change = status === 'Rejected' ? { $set: set, $unset: { activeKey: '' } }
          : { $set: { ...set, ...(found.dedupeKey && { activeKey: found.dedupeKey }) } };
        await col.updateOne({ reference }, change).catch(rethrow);
        return true;
      },
      setEmailStatus: (reference, emailStatus) => col.updateOne({ reference }, { $set: { emailStatus } }),
      ping: () => db.command({ ping: 1 }),
      close: () => client.close(),
    };
  }
  if (env.DB_DRIVER === 'postgres') {
    // TLS settings come from DATABASE_URL (sslmode=verify-full for RDS)
    const pool = new pg.Pool({ connectionString: env.DATABASE_URL });
    pool.on('error', (err) => console.error('Postgres pool error', err.message));
    return {
      save: (e) => pool.query(
        `INSERT INTO enquiries (reference,name,email,phone,room,check_in,check_out,guests,message,status,email_status,dedupe_key,created_at,updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
        [e.reference, e.name, e.email, e.phone, e.room, e.checkIn, e.checkOut, e.guests, e.message, e.status, e.emailStatus, e.dedupeKey, e.createdAt, e.updatedAt]).catch(rethrow),
      list: async () => (await pool.query(`SELECT ${SELECT} FROM enquiries ORDER BY created_at DESC`)).rows,
      setStatus: async (ref, status) => (await pool.query('UPDATE enquiries SET status=$2, updated_at=now() WHERE reference=$1', [ref, status]).catch(rethrow)).rowCount > 0,
      setEmailStatus: (ref, s) => pool.query('UPDATE enquiries SET email_status=$2 WHERE reference=$1', [ref, s]),
      ping: () => pool.query('SELECT 1'),
      close: () => pool.end(),
    };
  }
  if (env.DB_DRIVER !== 'memory' || env.NODE_ENV === 'production') throw new Error('Set DB_DRIVER to mongo or postgres (see .env.example)');
  const rows = []; // automated tests only
  const clash = (key, ref) => rows.some((r) => r.dedupeKey === key && r.status !== 'Rejected' && r.reference !== ref);
  return {
    async save(e) { if (clash(e.dedupeKey)) throw new DuplicateError(); rows.unshift({ ...e }); },
    list: async () => rows.map(({ dedupeKey, ...r }) => ({ ...r })),
    async setStatus(ref, status) {
      const row = rows.find((r) => r.reference === ref);
      if (!row) return false;
      if (status !== 'Rejected' && clash(row.dedupeKey, ref)) throw new DuplicateError();
      return Boolean(Object.assign(row, { status, updatedAt: new Date() }));
    },
    setEmailStatus: async (ref, emailStatus) => Object.assign(rows.find((r) => r.reference === ref), { emailStatus }),
    ping: async () => true, close: async () => {},
  };
}

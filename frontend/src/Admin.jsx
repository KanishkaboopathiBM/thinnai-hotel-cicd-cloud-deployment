import { useCallback, useEffect, useState } from 'react';
import { ROOMS } from './data';

const STATUSES = ['New', 'Pending', 'Confirmed', 'Rejected'];
const COLUMNS = { reference: 'Reference', name: 'Name', email: 'Email', phone: 'Phone', room: 'Room', checkIn: 'Check-in', checkOut: 'Check-out', guests: 'Guests', message: 'Requests', status: 'Status', createdAt: 'Received' };
const show = (r, k) => k === 'room' ? ROOMS.find((x) => x.id === r.room)?.name || r.room
  : k === 'createdAt' && r[k] ? new Date(r[k]).toLocaleString('en-IN') : r[k] || '-';
const api = (path, method, body) => fetch(`/api/admin${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });

export default function Admin() {
  const [rows, setRows] = useState(null);
  const [signedOut, setSignedOut] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState({ key: 'createdAt', dir: -1 });
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await api('/enquiries');
      if (res.status === 401) { setRows(null); setSelected(null); return setSignedOut(true); }
      if (!res.ok) throw new Error();
      setRows(await res.json()); setSignedOut(false); setError('');
    } catch { setError('Could not load enquiries. Check that the API is running.'); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (signedOut) return;
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load, signedOut]);

  async function login(e) {
    e.preventDefault();
    try {
      const res = await api('/login', 'POST', Object.fromEntries(new FormData(e.target)));
      if (!res.ok) return setError((await res.json()).message);
      setError(''); load();
    } catch { setError('Sign-in is unavailable. Check that the API is running.'); }
  }
  async function update(reference, status) {
    try {
      const res = await api(`/enquiries/${reference}`, 'PATCH', { status });
      const message = res.ok ? '' : (await res.json()).message;
      await load(); setError(message);
    } catch { setError('Could not update the status.'); }
  }

  if (signedOut) return (
    <section className="login">
      <h2>Admin sign in</h2>
      <form onSubmit={login}>
        <label className="wide">Email<input name="email" type="email" required /></label>
        <label className="wide">Password<input name="password" type="password" required /></label>
        <button>Sign in</button>
        {error && <p className="bad" role="alert">{error}</p>}
      </form>
    </section>
  );
  if (!rows) return <section><p>{error || 'Loading…'}</p></section>;

  const visible = rows
    .filter((r) => (!filter || r.status === filter) && Object.keys(COLUMNS).some((k) => String(show(r, k)).toLowerCase().includes(query.toLowerCase())))
    .sort((a, b) => sort.dir * String(a[sort.key] ?? '').localeCompare(String(b[sort.key] ?? ''), 'en', { numeric: true }));
  const count = (s) => rows.filter((r) => r.status === s).length;
  const current = rows.find((r) => r.reference === selected);
  const statusSelect = (r) => (
    <select aria-label={`Status of ${r.reference}`} value={r.status} onChange={(e) => update(r.reference, e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
  );

  return (
    <div className="admin">
      <header><span className="brand">Thinnai admin</span><button onClick={async () => { await api('/logout', 'POST').catch(() => {}); load(); }}>Sign out</button></header>
      <div className="stats">{[['Total', rows.length], ['New', count('New')], ['Pending', count('Pending')]].map(([label, n]) => <p key={label}><b>{n}</b>{label} enquiries</p>)}</div>
      <div className="tools">
        <input aria-label="Search" placeholder="Search name, email, phone, reference" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      {error && <p className="bad" role="alert">{error}</p>}
      {current && (
        <div className="detail">
          <h3>Enquiry {current.reference}</h3>
          <dl>{Object.entries(COLUMNS).map(([k, label]) => <div key={k}><dt>{label}</dt><dd>{k === 'status' ? statusSelect(current) : show(current, k)}</dd></div>)}
            <div><dt>Email alert</dt><dd>{current.emailStatus || '-'}</dd></div></dl>
          <button onClick={() => setSelected(null)}>Close details</button>
        </div>
      )}
      <div className="scroll"><table>
        <thead><tr>{Object.entries(COLUMNS).map(([k, label]) => (
          <th key={k} aria-sort={sort.key === k ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}>
            <button onClick={() => setSort({ key: k, dir: sort.key === k ? -sort.dir : 1 })}>{label}{sort.key === k && (sort.dir > 0 ? ' ▲' : ' ▼')}</button>
          </th>))}<th>Details</th></tr></thead>
        <tbody>{visible.map((r) => (
          <tr key={r.reference}>{Object.keys(COLUMNS).map((k) => <td key={k}>{k === 'status' ? statusSelect(r) : show(r, k)}</td>)}
            <td><button onClick={() => { setSelected(r.reference); window.scrollTo(0, 0); }}>View</button></td></tr>
        ))}</tbody>
      </table></div>
      {!visible.length && <p>No enquiries match.</p>}
    </div>
  );
}

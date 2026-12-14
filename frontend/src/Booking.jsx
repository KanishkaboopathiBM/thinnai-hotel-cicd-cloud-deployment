import { useState } from 'react';
import { ROOMS } from './data';

const day = (offset = 0, from = Date.now()) => new Date(new Date(from).getTime() + offset * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const EMPTY = { name: '', email: '', phone: '', checkIn: '', checkOut: '', guests: 2, message: '' };

export default function Booking({ room, setRoom }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const max = ROOMS.find((r) => r.id === room).guests;

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setStatus(null); setErrors({});
    try {
      const res = await fetch('/api/enquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, room }) });
      const data = await res.json();
      if (!res.ok) { setErrors(data.errors || {}); throw new Error(data.message); }
      setForm(EMPTY);
      setStatus({ ok: true, text: `Enquiry received. Your reference is ${data.reference}.` });
    } catch (err) {
      const offline = err instanceof SyntaxError || err instanceof TypeError;
      setStatus({ ok: false, text: offline ? 'The booking service is unavailable. Please try again shortly.' : err.message });
    } finally { setBusy(false); }
  }

  const field = (key, label, props = {}) => (
    <label>{label}
      <input required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} aria-invalid={!!errors[key]} {...props} />
      {errors[key] && <small>{errors[key]}</small>}
    </label>
  );

  return (
    <form onSubmit={submit}>
      {field('name', 'Full name', { minLength: 2, maxLength: 80 })}
      {field('email', 'Email', { type: 'email' })}
      {field('phone', 'Phone', { type: 'tel' })}
      <label>Room
        <select value={room} onChange={(e) => setRoom(e.target.value)}>{ROOMS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
      </label>
      {field('checkIn', 'Check-in', { type: 'date', min: day() })}
      {field('checkOut', 'Check-out', { type: 'date', min: day(1, form.checkIn || Date.now()) })}
      {field('guests', `Guests (up to ${max})`, { type: 'number', min: 1, max })}
      {field('message', 'Requests (optional)', { required: false, maxLength: 1000 })}
      <button disabled={busy}>{busy ? 'Sending…' : 'Send enquiry'}</button>
      {status && <p role="status" className={status.ok ? 'ok' : 'bad'}>{status.text}</p>}
    </form>
  );
}

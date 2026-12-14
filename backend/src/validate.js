export const ROOMS = { courtyard: 2, verandah: 3, zamindar: 4 }; // id -> max guests

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
export const todayIST = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export function validate(body = {}) {
  const text = (k) => (typeof body[k] === 'string' ? body[k].trim() : '');
  const v = Object.fromEntries(['name', 'email', 'phone', 'room', 'checkIn', 'checkOut', 'message'].map((k) => [k, text(k)]));
  v.guests = Number(body.guests);
  const errors = {};
  if (v.name.length < 2 || v.name.length > 80) errors.name = 'Enter your full name.';
  if (v.email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) errors.email = 'Enter a valid email address.';
  if (!/^\+?[\d\s-]{10,16}$/.test(v.phone)) errors.phone = 'Enter a phone number of 10 digits or more.';
  const max = Object.hasOwn(ROOMS, v.room) ? ROOMS[v.room] : 0;
  if (!max) errors.room = 'Choose a room.';
  if (!isDate(v.checkIn) || v.checkIn < todayIST()) errors.checkIn = 'Choose today or a later date.';
  if (!isDate(v.checkOut) || v.checkOut <= v.checkIn) errors.checkOut = 'Check-out must be after check-in.';
  if (!Number.isInteger(v.guests) || v.guests < 1 || v.guests > (max || 4)) errors.guests = `This room takes 1 to ${max || 4} guests.`;
  if (v.message.length > 1000) errors.message = 'Keep the message under 1000 characters.';
  return { value: v, errors, ok: Object.keys(errors).length === 0 };
}

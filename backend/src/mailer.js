import nodemailer from 'nodemailer';

export function createMailer(env = process.env, transport) {
  if (!transport && !(env.SMTP_HOST && env.OWNER_EMAIL)) return null;
  const smtp = transport || nodemailer.createTransport({
    host: env.SMTP_HOST, port: Number(env.SMTP_PORT || 587), secure: env.SMTP_PORT === '465',
    requireTLS: env.SMTP_PORT !== '465', auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
  return (e) => smtp.sendMail({
    from: env.SMTP_USER || env.OWNER_EMAIL, to: env.OWNER_EMAIL, replyTo: { name: e.name, address: e.email },
    subject: `New booking enquiry ${e.reference}`,
    text: ['reference', 'name', 'email', 'phone', 'room', 'checkIn', 'checkOut', 'guests', 'message']
      .map((k) => `${k}: ${e[k] || '-'}`).join('\n'),
  });
}

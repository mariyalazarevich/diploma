const nodemailer = require('nodemailer');

function createTransport() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) {
    const error = new Error('Почта не настроена: задайте SMTP_HOST, SMTP_USER и SMTP_PASS');
    error.status = 500;
    throw error;
  }

  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user, pass },
  });
}

async function sendMail({ to, subject, text }) {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  await createTransport().sendMail({ from, to, subject, text });
}

module.exports = { sendMail };

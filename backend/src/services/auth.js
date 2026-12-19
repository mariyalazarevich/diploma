const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendMail } = require('./mail');

const ACCESS_TTL = '15m';
const REFRESH_TTL = '7d';
const RESET_TTL = '15m';
const RESET_TTL_MS = 15 * 60 * 1000;
const BCRYPT_ROUNDS = 10;

class AuthError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
  }
}

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Не задана переменная окружения ${name}`);
  }
  return value;
}

function hashToken(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function hashCode(code) {
  return crypto.createHmac('sha256', requireEnv('JWT_ACCESS_SECRET')).update(code).digest('hex');
}

function sameHash(stored, actual) {
  const left = Buffer.from(String(stored));
  const right = Buffer.from(String(actual));
  if (left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

function assertLogin(login) {
  if (typeof login !== 'string' || !/^[\p{L}\p{N}_.-]{3,32}$/u.test(login.trim())) {
    throw new AuthError('Логин: от 3 до 32 символов, буквы, цифры, точка, дефис или подчёркивание');
  }
}

function assertEmail(email) {
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    throw new AuthError('Укажите корректную почту');
  }
}

function assertPassword(password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
    throw new AuthError('Пароль: от 8 до 72 символов');
  }
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

async function issueTokens(user) {
  const accessToken = jwt.sign(
    { sub: user.id, login: user.login },
    requireEnv('JWT_ACCESS_SECRET'),
    { expiresIn: ACCESS_TTL },
  );
  const refreshToken = jwt.sign(
    { sub: user.id, jti: crypto.randomUUID() },
    requireEnv('JWT_REFRESH_SECRET'),
    { expiresIn: REFRESH_TTL },
  );
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();
  return { accessToken, refreshToken };
}

const ROLES = new Set(['client', 'photographer', 'videographer']);

async function createUser({ login, password, email, role }) {
  assertLogin(login);
  assertEmail(email);
  assertPassword(password);
  const nextRole = role === undefined || role === '' ? 'client' : role;
  if (!ROLES.has(nextRole)) {
    throw new AuthError('Роль: client, photographer или videographer');
  }

  try {
    const user = await User.create({
      login: login.trim(),
      email: normalizeEmail(email),
      password: await bcrypt.hash(password, BCRYPT_ROUNDS),
      role: nextRole,
    });
    return user.toPublic();
  } catch (error) {
    if (error.code === 11000) {
      throw new AuthError('Пользователь с таким логином или почтой уже есть', 409);
    }
    throw error;
  }
}

async function authorize({ login, password }) {
  if (typeof login !== 'string' || typeof password !== 'string') {
    throw new AuthError('Укажите логин и пароль');
  }

  const user = await User.findOne({ login: login.trim() }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AuthError('Неверный логин или пароль', 401);
  }

  const tokens = await issueTokens(user);
  return { user: user.toPublic(), ...tokens };
}

async function refreshTokens(refreshToken) {
  if (typeof refreshToken !== 'string' || !refreshToken) {
    throw new AuthError('Нет refresh-токена', 401);
  }

  let payload;
  try {
    payload = jwt.verify(refreshToken, requireEnv('JWT_REFRESH_SECRET'));
  } catch {
    throw new AuthError('Refresh-токен недействителен', 401);
  }

  const user = await User.findById(payload.sub).select('+refreshTokenHash');
  const tokenHash = hashToken(refreshToken);
  if (!user || !user.refreshTokenHash || !sameHash(user.refreshTokenHash, tokenHash)) {
    if (user?.refreshTokenHash) {
      user.refreshTokenHash = null;
      await user.save();
    }
    throw new AuthError('Refresh-токен недействителен', 401);
  }

  const tokens = await issueTokens(user);
  return { user: user.toPublic(), ...tokens };
}

async function sendPasswordResetCode(email) {
  assertEmail(email);
  const user = await User.findOne({ email: normalizeEmail(email) }).select('+resetCodeHash +resetCodeExpiresAt');
  if (!user) {
    throw new AuthError('Пользователь с такой почтой не найден', 404);
  }

  const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
  user.resetCodeHash = hashCode(code);
  user.resetCodeExpiresAt = new Date(Date.now() + RESET_TTL_MS);
  await user.save();

  await sendMail({
    to: user.email,
    subject: 'Код для восстановления пароля',
    text: `Код для восстановления пароля: ${code}. Он действует 15 минут.`,
  });

  return { message: 'Код отправлен на почту' };
}

async function verifyPasswordResetCode({ email, code }) {
  assertEmail(email);
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) {
    throw new AuthError('Код должен состоять из 6 цифр');
  }

  const user = await User.findOne({ email: normalizeEmail(email) }).select('+resetCodeHash +resetCodeExpiresAt');
  const expired = !user?.resetCodeExpiresAt || user.resetCodeExpiresAt.getTime() < Date.now();
  if (!user || !user.resetCodeHash || expired || !sameHash(user.resetCodeHash, hashCode(code))) {
    throw new AuthError('Код недействителен или истёк');
  }

  const resetToken = jwt.sign(
    { sub: user.id, purpose: 'password-reset' },
    requireEnv('JWT_ACCESS_SECRET'),
    { expiresIn: RESET_TTL },
  );
  user.resetCodeHash = hashToken(resetToken);
  user.resetCodeExpiresAt = new Date(Date.now() + RESET_TTL_MS);
  await user.save();

  return { resetToken };
}

async function resetPassword({ resetToken, password }) {
  assertPassword(password);
  if (typeof resetToken !== 'string' || !resetToken) {
    throw new AuthError('Код не подтверждён');
  }

  let payload;
  try {
    payload = jwt.verify(resetToken, requireEnv('JWT_ACCESS_SECRET'));
  } catch {
    throw new AuthError('Код недействителен или истёк');
  }
  if (payload.purpose !== 'password-reset') {
    throw new AuthError('Код недействителен или истёк');
  }

  const user = await User.findById(payload.sub).select('+password +resetCodeHash +resetCodeExpiresAt +refreshTokenHash');
  const expired = !user?.resetCodeExpiresAt || user.resetCodeExpiresAt.getTime() < Date.now();
  if (!user || !user.resetCodeHash || expired || !sameHash(user.resetCodeHash, hashToken(resetToken))) {
    throw new AuthError('Код недействителен или истёк');
  }

  user.password = await bcrypt.hash(password, BCRYPT_ROUNDS);
  user.resetCodeHash = null;
  user.resetCodeExpiresAt = null;
  user.refreshTokenHash = null;
  await user.save();

  return { message: 'Пароль обновлён' };
}

function readAccessToken(header) {
  if (!header || !header.startsWith('Bearer ')) {
    throw new AuthError('Нет access-токена', 401);
  }

  try {
    return jwt.verify(header.slice('Bearer '.length), requireEnv('JWT_ACCESS_SECRET'));
  } catch {
    throw new AuthError('Access-токен недействителен', 401);
  }
}

module.exports = {
  AuthError,
  assertLogin,
  assertEmail,
  assertPassword,
  normalizeEmail,
  createUser,
  authorize,
  refreshTokens,
  sendPasswordResetCode,
  verifyPasswordResetCode,
  resetPassword,
  readAccessToken,
};

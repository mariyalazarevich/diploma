const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');
const { AuthError, assertLogin, assertEmail, assertPassword, normalizeEmail } = require('./auth');

const BCRYPT_ROUNDS = 10;
const ROLES = new Set(['client', 'photographer', 'videographer']);
const THEMES = new Set(['light', 'dark', 'system']);
const FONT_SIZES = new Set(['sm', 'md', 'lg']);
const PROFILE_TEXT = [
  'displayName',
  'avatarUrl',
  'bio',
  'phone',
  'city',
  'country',
  'readiness',
  'resultFormat',
  'bookingTerms',
];

function assertId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AuthError('Пользователь не найден', 404);
  }
}

function assertOwner(actorId, id) {
  if (actorId !== id) {
    throw new AuthError('Недостаточно прав', 403);
  }
}

async function findUser(id) {
  assertId(id);
  const user = await User.findById(id);
  if (!user) throw new AuthError('Пользователь не найден', 404);
  return user;
}

async function listUsers() {
  const users = await User.find().sort({ _id: -1 });
  return users.map((user) => user.toPublic());
}

async function getUser(id) {
  const user = await findUser(id);
  return user.toPublic();
}

const CATALOG_ROLES = new Set(['photographer', 'videographer']);

function toCatalog(user) {
  return {
    id: user.id,
    login: user.login,
    role: user.role,
    profile: {
      displayName: user.profile.displayName,
      avatarUrl: user.profile.avatarUrl,
      bio: user.profile.bio,
      city: user.profile.city,
      country: user.profile.country,
      languages: user.profile.languages,
      categories: user.profile.categories,
      readiness: user.profile.readiness || '',
      resultFormat: user.profile.resultFormat || '',
      bookingTerms: user.profile.bookingTerms || '',
      ratingAvg: user.profile.ratingAvg,
      reviewCount: user.profile.reviewCount,
    },
  };
}

async function listCatalogUsers(query = {}) {
  const filter = { role: { $in: [...CATALOG_ROLES] } };
  if (query.role !== undefined && query.role !== '') {
    if (!CATALOG_ROLES.has(query.role)) {
      throw new AuthError('Публичный список: photographer или videographer');
    }
    filter.role = query.role;
  }
  const users = await User.find(filter).sort({ 'profile.ratingAvg': -1, login: 1 });
  return users.map(toCatalog);
}

async function getCatalogUser(id) {
  const user = await findUser(id);
  if (!CATALOG_ROLES.has(user.role)) throw new AuthError('Пользователь не найден', 404);
  return toCatalog(user);
}

function assignProfile(user, profile) {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    throw new AuthError('Некорректный профиль');
  }
  let changed = false;
  for (const field of PROFILE_TEXT) {
    if (profile[field] === undefined) continue;
    if (typeof profile[field] !== 'string') throw new AuthError('Некорректное поле профиля');
    user.profile[field] = profile[field].trim();
    changed = true;
  }
  for (const field of ['languages', 'categories']) {
    if (profile[field] === undefined) continue;
    if (!Array.isArray(profile[field]) || profile[field].some((item) => typeof item !== 'string')) {
      throw new AuthError('Списки профиля передайте массивом строк');
    }
    user.profile[field] = profile[field].map((item) => item.trim()).filter(Boolean);
    changed = true;
  }
  return changed;
}

function assignSettings(user, settings) {
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
    throw new AuthError('Некорректные настройки');
  }
  let changed = false;
  if (settings.theme !== undefined) {
    if (!THEMES.has(settings.theme)) throw new AuthError('Тема: light, dark или system');
    user.settings.theme = settings.theme;
    changed = true;
  }
  if (settings.fontSize !== undefined) {
    if (!FONT_SIZES.has(settings.fontSize)) throw new AuthError('Размер шрифта: sm, md или lg');
    user.settings.fontSize = settings.fontSize;
    changed = true;
  }
  return changed;
}

async function updateUser(actorId, id, { login, email, password, role, profile, settings } = {}) {
  assertOwner(actorId, id);
  const user = await findUser(id);
  let changed = false;

  if (login !== undefined) {
    assertLogin(login);
    user.login = login.trim();
    changed = true;
  }
  if (email !== undefined) {
    assertEmail(email);
    user.email = normalizeEmail(email);
    changed = true;
  }
  if (password !== undefined) {
    assertPassword(password);
    user.password = await bcrypt.hash(password, BCRYPT_ROUNDS);
    changed = true;
  }
  if (role !== undefined) {
    if (!ROLES.has(role)) throw new AuthError('Роль: client, photographer или videographer');
    user.role = role;
    changed = true;
  }
  if (profile !== undefined) changed = assignProfile(user, profile) || changed;
  if (settings !== undefined) changed = assignSettings(user, settings) || changed;
  if (!changed) throw new AuthError('Нет данных для обновления');

  try {
    await user.save();
  } catch (error) {
    if (error.code === 11000) {
      throw new AuthError('Пользователь с таким логином или почтой уже есть', 409);
    }
    throw error;
  }

  return user.toPublic();
}

async function deleteUser(actorId, id) {
  assertOwner(actorId, id);
  assertId(id);
  const user = await User.findByIdAndDelete(id);
  if (!user) throw new AuthError('Пользователь не найден', 404);
}

module.exports = {
  listUsers,
  getUser,
  updateUser,
  deleteUser,
  listCatalogUsers,
  getCatalogUser,
};

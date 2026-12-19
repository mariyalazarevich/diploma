const mongoose = require('mongoose');
const User = require('../models/User');
const { AuthError } = require('./auth');

const PROVIDER_ROLES = new Set(['photographer', 'videographer']);

function assertId(id, message = 'Не найдено') {
  if (!mongoose.isValidObjectId(id)) {
    throw new AuthError(message, 404);
  }
  return id;
}

function sameId(left, right) {
  return String(left) === String(right);
}

function toData(doc) {
  const object = doc.toObject({ virtuals: true });
  object.id = String(object.id || object._id);
  delete object._id;
  delete object.__v;
  return object;
}

function assertText(value, message) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AuthError(message);
  }
  return value.trim();
}

function optionalText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function assertDate(value, message) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AuthError(message);
  }
  return date;
}

function assertRange(startsAt, endsAt) {
  if (endsAt <= startsAt) {
    throw new AuthError('Время окончания должно быть позже начала');
  }
}

async function save(doc, duplicateMessage = 'Такая запись уже есть') {
  try {
    await doc.save();
  } catch (error) {
    if (error.code === 11000) throw new AuthError(duplicateMessage, 409);
    if (error.name === 'ValidationError') throw new AuthError('Проверьте заполнение полей');
    throw error;
  }
  return doc;
}

async function requireUser(id) {
  assertId(id, 'Пользователь не найден');
  const user = await User.findById(id);
  if (!user) throw new AuthError('Пользователь не найден', 404);
  return user;
}

async function requireProvider(id) {
  const user = await requireUser(id);
  if (!PROVIDER_ROLES.has(user.role)) {
    throw new AuthError('Это доступно только фотографу или видеографу', 403);
  }
  return user;
}

module.exports = {
  assertId,
  sameId,
  toData,
  assertText,
  optionalText,
  assertDate,
  assertRange,
  save,
  requireUser,
  requireProvider,
};

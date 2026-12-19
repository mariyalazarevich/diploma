const Favorite = require('../models/Favorite');
const Service = require('../models/Service');
const User = require('../models/User');
const { AuthError } = require('./auth');
const { assertId, sameId, toData, save } = require('./documents');

const TARGETS = new Set(['user', 'service']);

function assertTargetType(targetType) {
  if (!TARGETS.has(targetType)) throw new AuthError('В избранное можно добавить user или service');
  return targetType;
}

async function assertTarget(targetType, targetId) {
  assertId(targetId, 'Не найдено');
  const Model = targetType === 'user' ? User : Service;
  const target = await Model.findById(targetId);
  if (!target) throw new AuthError(targetType === 'user' ? 'Пользователь не найден' : 'Услуга не найдена', 404);
}

async function findFavorite(id) {
  assertId(id, 'Запись не найдена');
  const favorite = await Favorite.findById(id);
  if (!favorite) throw new AuthError('Запись не найдена', 404);
  return favorite;
}

async function listFavorites(actorId, query = {}) {
  const filter = { userId: actorId };
  if (query.targetType !== undefined) filter.targetType = assertTargetType(query.targetType);
  const favorites = await Favorite.find(filter).sort({ createdAt: -1 });
  return favorites.map(toData);
}

async function getFavorite(actorId, id) {
  const favorite = await findFavorite(id);
  if (!sameId(favorite.userId, actorId)) throw new AuthError('Недостаточно прав', 403);
  return toData(favorite);
}

async function createFavorite(actorId, body = {}) {
  const targetType = assertTargetType(body.targetType);
  await assertTarget(targetType, body.targetId);
  const favorite = new Favorite({
    userId: actorId,
    targetType,
    targetId: body.targetId,
  });
  await save(favorite, 'Уже в избранном');
  return toData(favorite);
}

async function updateFavorite(actorId, id, body = {}) {
  const favorite = await findFavorite(id);
  if (!sameId(favorite.userId, actorId)) throw new AuthError('Недостаточно прав', 403);

  const targetType = body.targetType === undefined ? favorite.targetType : assertTargetType(body.targetType);
  const targetId = body.targetId === undefined ? favorite.targetId : body.targetId;
  if (body.targetType === undefined && body.targetId === undefined) throw new AuthError('Нет данных для обновления');
  await assertTarget(targetType, targetId);
  favorite.targetType = targetType;
  favorite.targetId = targetId;
  await save(favorite, 'Уже в избранном');
  return toData(favorite);
}

async function deleteFavorite(actorId, id) {
  const favorite = await findFavorite(id);
  if (!sameId(favorite.userId, actorId)) throw new AuthError('Недостаточно прав', 403);
  await favorite.deleteOne();
}

module.exports = {
  listFavorites,
  getFavorite,
  createFavorite,
  updateFavorite,
  deleteFavorite,
};

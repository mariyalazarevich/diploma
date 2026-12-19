const PortfolioItem = require('../models/PortfolioItem');
const { AuthError } = require('./auth');
const { assertId, sameId, toData, assertText, optionalText, save, requireProvider } = require('./documents');

const KINDS = new Set(['photo', 'video']);

function assertKind(kind) {
  if (!KINDS.has(kind)) throw new AuthError('Тип работы: photo или video');
  return kind;
}

async function findItem(id) {
  assertId(id, 'Работа не найдена');
  const item = await PortfolioItem.findById(id);
  if (!item) throw new AuthError('Работа не найдена', 404);
  return item;
}

async function listPortfolioItems(query = {}) {
  if (!query.ownerId) throw new AuthError('Укажите владельца портфолио');
  const filter = { ownerId: assertId(query.ownerId, 'Пользователь не найден') };
  if (query.kind !== undefined) filter.kind = assertKind(query.kind);
  const items = await PortfolioItem.find(filter).sort({ pinned: -1, sortOrder: 1, createdAt: -1 });
  return items.map(toData);
}

async function getPortfolioItem(id) {
  return toData(await findItem(id));
}

async function createPortfolioItem(actorId, body = {}) {
  await requireProvider(actorId);
  const sortOrder = Number(body.sortOrder);
  const item = new PortfolioItem({
    ownerId: actorId,
    url: assertText(body.url, 'Укажите адрес файла'),
    kind: assertKind(body.kind),
    pinned: Boolean(body.pinned),
    sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
    caption: optionalText(body.caption),
  });
  await save(item);
  return toData(item);
}

async function updatePortfolioItem(actorId, id, body = {}) {
  await requireProvider(actorId);
  const item = await findItem(id);
  if (!sameId(item.ownerId, actorId)) throw new AuthError('Недостаточно прав', 403);

  let changed = false;
  if (body.url !== undefined) {
    item.url = assertText(body.url, 'Укажите адрес файла');
    changed = true;
  }
  if (body.kind !== undefined) {
    item.kind = assertKind(body.kind);
    changed = true;
  }
  if (body.pinned !== undefined) {
    item.pinned = Boolean(body.pinned);
    changed = true;
  }
  if (body.sortOrder !== undefined) {
    const sortOrder = Number(body.sortOrder);
    if (!Number.isFinite(sortOrder)) throw new AuthError('Некорректный порядок');
    item.sortOrder = sortOrder;
    changed = true;
  }
  if (body.caption !== undefined) {
    item.caption = optionalText(body.caption);
    changed = true;
  }
  if (!changed) throw new AuthError('Нет данных для обновления');

  await save(item);
  return toData(item);
}

async function deletePortfolioItem(actorId, id) {
  await requireProvider(actorId);
  const item = await findItem(id);
  if (!sameId(item.ownerId, actorId)) throw new AuthError('Недостаточно прав', 403);
  await item.deleteOne();
}

module.exports = {
  listPortfolioItems,
  getPortfolioItem,
  createPortfolioItem,
  updatePortfolioItem,
  deletePortfolioItem,
};

const AvailabilitySlot = require('../models/AvailabilitySlot');
const Order = require('../models/Order');
const { AuthError } = require('./auth');
const { assertId, sameId, toData, assertText, optionalText, assertDate, assertRange, save, requireUser } = require('./documents');
const { findService } = require('./service');

const ZIP_LIMIT = 2 * 1024 * 1024 * 1024;

const TRANSITIONS = {
  client: {
    pending: ['cancelled'],
    confirmed: ['cancelled'],
  },
  provider: {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['done', 'cancelled'],
  },
};

function partyFrom(user) {
  return {
    displayName: user.profile?.displayName || user.login,
    avatarUrl: user.profile?.avatarUrl || '',
  };
}

function assertHttpUrl(value, message) {
  if (typeof value !== 'string' || !/^https?:\/\/\S+$/i.test(value.trim())) {
    throw new AuthError(message);
  }
  return value.trim();
}

function diskLabelFrom(url) {
  try {
    const parsed = new URL(url);
    const last = parsed.pathname.split('/').filter(Boolean).pop();
    return last || parsed.hostname;
  } catch {
    return url;
  }
}

function mergeDelivery(current, body) {
  if (!body || typeof body !== 'object') throw new AuthError('Некорректные материалы');
  const next = {
    zip: {
      fileName: current?.zip?.fileName || '',
      url: current?.zip?.url || '',
      size: current?.zip?.size || 0,
    },
    diskUrl: current?.diskUrl || '',
    diskLabel: current?.diskLabel || '',
  };

  if (body.zip !== undefined) {
    if (!body.zip || typeof body.zip !== 'object') throw new AuthError('Некорректный архив');
    if (body.zip.fileName !== undefined) next.zip.fileName = optionalText(body.zip.fileName);
    if (body.zip.url !== undefined) next.zip.url = optionalText(body.zip.url);
    if (body.zip.size !== undefined) {
      const size = Number(body.zip.size);
      if (!Number.isFinite(size) || size < 0 || size > ZIP_LIMIT) throw new AuthError('Архив больше 2 Гб');
      next.zip.size = size;
    }
    if (next.zip.fileName && !next.zip.fileName.toLowerCase().endsWith('.zip')) {
      throw new AuthError('Можно прикрепить только ZIP-архив');
    }
    if ((next.zip.fileName && !next.zip.url) || (!next.zip.fileName && next.zip.url)) {
      throw new AuthError('Для архива нужны имя файла и ссылка');
    }
    if (!next.zip.fileName) next.zip.size = 0;
  }

  if (body.diskUrl !== undefined) {
    next.diskUrl = body.diskUrl === '' ? '' : assertHttpUrl(body.diskUrl, 'Ссылка должна начинаться с http:// или https://');
    if (!next.diskUrl) next.diskLabel = '';
    else if (body.diskLabel === undefined) next.diskLabel = diskLabelFrom(next.diskUrl);
  }
  if (body.diskLabel !== undefined && next.diskUrl) {
    next.diskLabel = optionalText(body.diskLabel) || diskLabelFrom(next.diskUrl);
  }

  return next;
}

async function findOrder(id) {
  assertId(id, 'Заказ не найден');
  const order = await Order.findById(id);
  if (!order) throw new AuthError('Заказ не найден', 404);
  return order;
}

function assertParty(order, actorId) {
  const isClient = sameId(order.clientId, actorId);
  const isProvider = sameId(order.providerId, actorId);
  if (!isClient && !isProvider) throw new AuthError('Недостаточно прав', 403);
  return { isClient, isProvider };
}

async function releaseSlot(orderId) {
  await AvailabilitySlot.updateOne({ orderId }, { $set: { status: 'open', orderId: null } });
}

async function listOrders(actorId, query = {}) {
  const filter = {};
  if (query.as === 'client') filter.clientId = actorId;
  else if (query.as === 'provider') filter.providerId = actorId;
  else filter.$or = [{ clientId: actorId }, { providerId: actorId }];

  if (query.status !== undefined) {
    if (!['pending', 'confirmed', 'done', 'cancelled'].includes(query.status)) {
      throw new AuthError('Некорректный статус заказа');
    }
    filter.status = query.status;
  }

  const orders = await Order.find(filter).sort({ startsAt: -1 });
  return orders.map(toData);
}

async function getOrder(actorId, id) {
  const order = await findOrder(id);
  assertParty(order, actorId);
  return toData(order);
}

async function createOrder(actorId, body = {}) {
  const client = await requireUser(actorId);
  const service = await findService(body.serviceId);
  if (!service.isActive) throw new AuthError('Услуга недоступна', 400);
  if (sameId(service.providerId, actorId)) throw new AuthError('Нельзя заказать собственную услугу', 400);

  const provider = await requireUser(service.providerId);
  const startsAt = assertDate(body.startsAt, 'Укажите начало');
  const endsAt = assertDate(body.endsAt, 'Укажите окончание');
  assertRange(startsAt, endsAt);

  let slot = null;
  if (body.slotId) {
    assertId(body.slotId, 'Окно не найдено');
    slot = await AvailabilitySlot.findById(body.slotId);
    if (!slot || !sameId(slot.serviceId, service.id) || slot.status !== 'open') {
      throw new AuthError('Это окно уже занято', 400);
    }
    if (slot.startsAt.getTime() !== startsAt.getTime() || slot.endsAt.getTime() !== endsAt.getTime()) {
      throw new AuthError('Время заказа не совпадает со свободным окном', 400);
    }
  }

  const order = new Order({
    clientId: client.id,
    providerId: provider.id,
    serviceId: service.id,
    client: partyFrom(client),
    provider: partyFrom(provider),
    serviceTitle: service.title,
    status: 'pending',
    startsAt,
    endsAt,
    location: assertText(body.location, 'Укажите место'),
    price: { amount: service.price.amount, currency: service.price.currency },
    note: optionalText(body.note),
  });
  await save(order);

  if (slot) {
    slot.status = 'booked';
    slot.orderId = order.id;
    await save(slot);
  }

  return toData(order);
}

async function updateOrder(actorId, id, body = {}) {
  const order = await findOrder(id);
  const { isClient, isProvider } = assertParty(order, actorId);
  const role = isProvider ? 'provider' : 'client';
  let changed = false;
  let freed = false;

  if (body.status !== undefined && body.status !== order.status) {
    const allowed = TRANSITIONS[role][order.status] || [];
    if (!allowed.includes(body.status)) throw new AuthError('Нельзя сменить статус заказа', 400);
    order.status = body.status;
    changed = true;
    freed = body.status === 'cancelled';
  }

  if (body.note !== undefined) {
    order.note = optionalText(body.note);
    changed = true;
  }
  if (body.location !== undefined) {
    order.location = assertText(body.location, 'Укажите место');
    changed = true;
  }
  if (body.startsAt !== undefined) {
    order.startsAt = assertDate(body.startsAt, 'Укажите начало');
    changed = true;
  }
  if (body.endsAt !== undefined) {
    order.endsAt = assertDate(body.endsAt, 'Укажите окончание');
    changed = true;
  }
  if (body.startsAt !== undefined || body.endsAt !== undefined) assertRange(order.startsAt, order.endsAt);

  if (body.delivery !== undefined) {
    if (!isProvider) throw new AuthError('Материалы прикрепляет исполнитель', 403);
    if (order.status !== 'done') throw new AuthError('Материалы можно прикрепить к завершённому заказу', 400);
    order.delivery = mergeDelivery(order.delivery, body.delivery);
    changed = true;
  }

  if (!changed) throw new AuthError('Нет данных для обновления');
  await save(order);
  if (freed) await releaseSlot(order.id);
  return toData(order);
}

async function deleteOrder(actorId, id) {
  const order = await findOrder(id);
  const { isClient } = assertParty(order, actorId);
  const removable = order.status === 'cancelled' || (isClient && order.status === 'pending');
  if (!removable) throw new AuthError('Удалить можно ожидающий или отменённый заказ', 400);
  await releaseSlot(order.id);
  await order.deleteOne();
}

module.exports = {
  listOrders,
  getOrder,
  createOrder,
  updateOrder,
  deleteOrder,
};

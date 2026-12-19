const AvailabilitySlot = require('../models/AvailabilitySlot');
const { AuthError } = require('./auth');
const { assertId, sameId, toData, assertDate, assertRange, save, requireProvider } = require('./documents');
const { findService } = require('./service');

const STATUSES = new Set(['open', 'booked']);

async function findSlot(id) {
  assertId(id, 'Окно не найдено');
  const slot = await AvailabilitySlot.findById(id);
  if (!slot) throw new AuthError('Окно не найдено', 404);
  return slot;
}

async function listAvailabilitySlots(query = {}) {
  const filter = {};
  if (query.providerId) filter.providerId = assertId(query.providerId, 'Исполнитель не найден');
  if (query.serviceId) filter.serviceId = assertId(query.serviceId, 'Услуга не найдена');
  if (!filter.providerId && !filter.serviceId) throw new AuthError('Укажите услугу или исполнителя');
  if (query.status !== undefined) {
    if (!STATUSES.has(query.status)) throw new AuthError('Статус окна: open или booked');
    filter.status = query.status;
  }
  const slots = await AvailabilitySlot.find(filter).sort({ startsAt: 1 });
  return slots.map(toData);
}

async function getAvailabilitySlot(id) {
  return toData(await findSlot(id));
}

async function createAvailabilitySlot(actorId, body = {}) {
  await requireProvider(actorId);
  const service = await findService(body.serviceId);
  if (!sameId(service.providerId, actorId)) throw new AuthError('Недостаточно прав', 403);
  const startsAt = assertDate(body.startsAt, 'Укажите начало окна');
  const endsAt = assertDate(body.endsAt, 'Укажите конец окна');
  assertRange(startsAt, endsAt);

  const slot = new AvailabilitySlot({
    providerId: actorId,
    serviceId: service.id,
    startsAt,
    endsAt,
    status: 'open',
  });
  await save(slot);
  return toData(slot);
}

async function updateAvailabilitySlot(actorId, id, body = {}) {
  await requireProvider(actorId);
  const slot = await findSlot(id);
  if (!sameId(slot.providerId, actorId)) throw new AuthError('Недостаточно прав', 403);
  if (slot.status === 'booked') throw new AuthError('Занятое окно меняется через заказ', 400);

  let changed = false;
  if (body.startsAt !== undefined) {
    slot.startsAt = assertDate(body.startsAt, 'Укажите начало окна');
    changed = true;
  }
  if (body.endsAt !== undefined) {
    slot.endsAt = assertDate(body.endsAt, 'Укажите конец окна');
    changed = true;
  }
  if (changed) assertRange(slot.startsAt, slot.endsAt);
  if (!changed) throw new AuthError('Нет данных для обновления');

  await save(slot);
  return toData(slot);
}

async function deleteAvailabilitySlot(actorId, id) {
  await requireProvider(actorId);
  const slot = await findSlot(id);
  if (!sameId(slot.providerId, actorId)) throw new AuthError('Недостаточно прав', 403);
  if (slot.status === 'booked') throw new AuthError('Нельзя удалить занятое окно', 400);
  await slot.deleteOne();
}

module.exports = {
  listAvailabilitySlots,
  getAvailabilitySlot,
  createAvailabilitySlot,
  updateAvailabilitySlot,
  deleteAvailabilitySlot,
};

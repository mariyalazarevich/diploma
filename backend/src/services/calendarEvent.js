const CalendarEvent = require('../models/CalendarEvent');
const { AuthError } = require('./auth');
const { assertId, sameId, toData, assertText, optionalText, assertDate, assertRange, save, requireProvider } = require('./documents');

async function findEvent(id) {
  assertId(id, 'Событие не найдено');
  const event = await CalendarEvent.findById(id);
  if (!event) throw new AuthError('Событие не найдено', 404);
  return event;
}

async function listCalendarEvents(actorId, query = {}) {
  await requireProvider(actorId);
  const filter = { providerId: actorId };
  if (query.from !== undefined || query.to !== undefined) {
    filter.startsAt = {};
    if (query.from !== undefined) filter.startsAt.$gte = assertDate(query.from, 'Некорректная дата начала');
    if (query.to !== undefined) filter.startsAt.$lte = assertDate(query.to, 'Некорректная дата конца');
  }
  const events = await CalendarEvent.find(filter).sort({ startsAt: 1 });
  return events.map(toData);
}

async function getCalendarEvent(actorId, id) {
  const event = await findEvent(id);
  if (!sameId(event.providerId, actorId)) throw new AuthError('Недостаточно прав', 403);
  return toData(event);
}

async function createCalendarEvent(actorId, body = {}) {
  await requireProvider(actorId);
  const startsAt = assertDate(body.startsAt, 'Укажите начало');
  const endsAt = assertDate(body.endsAt, 'Укажите окончание');
  assertRange(startsAt, endsAt);
  const event = new CalendarEvent({
    providerId: actorId,
    title: assertText(body.title, 'Укажите название'),
    startsAt,
    endsAt,
    note: optionalText(body.note),
  });
  await save(event);
  return toData(event);
}

async function updateCalendarEvent(actorId, id, body = {}) {
  await requireProvider(actorId);
  const event = await findEvent(id);
  if (!sameId(event.providerId, actorId)) throw new AuthError('Недостаточно прав', 403);

  let changed = false;
  if (body.title !== undefined) {
    event.title = assertText(body.title, 'Укажите название');
    changed = true;
  }
  if (body.startsAt !== undefined) {
    event.startsAt = assertDate(body.startsAt, 'Укажите начало');
    changed = true;
  }
  if (body.endsAt !== undefined) {
    event.endsAt = assertDate(body.endsAt, 'Укажите окончание');
    changed = true;
  }
  if (body.note !== undefined) {
    event.note = optionalText(body.note);
    changed = true;
  }
  if (body.startsAt !== undefined || body.endsAt !== undefined) assertRange(event.startsAt, event.endsAt);
  if (!changed) throw new AuthError('Нет данных для обновления');

  await save(event);
  return toData(event);
}

async function deleteCalendarEvent(actorId, id) {
  await requireProvider(actorId);
  const event = await findEvent(id);
  if (!sameId(event.providerId, actorId)) throw new AuthError('Недостаточно прав', 403);
  await event.deleteOne();
}

module.exports = {
  listCalendarEvents,
  getCalendarEvent,
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
};

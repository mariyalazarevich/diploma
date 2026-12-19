const { Router } = require('express');
const { readAccessToken } = require('../services/auth');
const {
  listCalendarEvents,
  getCalendarEvent,
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
} = require('../services/calendarEvent');

const router = Router();

function requireActor(req) {
  return readAccessToken(req.headers.authorization).sub;
}

router.get('/', async (req, res) => {
  const actorId = requireActor(req);
  res.json({ calendarEvents: await listCalendarEvents(actorId, req.query) });
});

router.post('/', async (req, res) => {
  const calendarEvent = await createCalendarEvent(requireActor(req), req.body);
  res.status(201).json({ calendarEvent });
});

router.get('/:id', async (req, res) => {
  res.json({ calendarEvent: await getCalendarEvent(requireActor(req), req.params.id) });
});

router.patch('/:id', async (req, res) => {
  const calendarEvent = await updateCalendarEvent(requireActor(req), req.params.id, req.body);
  res.json({ calendarEvent });
});

router.delete('/:id', async (req, res) => {
  await deleteCalendarEvent(requireActor(req), req.params.id);
  res.json({ message: 'Событие удалено' });
});

module.exports = router;

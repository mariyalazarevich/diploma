const { Router } = require('express');
const { readAccessToken } = require('../services/auth');
const {
  listAvailabilitySlots,
  getAvailabilitySlot,
  createAvailabilitySlot,
  updateAvailabilitySlot,
  deleteAvailabilitySlot,
} = require('../services/availabilitySlot');

const router = Router();

function requireActor(req) {
  return readAccessToken(req.headers.authorization).sub;
}

router.get('/', async (req, res) => {
  if (req.headers.authorization) requireActor(req);
  res.json({ availabilitySlots: await listAvailabilitySlots(req.query) });
});

router.post('/', async (req, res) => {
  const availabilitySlot = await createAvailabilitySlot(requireActor(req), req.body);
  res.status(201).json({ availabilitySlot });
});

router.get('/:id', async (req, res) => {
  requireActor(req);
  res.json({ availabilitySlot: await getAvailabilitySlot(req.params.id) });
});

router.patch('/:id', async (req, res) => {
  const availabilitySlot = await updateAvailabilitySlot(requireActor(req), req.params.id, req.body);
  res.json({ availabilitySlot });
});

router.delete('/:id', async (req, res) => {
  await deleteAvailabilitySlot(requireActor(req), req.params.id);
  res.json({ message: 'Окно удалено' });
});

module.exports = router;

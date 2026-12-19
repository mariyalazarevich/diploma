const { Router } = require('express');
const { readAccessToken } = require('../services/auth');
const { listServices, getService, createService, updateService, deleteService } = require('../services/service');

const router = Router();

function requireActor(req) {
  return readAccessToken(req.headers.authorization).sub;
}

router.get('/', async (req, res) => {
  const includesHidden = req.query.active === 'all' || req.query.active === 'false';
  if (includesHidden || req.headers.authorization) requireActor(req);
  res.json({ services: await listServices(req.query) });
});

router.post('/', async (req, res) => {
  const service = await createService(requireActor(req), req.body);
  res.status(201).json({ service });
});

router.get('/:id', async (req, res) => {
  const service = await getService(req.params.id);
  if (!service.isActive && !req.headers.authorization) {
    res.status(404).json({ message: 'Услуга не найдена' });
    return;
  }
  if (req.headers.authorization) requireActor(req);
  res.json({ service });
});

router.patch('/:id', async (req, res) => {
  const service = await updateService(requireActor(req), req.params.id, req.body);
  res.json({ service });
});

router.delete('/:id', async (req, res) => {
  await deleteService(requireActor(req), req.params.id);
  res.json({ message: 'Услуга удалена' });
});

module.exports = router;

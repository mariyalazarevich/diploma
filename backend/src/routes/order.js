const { Router } = require('express');
const { readAccessToken } = require('../services/auth');
const { listOrders, getOrder, createOrder, updateOrder, deleteOrder } = require('../services/order');

const router = Router();

function requireActor(req) {
  return readAccessToken(req.headers.authorization).sub;
}

router.get('/', async (req, res) => {
  const actorId = requireActor(req);
  res.json({ orders: await listOrders(actorId, req.query) });
});

router.post('/', async (req, res) => {
  const order = await createOrder(requireActor(req), req.body);
  res.status(201).json({ order });
});

router.get('/:id', async (req, res) => {
  res.json({ order: await getOrder(requireActor(req), req.params.id) });
});

router.patch('/:id', async (req, res) => {
  const order = await updateOrder(requireActor(req), req.params.id, req.body);
  res.json({ order });
});

router.delete('/:id', async (req, res) => {
  await deleteOrder(requireActor(req), req.params.id);
  res.json({ message: 'Заказ удалён' });
});

module.exports = router;

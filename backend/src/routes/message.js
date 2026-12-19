const { Router } = require('express');
const { readAccessToken } = require('../services/auth');
const { listMessages, getMessage, createMessage, updateMessage, deleteMessage } = require('../services/message');

const router = Router();

function requireActor(req) {
  return readAccessToken(req.headers.authorization).sub;
}

router.get('/', async (req, res) => {
  const actorId = requireActor(req);
  res.json({ messages: await listMessages(actorId, req.query) });
});

router.post('/', async (req, res) => {
  const message = await createMessage(requireActor(req), req.body);
  res.status(201).json({ message });
});

router.get('/:id', async (req, res) => {
  res.json({ message: await getMessage(requireActor(req), req.params.id) });
});

router.patch('/:id', async (req, res) => {
  const message = await updateMessage(requireActor(req), req.params.id, req.body);
  res.json({ message });
});

router.delete('/:id', async (req, res) => {
  await deleteMessage(requireActor(req), req.params.id);
  res.json({ message: 'Сообщение удалено' });
});

module.exports = router;

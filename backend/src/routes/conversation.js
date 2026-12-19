const { Router } = require('express');
const { readAccessToken } = require('../services/auth');
const {
  listConversations,
  getConversation,
  createConversation,
  updateConversation,
  deleteConversation,
} = require('../services/conversation');

const router = Router();

function requireActor(req) {
  return readAccessToken(req.headers.authorization).sub;
}

router.get('/', async (req, res) => {
  res.json({ conversations: await listConversations(requireActor(req)) });
});

router.post('/', async (req, res) => {
  const result = await createConversation(requireActor(req), req.body);
  res.status(result.created ? 201 : 200).json({ conversation: result.conversation });
});

router.get('/:id', async (req, res) => {
  res.json({ conversation: await getConversation(requireActor(req), req.params.id) });
});

router.patch('/:id', async (req, res) => {
  const conversation = await updateConversation(requireActor(req), req.params.id);
  res.json({ conversation });
});

router.delete('/:id', async (req, res) => {
  await deleteConversation(requireActor(req), req.params.id);
  res.json({ message: 'Диалог удалён' });
});

module.exports = router;

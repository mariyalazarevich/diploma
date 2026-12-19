const { Router } = require('express');
const { createUser, readAccessToken } = require('../services/auth');
const { listUsers, getUser, updateUser, deleteUser, listCatalogUsers, getCatalogUser } = require('../services/users');

const router = Router();

function requireActor(req) {
  return readAccessToken(req.headers.authorization).sub;
}

router.get('/', async (req, res) => {
  if (!req.headers.authorization) {
    res.json({ users: await listCatalogUsers(req.query) });
    return;
  }
  requireActor(req);
  res.json({ users: await listUsers() });
});

router.post('/', async (req, res) => {
  const user = await createUser(req.body);
  res.status(201).json({ user });
});

router.get('/:id', async (req, res) => {
  if (!req.headers.authorization) {
    res.json({ user: await getCatalogUser(req.params.id) });
    return;
  }
  requireActor(req);
  res.json({ user: await getUser(req.params.id) });
});

router.patch('/:id', async (req, res) => {
  const user = await updateUser(requireActor(req), req.params.id, req.body);
  res.json({ user });
});

router.delete('/:id', async (req, res) => {
  await deleteUser(requireActor(req), req.params.id);
  res.json({ message: 'Пользователь удалён' });
});

module.exports = router;

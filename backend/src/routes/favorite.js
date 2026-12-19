const { Router } = require('express');
const { readAccessToken } = require('../services/auth');
const { listFavorites, getFavorite, createFavorite, updateFavorite, deleteFavorite } = require('../services/favorite');

const router = Router();

function requireActor(req) {
  return readAccessToken(req.headers.authorization).sub;
}

router.get('/', async (req, res) => {
  const actorId = requireActor(req);
  res.json({ favorites: await listFavorites(actorId, req.query) });
});

router.post('/', async (req, res) => {
  const favorite = await createFavorite(requireActor(req), req.body);
  res.status(201).json({ favorite });
});

router.get('/:id', async (req, res) => {
  res.json({ favorite: await getFavorite(requireActor(req), req.params.id) });
});

router.patch('/:id', async (req, res) => {
  const favorite = await updateFavorite(requireActor(req), req.params.id, req.body);
  res.json({ favorite });
});

router.delete('/:id', async (req, res) => {
  await deleteFavorite(requireActor(req), req.params.id);
  res.json({ message: 'Удалено из избранного' });
});

module.exports = router;

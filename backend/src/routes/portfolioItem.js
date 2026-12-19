const { Router } = require('express');
const { readAccessToken } = require('../services/auth');
const {
  listPortfolioItems,
  getPortfolioItem,
  createPortfolioItem,
  updatePortfolioItem,
  deletePortfolioItem,
} = require('../services/portfolioItem');

const router = Router();

function requireActor(req) {
  return readAccessToken(req.headers.authorization).sub;
}

router.get('/', async (req, res) => {
  if (req.headers.authorization) requireActor(req);
  res.json({ portfolioItems: await listPortfolioItems(req.query) });
});

router.post('/', async (req, res) => {
  const portfolioItem = await createPortfolioItem(requireActor(req), req.body);
  res.status(201).json({ portfolioItem });
});

router.get('/:id', async (req, res) => {
  requireActor(req);
  res.json({ portfolioItem: await getPortfolioItem(req.params.id) });
});

router.patch('/:id', async (req, res) => {
  const portfolioItem = await updatePortfolioItem(requireActor(req), req.params.id, req.body);
  res.json({ portfolioItem });
});

router.delete('/:id', async (req, res) => {
  await deletePortfolioItem(requireActor(req), req.params.id);
  res.json({ message: 'Работа удалена' });
});

module.exports = router;

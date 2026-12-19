const { Router } = require('express');
const { readAccessToken } = require('../services/auth');
const { listReviews, getReview, createReview, updateReview, deleteReview } = require('../services/review');

const router = Router();

function requireActor(req) {
  return readAccessToken(req.headers.authorization).sub;
}

router.get('/', async (req, res) => {
  if (req.headers.authorization) requireActor(req);
  res.json({ reviews: await listReviews(req.query) });
});

router.post('/', async (req, res) => {
  const review = await createReview(requireActor(req), req.body);
  res.status(201).json({ review });
});

router.get('/:id', async (req, res) => {
  requireActor(req);
  res.json({ review: await getReview(req.params.id) });
});

router.patch('/:id', async (req, res) => {
  const review = await updateReview(requireActor(req), req.params.id, req.body);
  res.json({ review });
});

router.delete('/:id', async (req, res) => {
  await deleteReview(requireActor(req), req.params.id);
  res.json({ message: 'Отзыв удалён' });
});

module.exports = router;

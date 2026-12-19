const { Router } = require('express');
const User = require('../models/User');
const { AuthError, createUser, authorize, refreshTokens, sendPasswordResetCode, verifyPasswordResetCode, resetPassword, readAccessToken } = require('../services/auth');

const router = Router();

router.post('/register', async (req, res) => {
  const user = await createUser(req.body);
  res.status(201).json({ user });
});

router.post('/login', async (req, res) => {
  res.json(await authorize(req.body));
});

router.post('/refresh', async (req, res) => {
  res.json(await refreshTokens(req.body.refreshToken));
});

router.post('/forgot', async (req, res) => {
  res.json(await sendPasswordResetCode(req.body.email));
});

router.post('/forgot/verify', async (req, res) => {
  res.json(await verifyPasswordResetCode(req.body));
});

router.post('/reset', async (req, res) => {
  res.json(await resetPassword(req.body));
});

router.get('/me', async (req, res) => {
  const payload = readAccessToken(req.headers.authorization);
  const user = await User.findById(payload.sub);
  if (!user) throw new AuthError('Пользователь не найден', 401);
  res.json({ user: user.toPublic() });
});

module.exports = router;

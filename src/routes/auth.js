const express = require('express');
const { rateLimit } = require('express-rate-limit');
const validate = require('../middleware/validate');
const schemas = require('../validation/schemas');
const { loginUser, registerUser, updateProfile } = require('../services/authService');
const { serializeUser } = require('../services/userSerializer');

function authRoutes({ tokens, requireAuth, env }) {
  const router = express.Router();

  // Slow down password guessing: 10 attempts per 15 minutes per IP.
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: env.NODE_ENV === 'test' ? 1000 : 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again later.', error: 'Too many attempts. Please try again later.' }
  });

  function signIn(res, user, status, extras = {}) {
    const token = tokens.sign(user);
    tokens.setCookie(res, token);
    res.status(status).json({ token, user: serializeUser(user), ...extras });
  }

  router.post('/register', authLimiter, validate(schemas.register), async (req, res) => {
    const user = await registerUser(req.body);
    signIn(res, user, 201, { message: 'Thank you for signing up.' });
  });

  router.post('/login', authLimiter, validate(schemas.login), async (req, res) => {
    const user = await loginUser(req.body);
    signIn(res, user, 200, { message: 'You are signed in.' });
  });

  router.post('/logout', (req, res) => {
    tokens.clearCookie(res);
    res.status(204).end();
  });

  router.get('/me', requireAuth, (req, res) => {
    res.json({ user: serializeUser(req.user) });
  });

  router.patch('/me', requireAuth, validate(schemas.updateMe), async (req, res) => {
    const user = await updateProfile(req.user, req.body);
    res.json({ user: serializeUser(user) });
  });

  return router;
}

module.exports = authRoutes;

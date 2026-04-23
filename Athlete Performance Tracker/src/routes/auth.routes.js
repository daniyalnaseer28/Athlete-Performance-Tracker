const express = require('express');
const router = express.Router();
const { register, login, logout } = require('../controllers/auth.controller');
const { authMiddleware } = require('../middleware/auth.middleware');
const { validate, registerSchema, loginSchema } = require('../middleware/validate.middleware');
const rateLimit = require('express-rate-limit');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: {
    status: 'error',
    code: 429,
    message: 'Too many requests from this IP. Please try again after 15 minutes.',
    details: null,
  },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/logout', authMiddleware, logout);

module.exports = router;

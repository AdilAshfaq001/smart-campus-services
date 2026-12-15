const express = require('express');
const rateLimit = require('express-rate-limit');
const c = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validateRegister, validateLogin } = require('../middleware/validate');

const router = express.Router();

// Limit login/register attempts (protects against brute force)
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 50 });

router.post('/register', authLimiter, validateRegister, c.register);
router.post('/login', authLimiter, validateLogin, c.login);
router.get('/me', protect, c.me);

module.exports = router;

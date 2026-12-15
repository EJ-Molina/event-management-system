const express = require('express');
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/register', authController.registerForm);
router.post('/register', authController.register);
router.get('/login', authController.loginForm);
router.post('/login', authController.login);
router.post('/logout', requireAuth, authController.logout);

module.exports = router;

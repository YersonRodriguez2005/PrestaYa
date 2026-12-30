const express = require('express');
const authController = require('../controllers/auth.controller');
const validate = require('../middlewares/validate');
const { verifyToken } = require('../middlewares/auth.middleware');
const { registerSchema, loginSchema } = require('../validators/auth.schema');

const router = express.Router();

// Rutas públicas
router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);

// Rutas protegidas
router.get('/me', verifyToken, authController.getMe);

module.exports = router;

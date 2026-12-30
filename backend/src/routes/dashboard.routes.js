const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const validate = require('../middlewares/validate');
const { verifyToken } = require('../middlewares/auth.middleware');
const { resumenQuerySchema } = require('../validators/dashboard.schema');

const router = express.Router();

router.use(verifyToken);

router.get(
  '/resumen',
  validate(resumenQuerySchema, 'query'),
  dashboardController.obtenerResumen
);

module.exports = router;

const express = require('express');
const { checkDbConnection } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseHandler');
const env = require('../config/env');

const router = express.Router();

// Health check: estado del proceso + SELECT 1 en PostgreSQL
router.get(
  '/health',
  asyncHandler(async (req, res) => {
    const dbOk = await checkDbConnection();

    if (!dbOk) {
      return res.status(503).json({
        success: false,
        error: {
          code: 'DB_UNAVAILABLE',
          message: 'No se pudo conectar con PostgreSQL',
        },
      });
    }

    return sendSuccess(res, {
      statusCode: 200,
      message: 'API y base de datos operativas',
      data: {
        status: 'ok',
        environment: env.NODE_ENV,
        timezone: env.APP_TIMEZONE,
        uptimeSeconds: Math.floor(process.uptime()),
        database: 'connected',
        timestamp: new Date().toISOString(),
      },
    });
  })
);

// Próximos módulos:
router.use('/auth', require('./auth.routes'));
router.use('/clientes', require('./clientes.routes'));
router.use('/prestamos', require('./prestamos.routes'));
router.use('/abonos', require('./abonos.routes'));
router.use('/dashboard', require('./dashboard.routes'));

module.exports = router;

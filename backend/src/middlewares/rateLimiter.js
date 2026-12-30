const rateLimit = require('express-rate-limit');

const buildLimitHandler = (message, code) => (req, res) => {
  res.status(429).json({
    success: false,
    error: { code, message },
  });
};

// Estricto para rutas de autenticación (/api/auth)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: buildLimitHandler(
    'Demasiados intentos de autenticación. Intenta de nuevo en 15 minutos.',
    'AUTH_RATE_LIMIT_EXCEEDED'
  ),
});

// Moderado para la API general (/api), omitiendo /health y /auth
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => req.path === '/health' || req.path.startsWith('/auth'),
  handler: buildLimitHandler(
    'Demasiadas solicitudes. Espera un momento antes de volver a intentar.',
    'API_RATE_LIMIT_EXCEEDED'
  ),
});

module.exports = { authLimiter, apiLimiter };

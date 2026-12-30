const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');

const env = require('./src/config/env');
const { pool } = require('./src/config/db');
const { authLimiter, apiLimiter } = require('./src/middlewares/rateLimiter');
const errorHandler = require('./src/middlewares/errorHandler');
const AppError = require('./src/utils/AppError');
const apiRouter = require('./src/routes');

const app = express();

// Compatible con Cloudflare / Render / Nginx para IP real y rate limiting
app.set('trust proxy', 1);

app.use(helmet());
app.use(compression());

// CORS dinámico (web + orígenes móviles Capacitor)
const corsOptions = {
  origin: (origin, callback) => {
    // Permite solicitudes sin Origin (curl, healthchecks, apps nativas)
    if (!origin) return callback(null, true);

    if (env.allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(
      new AppError(`Origen no permitido por CORS: ${origin}`, 403, 'CORS_NOT_ALLOWED')
    );
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
app.use(cors(corsOptions));

app.use(
  morgan(env.isProduction ? 'short' : 'dev', {
    skip: (req) => env.isProduction && req.path === '/api/health',
  })
);

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Rate limiting diferenciado
app.use('/api/auth', authLimiter);
app.use('/api', apiLimiter);

// Rutas de la API
app.use('/api', apiRouter);

// Manejador 404 (compatible con Express 4 y 5)
app.use((req, res, next) => {
  next(
    new AppError(
      `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
      404,
      'NOT_FOUND'
    )
  );
});

app.use(errorHandler);

const server = app.listen(env.PORT, () => {
  console.log(
    `Servidor iniciado en http://localhost:${env.PORT} [${env.NODE_ENV}]`
  );
});

// Graceful shutdown
let isShuttingDown = false;
const shutdown = (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\nSeñal ${signal} recibida. Cerrando servidor y pool de PostgreSQL...`);

  const forceTimer = setTimeout(() => {
    console.error('Cierre forzado por tiempo de espera agotado.');
    process.exit(1);
  }, 10000);
  forceTimer.unref();

  server.close(async () => {
    try {
      await pool.end();
      console.log('Pool de PostgreSQL cerrado correctamente.');
      process.exit(0);
    } catch (err) {
      console.error('Error al cerrar pool de PostgreSQL:', err.message);
      process.exit(1);
    }
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  console.error('Promesa rechazada no manejada:', reason);
  shutdown('unhandledRejection');
});

process.on('uncaughtException', (err) => {
  console.error('Excepción no capturada:', err);
  shutdown('uncaughtException');
});

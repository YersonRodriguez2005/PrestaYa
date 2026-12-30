const env = require('../config/env');

const PG_ERROR_MAP = {
  '23505': {
    statusCode: 409,
    code: 'DUPLICATE_ENTRY',
    message: 'Ya existe un registro con ese valor único',
  },
  '23503': {
    statusCode: 400,
    code: 'INVALID_REFERENCE',
    message: 'El registro está asociado a otros datos o la referencia no existe',
  },
  '22P02': {
    statusCode: 400,
    code: 'INVALID_FORMAT',
    message: 'Formato de dato inválido en la consulta',
  },
  '23514': {
    statusCode: 400,
    code: 'CHECK_VIOLATION',
    message: 'Uno de los valores no cumple las reglas permitidas',
  },
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'Error interno del servidor';
  let details = err.details || null;

  if (err.name === 'ZodError' && Array.isArray(err.issues)) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Datos de entrada inválidos';
    details = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
  } else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'El cuerpo JSON de la petición está mal formado';
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Token inválido';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
    message = 'La sesión ha expirado';
  } else if (err.code && PG_ERROR_MAP[err.code]) {
    const mapped = PG_ERROR_MAP[err.code];
    statusCode = mapped.statusCode;
    code = mapped.code;
    message = mapped.message;
    details = !env.isProduction ? err.detail || null : null;
  }

  const isUnexpected = statusCode >= 500 && !err.isOperational;
  if (isUnexpected) {
    console.error(`[${new Date().toISOString()}] Error no controlado:`, err);
    if (env.isProduction) {
      message = 'Ocurrió un error interno en el servidor';
      details = null;
    }
  }

  const errorPayload = { code, message };
  if (details) errorPayload.details = details;
  if (!env.isProduction && isUnexpected) errorPayload.stack = err.stack;

  return res.status(statusCode).json({
    success: false,
    error: errorPayload,
  });
};

module.exports = errorHandler;

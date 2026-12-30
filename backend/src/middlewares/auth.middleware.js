const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(
      new AppError('Token de autenticación requerido', 401, 'TOKEN_MISSING')
    );
  }

  const token = authHeader.slice(7).trim();

  if (!token) {
    return next(
      new AppError('Token de autenticación inválido', 401, 'INVALID_TOKEN')
    );
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    req.user = {
      id: decoded.sub || decoded.id,
      email: decoded.email,
      rol: decoded.rol || 'PRESTAMISTA',
    };
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError('La sesión ha expirado', 401, 'TOKEN_EXPIRED'));
    }
    return next(new AppError('Token inválido o alterado', 401, 'INVALID_TOKEN'));
  }
};

const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Usuario no autenticado', 401, 'UNAUTHORIZED'));
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.rol)) {
    return next(
      new AppError(
        'No tienes permisos para realizar esta acción',
        403,
        'FORBIDDEN'
      )
    );
  }

  return next();
};

module.exports = { verifyToken, authorizeRoles };

const AppError = require('../utils/AppError');

const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));

    return next(
      new AppError('Datos de entrada inválidos', 400, 'VALIDATION_ERROR', details)
    );
  }

  req.validated = req.validated || {};
  req.validated[source] = result.data;

  if (source === 'body') {
    req.body = result.data;
  }

  return next();
};

module.exports = validate;

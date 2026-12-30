const prestamosService = require('../services/prestamos.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseHandler');

const listar = asyncHandler(async (req, res) => {
  const { prestamos, meta } = await prestamosService.listarPrestamos(
    req.user.id,
    req.validated.query
  );

  return sendSuccess(res, {
    statusCode: 200,
    data: { prestamos },
    meta,
  });
});

const obtenerPorId = asyncHandler(async (req, res) => {
  const prestamo = await prestamosService.obtenerPrestamoPorId(
    req.user.id,
    req.validated.params.id
  );

  return sendSuccess(res, {
    statusCode: 200,
    data: { prestamo },
  });
});

const crear = asyncHandler(async (req, res) => {
  const prestamo = await prestamosService.crearPrestamo(req.user.id, req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Préstamo creado correctamente',
    data: { prestamo },
  });
});

const actualizar = asyncHandler(async (req, res) => {
  const prestamo = await prestamosService.actualizarPrestamo(
    req.user.id,
    req.validated.params.id,
    req.body
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Préstamo actualizado correctamente',
    data: { prestamo },
  });
});

const eliminar = asyncHandler(async (req, res) => {
  const result = await prestamosService.eliminarPrestamo(
    req.user.id,
    req.validated.params.id
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Préstamo eliminado correctamente',
    data: result,
  });
});

module.exports = {
  listar,
  obtenerPorId,
  crear,
  actualizar,
  eliminar,
};

const abonosService = require('../services/abonos.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseHandler');

const listar = asyncHandler(async (req, res) => {
  const { abonos, meta } = await abonosService.listarAbonos(
    req.user.id,
    req.validated.query
  );

  return sendSuccess(res, {
    statusCode: 200,
    data: { abonos },
    meta,
  });
});

const obtenerPorId = asyncHandler(async (req, res) => {
  const abono = await abonosService.obtenerAbonoPorId(
    req.user.id,
    req.validated.params.id
  );

  return sendSuccess(res, {
    statusCode: 200,
    data: { abono },
  });
});

const crear = asyncHandler(async (req, res) => {
  const result = await abonosService.registrarAbono(req.user.id, req.body);

  const message = result.cerrado
    ? 'Abono registrado. Préstamo pagado en su totalidad.'
    : 'Abono registrado correctamente';

  return sendSuccess(res, {
    statusCode: 201,
    message,
    data: result,
  });
});

const actualizar = asyncHandler(async (req, res) => {
  const result = await abonosService.actualizarAbono(
    req.user.id,
    req.validated.params.id,
    req.body
  );

  let message = 'Abono actualizado correctamente';
  if (result.cerrado) {
    message = 'Abono actualizado. Préstamo pagado en su totalidad.';
  } else if (result.reabierto) {
    message = 'Abono actualizado y préstamo reabierto como ACTIVO.';
  }

  return sendSuccess(res, {
    statusCode: 200,
    message,
    data: result,
  });
});

const eliminar = asyncHandler(async (req, res) => {
  const result = await abonosService.eliminarAbono(
    req.user.id,
    req.validated.params.id
  );

  const message = result.reabierto
    ? 'Abono eliminado y préstamo reabierto como ACTIVO.'
    : 'Abono eliminado correctamente';

  return sendSuccess(res, {
    statusCode: 200,
    message,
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

const clientesService = require('../services/clientes.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseHandler');

const listar = asyncHandler(async (req, res) => {
  const { clientes, meta } = await clientesService.listarClientes(
    req.user.id,
    req.validated.query
  );

  return sendSuccess(res, {
    statusCode: 200,
    data: { clientes },
    meta,
  });
});

const obtenerPorId = asyncHandler(async (req, res) => {
  const cliente = await clientesService.obtenerClientePorId(
    req.user.id,
    req.validated.params.id
  );

  return sendSuccess(res, {
    statusCode: 200,
    data: { cliente },
  });
});

const crear = asyncHandler(async (req, res) => {
  const cliente = await clientesService.crearCliente(req.user.id, req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Cliente registrado correctamente',
    data: { cliente },
  });
});

const actualizar = asyncHandler(async (req, res) => {
  const cliente = await clientesService.actualizarCliente(
    req.user.id,
    req.validated.params.id,
    req.body
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Cliente actualizado correctamente',
    data: { cliente },
  });
});

const eliminar = asyncHandler(async (req, res) => {
  const result = await clientesService.eliminarCliente(
    req.user.id,
    req.validated.params.id
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: result.message,
    data: {
      action: result.action,
      cliente: result.cliente,
    },
  });
});

module.exports = {
  listar,
  obtenerPorId,
  crear,
  actualizar,
  eliminar,
};

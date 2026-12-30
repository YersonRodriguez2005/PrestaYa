const express = require('express');
const clientesController = require('../controllers/clientes.controller');
const validate = require('../middlewares/validate');
const { verifyToken } = require('../middlewares/auth.middleware');
const {
  createClienteSchema,
  updateClienteSchema,
  clienteIdParamSchema,
  listClientesQuerySchema,
} = require('../validators/clientes.schema');

const router = express.Router();

router.use(verifyToken);

router.get(
  '/',
  validate(listClientesQuerySchema, 'query'),
  clientesController.listar
);

router.get(
  '/:id',
  validate(clienteIdParamSchema, 'params'),
  clientesController.obtenerPorId
);

router.post(
  '/',
  validate(createClienteSchema, 'body'),
  clientesController.crear
);

router.patch(
  '/:id',
  validate(clienteIdParamSchema, 'params'),
  validate(updateClienteSchema, 'body'),
  clientesController.actualizar
);

router.delete(
  '/:id',
  validate(clienteIdParamSchema, 'params'),
  clientesController.eliminar
);

module.exports = router;

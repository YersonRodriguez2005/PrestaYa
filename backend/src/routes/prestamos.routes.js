const express = require('express');
const prestamosController = require('../controllers/prestamos.controller');
const validate = require('../middlewares/validate');
const { verifyToken } = require('../middlewares/auth.middleware');
const {
  createPrestamoSchema,
  updatePrestamoSchema,
  prestamoIdParamSchema,
  listPrestamosQuerySchema,
} = require('../validators/prestamos.schema');

const router = express.Router();

router.use(verifyToken);

router.get(
  '/',
  validate(listPrestamosQuerySchema, 'query'),
  prestamosController.listar
);

router.get(
  '/:id',
  validate(prestamoIdParamSchema, 'params'),
  prestamosController.obtenerPorId
);

router.post(
  '/',
  validate(createPrestamoSchema, 'body'),
  prestamosController.crear
);

router.patch(
  '/:id',
  validate(prestamoIdParamSchema, 'params'),
  validate(updatePrestamoSchema, 'body'),
  prestamosController.actualizar
);

router.delete(
  '/:id',
  validate(prestamoIdParamSchema, 'params'),
  prestamosController.eliminar
);

module.exports = router;

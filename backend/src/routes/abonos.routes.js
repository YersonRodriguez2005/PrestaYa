const express = require('express');
const abonosController = require('../controllers/abonos.controller');
const validate = require('../middlewares/validate');
const { verifyToken } = require('../middlewares/auth.middleware');
const {
  createAbonoSchema,
  updateAbonoSchema,
  abonoIdParamSchema,
  listAbonosQuerySchema,
} = require('../validators/abonos.schema');

const router = express.Router();

router.use(verifyToken);

router.get(
  '/',
  validate(listAbonosQuerySchema, 'query'),
  abonosController.listar
);

router.get(
  '/:id',
  validate(abonoIdParamSchema, 'params'),
  abonosController.obtenerPorId
);

router.post(
  '/',
  validate(createAbonoSchema, 'body'),
  abonosController.crear
);

router.patch(
  '/:id',
  validate(abonoIdParamSchema, 'params'),
  validate(updateAbonoSchema, 'body'),
  abonosController.actualizar
);

router.delete(
  '/:id',
  validate(abonoIdParamSchema, 'params'),
  abonosController.eliminar
);

module.exports = router;

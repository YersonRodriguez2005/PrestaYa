const authService = require('../services/auth.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseHandler');

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Cuenta creada correctamente',
    data: result,
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Inicio de sesión exitoso',
    data: result,
  });
});

const getMe = asyncHandler(async (req, res) => {
  const usuario = await authService.getMe(req.user.id);

  return sendSuccess(res, {
    statusCode: 200,
    data: { usuario },
  });
});

module.exports = {
  register,
  login,
  getMe,
};

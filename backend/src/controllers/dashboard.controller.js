const dashboardService = require('../services/dashboard.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseHandler');

const obtenerResumen = asyncHandler(async (req, res) => {
  const { fecha, resumen, prestamos, meta } =
    await dashboardService.obtenerResumen(req.user.id, req.validated.query);

  return sendSuccess(res, {
    statusCode: 200,
    data: {
      fecha,
      resumen,
      prestamos,
    },
    meta,
  });
});

module.exports = {
  obtenerResumen,
};

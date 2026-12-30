const { z } = require('zod');

const METODOS_PAGO = ['EFECTIVO', 'TRANSFERENCIA'];
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const isValidDateString = (value) => {
  if (!dateRegex.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const dateField = z
  .string()
  .trim()
  .refine(isValidDateString, {
    message: 'Usa una fecha válida en formato YYYY-MM-DD',
  });

const optionalNullableString = (schema) =>
  z.preprocess((val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed === '' ? null : trimmed;
    }
    return val;
  }, schema.nullable().optional());

const montoField = z.coerce
  .number()
  .finite('El monto debe ser un número válido')
  .positive('El monto del abono debe ser mayor que 0')
  .max(999999999, 'El monto supera el límite permitido')
  .refine((val) => Math.abs(Math.round(val * 100) - val * 100) < 1e-6, {
    message: 'El monto puede tener máximo 2 decimales',
  });

const notaField = optionalNullableString(
  z.string().max(150, 'La nota no puede superar los 150 caracteres')
);

const createAbonoSchema = z
  .object({
    prestamo_id: z.coerce
      .number()
      .int('El ID del préstamo debe ser un número entero')
      .positive('El ID del préstamo debe ser mayor que 0'),
    monto: montoField,
    fecha_pago: dateField.optional(),
    metodo_pago: z.enum(METODOS_PAGO).default('EFECTIVO'),
    nota: notaField,
  })
  .strict();

const updateAbonoSchema = z
  .object({
    monto: montoField.optional(),
    fecha_pago: dateField.optional(),
    metodo_pago: z.enum(METODOS_PAGO).optional(),
    nota: notaField,
  })
  .strict()
  .refine(
    (data) =>
      ['monto', 'fecha_pago', 'metodo_pago', 'nota'].some(
        (key) => data[key] !== undefined
      ),
    {
      message: 'Debes enviar al menos un campo para actualizar',
    }
  );

const abonoIdParamSchema = z.object({
  id: z.coerce
    .number()
    .int('El ID del abono debe ser un número entero')
    .positive('El ID del abono debe ser mayor que 0'),
});

const listAbonosQuerySchema = z
  .object({
    prestamo_id: z.coerce.number().int().positive().optional(),
    cliente_id: z.coerce.number().int().positive().optional(),
    fecha: dateField.optional(),
    desde: dateField.optional(),
    hasta: dateField.optional(),
    metodo_pago: z.enum(METODOS_PAGO).optional(),
    q: z
      .string()
      .trim()
      .max(100, 'La búsqueda no puede superar los 100 caracteres')
      .optional()
      .transform((val) => (val && val.length > 0 ? val : undefined)),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    sortBy: z.enum(['fecha_pago', 'monto', 'creado_en']).default('fecha_pago'),
    order: z.enum(['asc', 'desc']).default('desc'),
  })
  .refine(
    (data) => !(data.fecha && (data.desde || data.hasta)),
    {
      message: 'Usa fecha o el rango desde/hasta, pero no ambos al mismo tiempo',
      path: ['fecha'],
    }
  )
  .refine(
    (data) => {
      if (data.desde && data.hasta) {
        return data.hasta >= data.desde;
      }
      return true;
    },
    {
      message: 'La fecha hasta no puede ser anterior a desde',
      path: ['hasta'],
    }
  );

module.exports = {
  createAbonoSchema,
  updateAbonoSchema,
  abonoIdParamSchema,
  listAbonosQuerySchema,
};

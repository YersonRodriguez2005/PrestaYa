const { z } = require('zod');

const FRECUENCIAS_PAGO = [
  'DIARIO',
  'SEMANAL',
  'QUINCENAL',
  'MENSUAL',
  'LIBRE',
];

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const telefonoRegex = /^[0-9+\-\s()]{7,25}$/;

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

const optionalPositiveMoney = z.preprocess((val) => {
  if (val === undefined) return undefined;
  if (val === null || val === '') return null;
  return val;
}, z.coerce.number().finite().positive('La cuota sugerida debe ser mayor que 0').max(999999999).nullable().optional());

const createPrestamoSchema = z
  .object({
    // Enviar cliente_id (existente) o cliente_nombre (creación rápida)
    cliente_id: z.coerce
      .number()
      .int('El ID del cliente debe ser entero')
      .positive('El ID del cliente debe ser mayor que 0')
      .optional(),
    cliente_nombre: z
      .string()
      .trim()
      .min(2, 'El nombre del cliente debe tener al menos 2 caracteres')
      .max(120, 'El nombre no puede superar los 120 caracteres')
      .optional(),
    // Solo aplican cuando se crea el cliente con cliente_nombre
    cliente_telefono: optionalNullableString(
      z
        .string()
        .max(25, 'El teléfono no puede superar los 25 caracteres')
        .regex(telefonoRegex, 'Ingresa un número de teléfono válido')
    ),
    cliente_nota: optionalNullableString(
      z.string().max(150, 'La nota del cliente no puede superar los 150 caracteres')
    ),

    monto_prestado: z.coerce
      .number()
      .finite('El monto debe ser un número válido')
      .positive('El monto prestado debe ser mayor que 0')
      .max(999999999, 'El monto supera el límite permitido'),
    porcentaje_mensual: z.coerce
      .number()
      .finite('El porcentaje debe ser un número válido')
      .min(0, 'El porcentaje mensual no puede ser negativo')
      .max(100, 'El porcentaje mensual no puede superar el 100%'),
    meses_plazo: z.coerce
      .number()
      .int('El plazo en meses debe ser un número entero')
      .min(1, 'El plazo mínimo es 1 mes')
      .max(60, 'El plazo máximo es 60 meses'),

    frecuencia_pago: z.enum(FRECUENCIAS_PAGO).default('DIARIO'),
    valor_cuota_sugerida: optionalPositiveMoney,
    fecha_inicio: dateField.optional(),
    fecha_fin: dateField.optional(),
    nota: optionalNullableString(
      z.string().max(200, 'La nota no puede superar los 200 caracteres')
    ),
  })
  .strict()
  .refine(
    (data) =>
      (data.cliente_id !== undefined) !== (data.cliente_nombre !== undefined),
    {
      message: 'Debes enviar cliente_id o cliente_nombre (uno solo)',
      path: ['cliente_id'],
    }
  )
  .refine(
    (data) => {
      if (data.fecha_inicio && data.fecha_fin) {
        return data.fecha_fin >= data.fecha_inicio;
      }
      return true;
    },
    {
      message: 'La fecha de finalización no puede ser anterior a la fecha de inicio',
      path: ['fecha_fin'],
    }
  );

const updatePrestamoSchema = z
  .object({
    frecuencia_pago: z.enum(FRECUENCIAS_PAGO).optional(),
    valor_cuota_sugerida: optionalPositiveMoney,
    fecha_fin: dateField.optional(),
    nota: optionalNullableString(
      z.string().max(200, 'La nota no puede superar los 200 caracteres')
    ),
  })
  .strict()
  .refine(
    (data) =>
      ['frecuencia_pago', 'valor_cuota_sugerida', 'fecha_fin', 'nota'].some(
        (key) => data[key] !== undefined
      ),
    {
      message: 'Debes enviar al menos un campo para actualizar',
    }
  );

const prestamoIdParamSchema = z.object({
  id: z.coerce
    .number()
    .int('El ID del préstamo debe ser un número entero')
    .positive('El ID del préstamo debe ser mayor que 0'),
});

const listPrestamosQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(100, 'La búsqueda no puede superar los 100 caracteres')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  estado: z.enum(['ACTIVO', 'PAGADO', 'all']).default('all'),
  frecuencia_pago: z.enum(FRECUENCIAS_PAGO).optional(),
  cliente_id: z.coerce.number().int().positive().optional(),
  solo_vencidos: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  sortBy: z
    .enum([
      'fecha_inicio',
      'fecha_fin',
      'saldo_pendiente',
      'total_a_pagar',
      'cliente_nombre',
      'creado_en',
    ])
    .default('fecha_inicio'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

module.exports = {
  createPrestamoSchema,
  updatePrestamoSchema,
  prestamoIdParamSchema,
  listPrestamosQuerySchema,
};

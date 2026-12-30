const { z } = require('zod');

const telefonoRegex = /^[0-9+\-\s()]{7,25}$/;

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

const nombreField = z
  .string()
  .trim()
  .min(2, 'El nombre debe tener al menos 2 caracteres')
  .max(120, 'El nombre no puede superar los 120 caracteres');

const telefonoField = optionalNullableString(
  z
    .string()
    .max(25, 'El teléfono no puede superar los 25 caracteres')
    .regex(telefonoRegex, 'Ingresa un número de teléfono válido')
);

const notaField = optionalNullableString(
  z.string().max(150, 'La nota no puede superar los 150 caracteres')
);

const createClienteSchema = z
  .object({
    nombre: nombreField,
    telefono: telefonoField,
    nota: notaField,
  })
  .strict();

const updateClienteSchema = z
  .object({
    nombre: nombreField.optional(),
    telefono: telefonoField,
    nota: notaField,
    activo: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) =>
      ['nombre', 'telefono', 'nota', 'activo'].some(
        (key) => data[key] !== undefined
      ),
    {
      message: 'Debes enviar al menos un campo para actualizar',
    }
  );

const clienteIdParamSchema = z.object({
  id: z.coerce
    .number()
    .int('El ID del cliente debe ser un número entero')
    .positive('El ID del cliente debe ser mayor que 0'),
});

const listClientesQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(100, 'La búsqueda no puede superar los 100 caracteres')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  activo: z.enum(['true', 'false', 'all']).default('true'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  sortBy: z
    .enum(['nombre', 'creado_en', 'saldo_pendiente', 'prestamos_activos'])
    .default('nombre'),
  order: z.enum(['asc', 'desc']).default('asc'),
});

module.exports = {
  createClienteSchema,
  updateClienteSchema,
  clienteIdParamSchema,
  listClientesQuerySchema,
};

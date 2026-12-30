const { z } = require('zod');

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

const resumenQuerySchema = z.object({
  fecha: z
    .string()
    .trim()
    .refine(isValidDateString, {
      message: 'Usa una fecha válida en formato YYYY-MM-DD',
    })
    .optional(),
  q: z
    .string()
    .trim()
    .max(100, 'La búsqueda no puede superar los 100 caracteres')
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

module.exports = {
  resumenQuerySchema,
};

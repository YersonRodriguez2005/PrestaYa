import { z } from 'zod';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateString(value) {
  if (typeof value !== 'string' || !dateRegex.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export const dashboardFilterSchema = z.object({
  fecha: z
    .string()
    .trim()
    .refine(isValidDateString, {
      message: 'Usa una fecha válida (YYYY-MM-DD)',
    })
    .optional(),
  q: z
    .string()
    .trim()
    .max(100, 'La búsqueda no puede superar los 100 caracteres')
    .optional(),
});

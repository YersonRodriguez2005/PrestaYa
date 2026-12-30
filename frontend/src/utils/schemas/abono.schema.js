import { z } from 'zod';
import { isValidDateString } from '@/utils/schemas/dashboard.schema';

const decimalMoneyRegex = /^\d+(?:[.,]\d{1,2})?$/;

export function parseMoneyString(raw) {
  if (typeof raw !== 'string') {
    const num = Number(raw);
    return Number.isFinite(num) ? num : NaN;
  }

  const normalized = raw.trim().replace(/\s+/g, '').replace(',', '.');
  if (!normalized || !decimalMoneyRegex.test(normalized)) {
    return NaN;
  }

  return Number(normalized);
}

export function createAbonoSchema({ maxSaldo, minFecha } = {}) {
  return z.object({
    monto: z
      .string()
      .trim()
      .min(1, 'Ingresa el valor del abono')
      .refine((val) => Number.isFinite(parseMoneyString(val)), {
        message: 'Ingresa un monto válido (máximo 2 decimales, sin puntos de mil)',
      })
      .refine((val) => parseMoneyString(val) > 0, {
        message: 'El abono debe ser mayor que $0',
      })
      .refine((val) => parseMoneyString(val) <= 999999999, {
        message: 'El monto supera el límite permitido',
      })
      .refine(
        (val) => {
          if (maxSaldo === undefined || maxSaldo === null) return true;
          const montoCents = Math.round((parseMoneyString(val) + Number.EPSILON) * 100);
          const saldoCents = Math.round((Number(maxSaldo) + Number.EPSILON) * 100);
          return montoCents <= saldoCents;
        },
        {
          message: 'El abono no puede superar el saldo pendiente actual',
        }
      ),
    metodo_pago: z.enum(['EFECTIVO', 'TRANSFERENCIA']),
    fecha_pago: z
      .string()
      .trim()
      .refine(isValidDateString, {
        message: 'Selecciona una fecha válida',
      })
      .refine((val) => (!minFecha ? true : val >= minFecha), {
        message: minFecha
          ? `La fecha no puede ser anterior al inicio (${minFecha})`
          : 'Fecha inválida',
      }),
    nota: z
      .string()
      .trim()
      .max(150, 'La nota no puede superar los 150 caracteres')
      .optional(),
  });
}

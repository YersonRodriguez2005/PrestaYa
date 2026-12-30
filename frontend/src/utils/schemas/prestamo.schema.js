import { z } from 'zod';
import { isValidDateString } from '@/utils/schemas/dashboard.schema';
import { parseMoneyString } from '@/utils/schemas/abono.schema';
import { FRECUENCIAS_PAGO, round2, toCents } from '@/utils/prestamoCalc';

const telefonoRegex = /^[0-9+\-\s()]{7,25}$/;
const integerRegex = /^\d+$/;

export const createPrestamoSchema = z
  .object({
    cliente_modo: z.enum(['nuevo', 'existente']),
    cliente_id: z.string().trim().optional(),
    cliente_nombre: z.string().trim().optional(),
    cliente_telefono: z.string().trim().optional(),
    cliente_nota: z.string().trim().optional(),
    monto_prestado: z
      .string()
      .trim()
      .min(1, 'Ingresa el monto prestado')
      .refine((val) => Number.isFinite(parseMoneyString(val)), {
        message: 'Ingresa un monto válido sin puntos de mil (ej. 500000)',
      })
      .refine((val) => parseMoneyString(val) > 0, {
        message: 'El monto debe ser mayor que $0',
      })
      .refine((val) => parseMoneyString(val) <= 999999999, {
        message: 'El monto supera el límite permitido',
      }),
    porcentaje_mensual: z
      .string()
      .trim()
      .min(1, 'Ingresa el porcentaje mensual')
      .refine((val) => Number.isFinite(parseMoneyString(val)), {
        message: 'Ingresa un porcentaje válido (ej. 15)',
      })
      .refine(
        (val) => {
          const num = parseMoneyString(val);
          return num >= 0 && num <= 100;
        },
        { message: 'El porcentaje debe estar entre 0 y 100' }
      ),
    meses_plazo: z
      .string()
      .trim()
      .min(1, 'Ingresa los meses')
      .refine((val) => integerRegex.test(val), {
        message: 'Usa un número entero de meses',
      })
      .refine(
        (val) => {
          const num = Number(val);
          return num >= 1 && num <= 60;
        },
        { message: 'El plazo debe ser entre 1 y 60 meses' }
      ),
    frecuencia_pago: z.enum(FRECUENCIAS_PAGO),
    valor_cuota_sugerida: z.string().trim().optional(),
    fecha_inicio: z
      .string()
      .trim()
      .refine(isValidDateString, {
        message: 'Selecciona una fecha válida',
      }),
    fecha_fin: z.string().trim().optional(),
    nota: z
      .string()
      .trim()
      .max(200, 'La nota no puede superar los 200 caracteres')
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.cliente_modo === 'existente') {
      const id = Number(data.cliente_id);
      if (!data.cliente_id || !Number.isInteger(id) || id <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['cliente_id'],
          message: 'Selecciona un cliente de la lista',
        });
      }
    } else {
      if (!data.cliente_nombre || data.cliente_nombre.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['cliente_nombre'],
          message: 'Ingresa el nombre del cliente (mínimo 2 caracteres)',
        });
      } else if (data.cliente_nombre.length > 120) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['cliente_nombre'],
          message: 'El nombre no puede superar los 120 caracteres',
        });
      }

      if (data.cliente_telefono) {
        if (
          data.cliente_telefono.length > 25 ||
          !telefonoRegex.test(data.cliente_telefono)
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['cliente_telefono'],
            message: 'Ingresa un número de teléfono válido',
          });
        }
      }

      if (data.cliente_nota && data.cliente_nota.length > 150) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['cliente_nota'],
          message: 'La nota del cliente no puede superar los 150 caracteres',
        });
      }
    }

    if (data.fecha_fin) {
      if (!isValidDateString(data.fecha_fin)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['fecha_fin'],
          message: 'Selecciona una fecha de finalización válida',
        });
      } else if (data.fecha_fin < data.fecha_inicio) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['fecha_fin'],
          message: 'La fecha final no puede ser anterior a la inicial',
        });
      }
    }

    if (data.frecuencia_pago !== 'LIBRE' && data.valor_cuota_sugerida) {
      const cuota = parseMoneyString(data.valor_cuota_sugerida);
      const capital = parseMoneyString(data.monto_prestado);
      const tasa = parseMoneyString(data.porcentaje_mensual);
      const meses = Number(data.meses_plazo);

      if (!Number.isFinite(cuota) || cuota <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['valor_cuota_sugerida'],
          message: 'La cuota debe ser un valor mayor que $0',
        });
      } else if (
        Number.isFinite(capital) &&
        capital > 0 &&
        Number.isFinite(tasa) &&
        tasa >= 0 &&
        Number.isInteger(meses) &&
        meses >= 1
      ) {
        const totalAPagar = round2(capital + capital * (tasa / 100) * meses);
        if (toCents(cuota) > toCents(totalAPagar)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['valor_cuota_sugerida'],
            message: 'La cuota no puede superar el total a pagar',
          });
        }
      }
    }
  });

export function createUpdatePrestamoSchema({ totalAPagar, fechaInicio } = {}) {
  return z
    .object({
      frecuencia_pago: z.enum(FRECUENCIAS_PAGO),
      valor_cuota_sugerida: z.string().trim().optional(),
      fecha_fin: z
        .string()
        .trim()
        .refine(isValidDateString, {
          message: 'Selecciona una fecha válida',
        })
        .refine((val) => (!fechaInicio ? true : val >= fechaInicio), {
          message: fechaInicio
            ? `No puede ser anterior al inicio (${fechaInicio})`
            : 'Fecha inválida',
        }),
      nota: z
        .string()
        .trim()
        .max(200, 'La nota no puede superar los 200 caracteres')
        .optional(),
    })
    .superRefine((data, ctx) => {
      if (data.frecuencia_pago !== 'LIBRE' && data.valor_cuota_sugerida) {
        const cuota = parseMoneyString(data.valor_cuota_sugerida);
        if (!Number.isFinite(cuota) || cuota <= 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['valor_cuota_sugerida'],
            message: 'Ingresa una cuota válida mayor que $0',
          });
        } else if (
          totalAPagar !== undefined &&
          toCents(cuota) > toCents(totalAPagar)
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['valor_cuota_sugerida'],
            message: 'La cuota no puede superar el total a pagar',
          });
        }
      }
    });
}

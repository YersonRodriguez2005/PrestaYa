import { z } from 'zod';

const telefonoRegex = /^[0-9+\-\s()]{7,25}$/;

export const clienteSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres')
    .max(120, 'El nombre no puede superar los 120 caracteres'),
  telefono: z
    .string()
    .trim()
    .max(25, 'El teléfono no puede superar los 25 caracteres')
    .refine((val) => val === '' || telefonoRegex.test(val), {
      message: 'Ingresa un número de teléfono válido',
    })
    .optional(),
  nota: z
    .string()
    .trim()
    .max(150, 'La nota no puede superar los 150 caracteres')
    .optional(),
});

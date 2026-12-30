import { z } from 'zod';

const utf8ByteLength = (value) => new TextEncoder().encode(value).length;

const emailField = z
  .string()
  .trim()
  .min(1, 'El correo es obligatorio')
  .toLowerCase()
  .email('Ingresa un correo electrónico válido')
  .max(150, 'El correo no puede superar los 150 caracteres');

export const loginSchema = z.object({
  email: emailField,
  password: z
    .string()
    .min(1, 'Ingresa tu contraseña')
    .max(72, 'La contraseña no puede superar los 72 caracteres'),
});

export const registerSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres')
    .max(100, 'El nombre no puede superar los 100 caracteres'),
  email: emailField,
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(72, 'La contraseña no puede superar los 72 caracteres')
    .refine((val) => utf8ByteLength(val) <= 72, {
      message: 'La contraseña supera el límite de 72 bytes',
    }),
});

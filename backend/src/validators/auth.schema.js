const { z } = require('zod');

const registerSchema = z
  .object({
    nombre: z
      .string({ required_error: 'El nombre es obligatorio' })
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres')
      .max(100, 'El nombre no puede superar los 100 caracteres'),
    email: z
      .string({ required_error: 'El correo es obligatorio' })
      .trim()
      .toLowerCase()
      .email('Ingresa un correo electrónico válido')
      .max(150, 'El correo no puede superar los 150 caracteres'),
    password: z
      .string({ required_error: 'La contraseña es obligatoria' })
      .min(8, 'La contraseña debe tener al menos 8 caracteres')
      .max(72, 'La contraseña no puede superar los 72 caracteres')
      .refine((val) => Buffer.byteLength(val, 'utf8') <= 72, {
        message: 'La contraseña supera el límite de 72 bytes',
      }),
  })
  .strict();

const loginSchema = z
  .object({
    email: z
      .string({ required_error: 'El correo es obligatorio' })
      .trim()
      .toLowerCase()
      .email('Ingresa un correo electrónico válido')
      .max(150, 'El correo no puede superar los 150 caracteres'),
    password: z
      .string({ required_error: 'La contraseña es obligatoria' })
      .min(1, 'Ingresa tu contraseña')
      .max(72, 'La contraseña no puede superar los 72 caracteres'),
  })
  .strict();

module.exports = {
  registerSchema,
  loginSchema,
};

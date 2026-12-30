const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config();

const optionalText = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val ? val : undefined));

const booleanString = z
  .string()
  .trim()
  .optional()
  .transform((val) => val === 'true');

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'staging', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    APP_TIMEZONE: z.string().trim().min(1).default('America/Bogota'),

    DATABASE_URL: optionalText,
    DB_HOST: optionalText,
    DB_PORT: z.coerce.number().int().positive().default(5432),
    DB_USER: optionalText,
    DB_PASSWORD: z.string().optional(),
    DB_NAME: optionalText,
    DB_SSL: booleanString,

    JWT_SECRET: z
      .string()
      .min(32, 'JWT_SECRET debe tener al menos 32 caracteres'),
    JWT_EXPIRES_IN: z.string().trim().min(1).default('30d'),
    BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(12).default(10),

    ALLOWED_ORIGINS: z
      .string()
      .default(
        'http://localhost:5173,http://localhost,https://localhost,capacitor://localhost'
      ),
  })
  .refine(
    (data) =>
      Boolean(data.DATABASE_URL) ||
      Boolean(data.DB_HOST && data.DB_USER && data.DB_PASSWORD !== undefined && data.DB_NAME),
    {
      message:
        'Debes definir DATABASE_URL o las variables locales DB_HOST, DB_USER, DB_PASSWORD y DB_NAME',
      path: ['DATABASE_URL'],
    }
  );

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Error en variables de entorno:');
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.') || 'env'}: ${issue.message}`);
  }
  process.exit(1);
}

const allowedOrigins = parsed.data.ALLOWED_ORIGINS.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

module.exports = {
  ...parsed.data,
  allowedOrigins,
  isProduction: parsed.data.NODE_ENV === 'production',
};

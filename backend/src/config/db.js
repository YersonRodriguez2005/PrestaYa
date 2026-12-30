const { Pool } = require('pg');
const env = require('./env');

const shouldUseSsl = (url) => {
  if (env.DB_SSL) return true;
  if (env.isProduction && Boolean(url)) return true;
  if (url && /sslmode=require/i.test(url)) return true;
  return false;
};

const basePoolConfig = {
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
};

const poolConfig = env.DATABASE_URL
  ? {
      ...basePoolConfig,
      connectionString: env.DATABASE_URL,
      ssl: shouldUseSsl(env.DATABASE_URL)
        ? { rejectUnauthorized: false }
        : false,
    }
  : {
      ...basePoolConfig,
      host: env.DB_HOST,
      port: env.DB_PORT,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
      ssl: env.DB_SSL ? { rejectUnauthorized: false } : false,
    };

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('Error inesperado en cliente inactivo de PostgreSQL:', err.message);
});

const query = (text, params) => pool.query(text, params);

const checkDbConnection = async () => {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch (err) {
    console.error('Fallo al verificar conexión PostgreSQL:', err.message);
    return false;
  }
};

module.exports = { pool, query, checkDbConnection };

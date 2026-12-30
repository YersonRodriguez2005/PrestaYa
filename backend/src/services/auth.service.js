const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const env = require('../config/env');
const AppError = require('../utils/AppError');

// Hash dummy en memoria para igualar tiempos de respuesta cuando el correo no existe
let dummyHashPromise = null;
const getDummyHash = () => {
  if (!dummyHashPromise) {
    dummyHashPromise = bcrypt.hash('timing-protection-placeholder', env.BCRYPT_SALT_ROUNDS);
  }
  return dummyHashPromise;
};

const signToken = (usuario) =>
  jwt.sign(
    {
      sub: usuario.id,
      email: usuario.email,
      rol: 'PRESTAMISTA',
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );

const register = async ({ nombre, email, password }) => {
  const existing = await query('SELECT id FROM usuarios WHERE email = $1', [email]);

  if (existing.rowCount > 0) {
    throw new AppError(
      'Ya existe una cuenta registrada con ese correo',
      409,
      'EMAIL_ALREADY_EXISTS'
    );
  }

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);

  const { rows } = await query(
    `INSERT INTO usuarios (nombre, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, nombre, email, creado_en`,
    [nombre, email, passwordHash]
  );

  const usuario = rows[0];
  const token = signToken(usuario);

  return {
    token,
    expiresIn: env.JWT_EXPIRES_IN,
    usuario,
  };
};

const login = async ({ email, password }) => {
  const { rows } = await query(
    `SELECT id, nombre, email, password_hash, creado_en
     FROM usuarios
     WHERE email = $1`,
    [email]
  );

  const row = rows[0];
  const hashToCompare = row ? row.password_hash : await getDummyHash();
  const isPasswordValid = await bcrypt.compare(password, hashToCompare);

  if (!row || !isPasswordValid) {
    throw new AppError(
      'Correo o contraseña incorrectos',
      401,
      'INVALID_CREDENTIALS'
    );
  }

  const usuario = {
    id: row.id,
    nombre: row.nombre,
    email: row.email,
    creado_en: row.creado_en,
  };

  const token = signToken(usuario);

  return {
    token,
    expiresIn: env.JWT_EXPIRES_IN,
    usuario,
  };
};

const getMe = async (userId) => {
  const { rows } = await query(
    `SELECT id, nombre, email, creado_en
     FROM usuarios
     WHERE id = $1`,
    [userId]
  );

  if (rows.length === 0) {
    throw new AppError('Usuario no encontrado', 404, 'USER_NOT_FOUND');
  }

  return rows[0];
};

module.exports = {
  register,
  login,
  getMe,
};

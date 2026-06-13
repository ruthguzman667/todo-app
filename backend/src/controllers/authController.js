/*
 * controllers/authController.js
 *
 * Maneja registro e inicio de sesión.
 *
 * DEFENSA — Password plana en base de datos:
 *   Nunca guardamos la contraseña real. Usamos bcrypt para:
 *   1. Generar un "hash" (cadena irreversible) de la password
 *   2. Comparar en el login sin necesidad de desencriptar
 *
 *   ¿Por qué bcrypt y no SHA256 o MD5?
 *   - bcrypt tiene un "salt" incorporado: aunque dos usuarios
 *     tengan la misma password, sus hashes son distintos.
 *   - Es deliberadamente lento (costFactor): hace que un ataque
 *     de diccionario tarde años en lugar de segundos.
 *   - MD5 y SHA256 son rápidos → un atacante con GPU puede
 *     probar miles de millones de hashes por segundo.
 *
 * DEFENSA — Enumeración de usuarios:
 *   En el login, respondemos siempre el mismo mensaje genérico
 *   "Credenciales inválidas", tanto si el email no existe como
 *   si la password es incorrecta. Si dieramos mensajes distintos,
 *   un atacante podría descubrir qué emails están registrados.
 */

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db/database.js';

const BCRYPT_SALT_ROUNDS = 12;
/*
 * 12 rounds es el balance recomendado hoy (2024):
 * suficientemente lento para atacantes, suficientemente
 * rápido para usuarios legítimos (~300ms por hash).
 */

// ─── REGISTER ────────────────────────────────────────────────
export const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;
    // Los inputs ya fueron validados y sanitizados por el middleware

    // Verificar si el email ya existe
    const existing = db.prepare(
      'SELECT id FROM users WHERE email = ? OR username = ?'
    ).get(email, username);

    if (existing) {
      /*
       * Nota: en un sistema de alta seguridad, aquí también
       * responderíamos genéricamente. Para UX en este take-home,
       * le avisamos al usuario que el email/username está tomado.
       */
      return res.status(409).json({ error: 'Email o username ya registrado' });
    }

    // Hash de la contraseña — NUNCA guardamos el texto plano
    const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    // Insertar con prepared statement (protección SQL injection)
    const result = db.prepare(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)'
    ).run(username, email, hashedPassword);

    // Generar token JWT para que el usuario quede logueado de inmediato
    const token = generateToken({ id: result.lastInsertRowid, email });

    res.status(201).json({
      message: 'Usuario registrado exitosamente',
      token,
      user: { id: result.lastInsertRowid, username, email },
    });
  } catch (err) {
    /*
     * DEFENSA — Information leakage:
     * Nunca enviamos el error real al cliente (puede contener
     * rutas de archivos, nombres de tablas, etc.).
     * Lo logueamos internamente y respondemos genéricamente.
     */
    console.error('[register]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

// ─── LOGIN ───────────────────────────────────────────────────
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Buscar usuario por email (prepared statement)
    const user = db.prepare(
      'SELECT * FROM users WHERE email = ?'
    ).get(email);

    /*
     * DEFENSA — Timing attack + enumeración de usuarios:
     * Si el usuario no existe, igual llamamos a bcrypt.compare()
     * con un hash dummy. Esto hace que el tiempo de respuesta
     * sea el mismo tanto si el email existe como si no.
     * Sin esto, un atacante podría medir los tiempos de respuesta
     * para descubrir qué emails están registrados.
     */
    const dummyHash = '$2a$12$dummy.hash.to.prevent.timing.attacks.xxxxxxxxx';
    const passwordMatch = await bcrypt.compare(
      password,
      user ? user.password : dummyHash
    );

    if (!user || !passwordMatch) {
      // Mismo mensaje para "usuario no existe" y "password incorrecta"
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const token = generateToken({ id: user.id, email: user.email });

    res.json({
      message: 'Login exitoso',
      token,
      user: { id: user.id, username: user.username, email: user.email },
    });
  } catch (err) {
    console.error('[login]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

// ─── HELPER ──────────────────────────────────────────────────
const generateToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '2h',
  });
};

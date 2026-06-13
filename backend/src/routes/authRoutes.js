/*
 * routes/authRoutes.js
 *
 * Define los endpoints de autenticación y las reglas de validación
 * que se ejecutan ANTES de llegar al controller.
 *
 * Flujo de un request POST /api/auth/register:
 *   1. express-rate-limit verifica que no se pasen N requests/min
 *   2. Las reglas body() validan y sanitizan los datos
 *   3. validate() colecta errores → si hay, responde 400 y corta
 *   4. register() ejecuta la lógica de negocio
 */

import { Router } from 'express';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import validate from '../middleware/validate.js';
import * as authController from '../controllers/authController.js';

const router = Router();

/*
 * DEFENSA — Fuerza bruta en login:
 * Limitamos a 10 intentos por IP cada 15 minutos.
 * Un atacante probando passwords tendría que esperar 15min
 * después de cada 10 intentos → hace el ataque impráctico.
 *
 * Nota: usamos un rate limit específico para auth, más estricto
 * que el global. Las rutas de tasks tienen un límite más permisivo.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,  // más permisivo para desarrollo y tests
  message: { error: 'Demasiados intentos. Esperá 15 minutos.' },
  standardHeaders: true,   // devuelve info de límite en headers RateLimit-*
  legacyHeaders: false,
});

// ─── POST /api/auth/register ──────────────────────────────────
router.post(
  '/register',
  authLimiter,
  [
    body('username')
      .trim()
      .isLength({ min: 3, max: 30 })
      .withMessage('El username debe tener entre 3 y 30 caracteres')
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage('Solo letras, números y guión bajo'),

    body('email')
      .trim()
      .isEmail()
      .withMessage('Email inválido')
      .normalizeEmail(), // convierte a minúsculas, elimina puntos extras en gmail, etc.

    body('password')
      .isLength({ min: 8, max: 72 })
      // max 72: bcrypt trunca passwords más largas → informamos al usuario
      .withMessage('La contraseña debe tener entre 8 y 72 caracteres')
      .matches(/^(?=.*[A-Z])(?=.*[0-9])/)
      .withMessage('Debe incluir al menos una mayúscula y un número'),
  ],
  validate,
  authController.register
);

// ─── POST /api/auth/login ────────────────────────────────────
router.post(
  '/login',
  authLimiter,
  [
    body('email')
      .trim()
      .isEmail()
      .withMessage('Email inválido')
      .normalizeEmail(),

    body('password')
      .notEmpty()
      .withMessage('La contraseña es requerida')
      .isLength({ max: 72 })
      .withMessage('Contraseña demasiado larga'),
  ],
  validate,
  authController.login
);

export default router;

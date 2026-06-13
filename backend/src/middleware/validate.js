/*
 * middleware/validate.js
 *
 * Este middleware se usa junto con express-validator para dos cosas:
 *   1. Definir las reglas de validación en cada ruta
 *   2. Colectar los errores y devolver una respuesta clara si algo falla
 *
 * DEFENSA — XSS (Cross-Site Scripting) y datos maliciosos:
 *   Sin validación, un usuario podría enviar:
 *   - título: "<script>alert('hackeado')</script>"
 *   - email: "no-es-un-email"
 *   - password: "" (vacía)
 *
 *   Con express-validator:
 *   - .trim() elimina espacios extras
 *   - .escape() convierte < > " ' en entidades HTML (& lt; etc.)
 *     Esto hace que aunque el texto llegue a la UI, el browser
 *     lo muestre como texto, no lo ejecute como código.
 *   - .isEmail() rechaza valores que no son emails válidos
 *   - .isLength() pone límites mínimos y máximos
 */

import { validationResult } from 'express-validator';

/*
 * validate: middleware que revisa si hay errores de validación.
 * Se coloca DESPUÉS de las reglas de express-validator en la ruta.
 *
 * Ejemplo de uso en una ruta:
 *   router.post('/login',
 *     [body('email').isEmail(), body('password').notEmpty()],
 *     validate,           ← este middleware
 *     authController.login
 *   )
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    /*
     * Devolvemos todos los errores juntos para que el frontend
     * pueda mostrarlos todos al mismo tiempo (mejor UX).
     * Mapeamos para dar solo la información necesaria, sin
     * exponer detalles internos del servidor.
     */
    return res.status(400).json({
      error: 'Datos inválidos',
      details: errors.array().map(e => ({
        field: e.path,
        message: e.msg,
      })),
    });
  }

  next();
};

export default validate;

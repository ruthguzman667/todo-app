/*
 * middleware/auth.js
 *
 * Este middleware se ejecuta ANTES de cualquier controller que
 * requiera autenticación. Su único trabajo es verificar que el
 * request viene de un usuario legítimo con un token válido.
 *
 * FLUJO:
 *   Request → [auth middleware] → [controller] → Response
 *                  ↓ si falla
 *              401 Unauthorized
 *
 * DEFENSA — Token robado / sesión inválida:
 *   - El token expira en 2h (configurable en .env).
 *     Si alguien roba el token, tiene una ventana corta.
 *   - jwt.verify() comprueba la FIRMA criptográfica.
 *     Sin el JWT_SECRET, nadie puede fabricar un token válido.
 *   - El token viaja en el header Authorization, no en la URL
 *     (los headers no quedan en logs de servidor ni historial del browser).
 */

import jwt from 'jsonwebtoken';

const auth = (req, res, next) => {
  // El token viene en el header así:
  // Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // tomamos solo el token, sin "Bearer"

  if (!token) {
    return res.status(401).json({ error: 'Token requerido' });
  }

  try {
    /*
     * jwt.verify() hace tres cosas:
     *   1. Decodifica el token (base64)
     *   2. Verifica la firma con JWT_SECRET
     *   3. Verifica que no haya expirado
     *
     * Si cualquiera de las tres falla, lanza una excepción.
     */
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    /*
     * Adjuntamos el payload al objeto request para que el controller
     * siguiente sepa quién es el usuario sin consultar la base de datos.
     * El payload contiene: { id, email, iat, exp }
     */
    req.user = decoded;

    next(); // todo OK, pasamos al siguiente middleware o controller
  } catch (err) {
    /*
     * IMPORTANTE: No revelamos el detalle del error al cliente.
     * No queremos decirle a un atacante si el token está expirado,
     * mal firmado, o malformado. Siempre respondemos lo mismo: 403.
     */
    return res.status(403).json({ error: 'Token inválido o expirado' });
  }
};

export default auth;

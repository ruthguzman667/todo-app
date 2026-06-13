/*
 * context/AuthContext.jsx
 *
 * Context de React: permite que CUALQUIER componente de la app
 * sepa si hay un usuario logueado, sin pasar props manualmente.
 *
 * ¿Qué guarda?
 *   - user: { id, username, email } o null
 *   - token: el JWT para hacer requests al backend
 *
 * ¿Dónde se persiste?
 *   - localStorage: sobrevive al cerrar el browser
 *   - Si el token expira (2h), el backend responde 403
 *     y el componente que hizo el request llama a logout()
 *
 * ¿Por qué localStorage y no cookies?
 *   Para este take-home es la opción más simple y transparente.
 *   En producción se prefieren cookies httpOnly (más seguras contra XSS),
 *   pero requieren más configuración de servidor.
 *   Esta decisión se documenta en el README.
 */

import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    // Al cargar la app, intentamos recuperar la sesión guardada
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() =>
    localStorage.getItem('token') || null
  );

  const login = (userData, jwtToken) => {
    setUser(userData);
    setToken(jwtToken);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', jwtToken);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// Hook personalizado para usar el context más fácilmente
// En lugar de: const { user } = useContext(AuthContext)
// Usamos:       const { user } = useAuth()
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
};

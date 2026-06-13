/*
 * api/auth.js
 *
 * Todas las llamadas HTTP relacionadas a autenticación.
 * Centralizamos acá para que si cambia la URL del backend,
 * solo lo cambiamos en UN lugar.
 */

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const request = async (endpoint, options = {}) => {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error del servidor');
  return data;
};

export const registerUser = (username, email, password) =>
  request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, email, password }),
  });

export const loginUser = (email, password) =>
  request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

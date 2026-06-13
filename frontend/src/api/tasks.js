/*
 * api/tasks.js
 *
 * Todas las llamadas HTTP de tareas.
 * Cada función recibe el token JWT y lo manda en el header
 * Authorization: Bearer <token>
 *
 * El backend verifica ese token antes de ejecutar cualquier acción.
 */

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// Helper con autenticación — agrega el token a cada request
const authRequest = async (endpoint, token, options = {}) => {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error del servidor');
  return data;
};

export const getTasks = (token, page = 1, filter = 'all') =>
  authRequest(`/api/tasks?page=${page}&filter=${filter}`, token);

export const createTask = (token, task) =>
  authRequest('/api/tasks', token, {
    method: 'POST',
    body: JSON.stringify(task),
  });

export const updateTask = (token, id, changes) =>
  authRequest(`/api/tasks/${id}`, token, {
    method: 'PUT',
    body: JSON.stringify(changes),
  });

export const toggleTask = (token, id) =>
  authRequest(`/api/tasks/${id}/toggle`, token, { method: 'PATCH' });

export const deleteTask = (token, id) =>
  authRequest(`/api/tasks/${id}`, token, { method: 'DELETE' });

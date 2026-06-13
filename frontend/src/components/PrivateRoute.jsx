/*
 * components/PrivateRoute.jsx
 *
 * Componente guardián: si el usuario NO está logueado,
 * lo redirige a /login automáticamente.
 *
 * Se usa en App.jsx para proteger la ruta /tasks:
 *   <Route path="/tasks" element={<PrivateRoute><TasksPage /></PrivateRoute>} />
 *
 * Sin esto, cualquiera podría entrar a /tasks escribiendo la URL.
 */

import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PrivateRoute = ({ children }) => {
  const { token } = useAuth();
  return token ? children : <Navigate to="/login" replace />;
};

export default PrivateRoute;

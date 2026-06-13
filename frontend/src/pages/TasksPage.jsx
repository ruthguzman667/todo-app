/*
 * pages/TasksPage.jsx
 *
 * Página principal de tareas. Evolución del App.jsx original:
 *   - Ahora las tareas viven en el BACKEND (no localStorage)
 *   - Agrega descripción y fecha de vencimiento
 *   - Paginación real
 *   - Botón de logout
 *
 * Si el token expiró y el backend devuelve 403, hacemos logout
 * automático y redirigimos a login.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import * as tasksApi from '../api/tasks';

const TasksPage = () => {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Estado del formulario de nueva tarea
  const [form, setForm] = useState({ title: '', description: '', due_date: '' });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Estado de edición
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ title: '', description: '', due_date: '' });
  const editTitleRef = useRef(null);

  // ─── Cargar tareas ───────────────────────────────────────
  const loadTasks = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const data = await tasksApi.getTasks(token, page, filter);
      setTasks(data.tasks);
      setPagination(data.pagination);
    } catch (err) {
      if (err.message.includes('inválido') || err.message.includes('expirado')) {
        logout();
        navigate('/login');
      } else {
        setError('No se pudieron cargar las tareas');
      }
    } finally {
      setLoading(false);
    }
  }, [token, filter, logout, navigate]);

  useEffect(() => {
    loadTasks(1);
  }, [filter]); // recarga cuando cambia el filtro

  // ─── Crear tarea ─────────────────────────────────────────
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setFormError('El título es requerido');
    setFormError('');
    setSubmitting(true);
    try {
      await tasksApi.createTask(token, form);
      setForm({ title: '', description: '', due_date: '' });
      loadTasks(1);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Toggle completada ───────────────────────────────────
  const handleToggle = async (id) => {
    try {
      const updated = await tasksApi.toggleTask(token, id);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    } catch (err) {
      setError(err.message);
    }
  };

  // ─── Eliminar ────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar esta tarea?')) return;
    try {
      await tasksApi.deleteTask(token, id);
      loadTasks(pagination.page);
    } catch (err) {
      setError(err.message);
    }
  };

  // ─── Editar ──────────────────────────────────────────────
  const startEdit = (task) => {
    setEditingId(task.id);
    setEditForm({
      title: task.title,
      description: task.description || '',
      due_date: task.due_date ? task.due_date.split('T')[0] : '',
    });
  };

  const saveEdit = async (id) => {
    // Leemos del ref (DOM real) para capturar lo que Cypress escribió,
    // ya que en inputs controlados React puede pisar el onChange de Cypress.
    const titleFromRef = (editTitleRef.current?.value ?? '').trim();
    const titleToSave = titleFromRef || editForm.title.trim();
    if (!titleToSave) return;
    const formToSave = { ...editForm, title: titleToSave };
    try {
      const updated = await tasksApi.updateTask(token, id, formToSave);
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      setEditingId(null);
    } catch (err) {
      setError(err.message);
    }
  };

  // ─── Logout ──────────────────────────────────────────────
  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // ─── Render ──────────────────────────────────────────────
  return (
    <div className="tasks-container">

      {/* HEADER */}
      <header className="tasks-header">
        <h1>Lista de Tareas 📝</h1>
        <div className="header-right">
          <span className="welcome-text">Hola, {user?.username}</span>
          <button className="btn-logout" onClick={handleLogout}>Salir</button>
        </div>
      </header>

      {/* FORMULARIO NUEVA TAREA */}
      <form className="task-form" onSubmit={handleCreate}>
        <div className="form-row">
          <input
            type="text"
            placeholder="Título de la tarea *"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            maxLength={200}
          />
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? '...' : 'Agregar'}
          </button>
        </div>
        <div className="form-row">
          <input
            type="text"
            placeholder="Descripción (opcional)"
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            maxLength={1000}
          />
          <input
            type="date"
            value={form.due_date}
            onChange={(e) => setForm((p) => ({ ...p, due_date: e.target.value }))}
          />
        </div>
        {formError && <p className="field-error">{formError}</p>}
      </form>

      {/* FILTROS */}
      <div className="filters">
        {['all', 'pending', 'completed'].map((f) => (
          <button
            key={f}
            className={`filter-btn ${filter === f ? 'active' : ''}`}
            onClick={() => setFilter(f)}
          >
            {f === 'all' ? 'Todas' : f === 'pending' ? 'Pendientes' : 'Completadas'}
            {f === 'pending' && pagination.total > 0 && ''}
          </button>
        ))}
        <span className="task-count">{pagination.total} tarea{pagination.total !== 1 ? 's' : ''}</span>
      </div>

      {/* ERROR GLOBAL */}
      {error && <div className="error-banner">{error}</div>}

      {/* LISTA */}
      {loading ? (
        <p className="loading-text">Cargando tareas...</p>
      ) : tasks.length === 0 ? (
        <p className="empty-text">No hay tareas{filter !== 'all' ? ` ${filter === 'pending' ? 'pendientes' : 'completadas'}` : ''}</p>
      ) : (
        <ul className="task-list">
          {tasks.map((task) => (
            <li key={task.id} className={`task-item ${task.completed ? 'completed' : ''}`}>

              {editingId === task.id ? (
                // MODO EDICIÓN
                <div className="edit-form">
                  <input
                    type="text"
                    ref={editTitleRef}
                    key={`edit-title-${editingId}`}
                    defaultValue={editForm.title}
                    data-testid="edit-title"
                    onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="Título"
                    maxLength={200}
                  />
                  <input
                    type="text"
                    value={editForm.description}
                    onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Descripción"
                    maxLength={1000}
                  />
                  <input
                    type="date"
                    value={editForm.due_date}
                    onChange={(e) => setEditForm((p) => ({ ...p, due_date: e.target.value }))}
                  />
                  <div className="edit-actions">
                    <button className="btn-save" onClick={() => saveEdit(task.id)}>💾 Guardar</button>
                    <button className="btn-cancel" onClick={() => setEditingId(null)}>Cancelar</button>
                  </div>
                </div>
              ) : (
                // MODO VISTA
                <>
                  <div className="task-info">
                    <span className={`task-title ${task.completed ? 'strikethrough' : ''}`}>
                      {task.title}
                    </span>
                    {task.description && (
                      <span className="task-description">{task.description}</span>
                    )}
                    {task.due_date && (
                      <span className={`task-due ${new Date(task.due_date) < new Date() && !task.completed ? 'overdue' : ''}`}>
                        📅 {new Date(task.due_date).toLocaleDateString('es-AR')}
                      </span>
                    )}
                  </div>
                  <div className="task-actions">
                    <button
                      aria-label="Marcar completada"
                      onClick={() => handleToggle(task.id)}
                      title={task.completed ? 'Marcar pendiente' : 'Marcar completada'}
                    >
                      {task.completed ? '↩️' : '✅'}
                    </button>
                    <button aria-label="Editar tarea" onClick={() => startEdit(task)}>✏️</button>
                    <button aria-label="Eliminar tarea" onClick={() => handleDelete(task.id)}>🗑️</button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* PAGINACIÓN */}
      {pagination.totalPages > 1 && (
        <div className="pagination">
          <button
            disabled={pagination.page === 1}
            onClick={() => loadTasks(pagination.page - 1)}
          >
            ← Anterior
          </button>
          <span>{pagination.page} / {pagination.totalPages}</span>
          <button
            disabled={pagination.page === pagination.totalPages}
            onClick={() => loadTasks(pagination.page + 1)}
          >
            Siguiente →
          </button>
        </div>
      )}

    </div>
  );
};

export default TasksPage;

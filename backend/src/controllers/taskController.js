import db from '../db/database.js';

const PAGE_SIZE = 10;

const toDateString = (val) => {
  if (!val) return null;
  if (typeof val === 'string') return val.split('T')[0];
  if (val instanceof Date) return val.toISOString().split('T')[0];
  return null;
};

export const getTasks = (req, res) => {
  try {
    const userId = req.user.id;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const filter = req.query.filter || 'all';

    let whereCompleted = '';
    if (filter === 'completed') whereCompleted = 'AND completed = 1';
    if (filter === 'pending')   whereCompleted = 'AND completed = 0';

    const offset = (page - 1) * PAGE_SIZE;

    const countRow = db.prepare(`
      SELECT COUNT(*) as count FROM tasks
      WHERE user_id = ? ${whereCompleted}
    `).get(userId);

    const total = countRow ? countRow.count : 0;

    const tasks = db.prepare(`
      SELECT id, title, description, due_date, completed, created_at, updated_at
      FROM tasks WHERE user_id = ? ${whereCompleted}
      ORDER BY created_at DESC LIMIT ? OFFSET ?
    `).all(userId, PAGE_SIZE, offset);

    res.json({
      tasks: tasks.map(t => ({ ...t, completed: Boolean(t.completed) })),
      pagination: {
        total,
        page,
        pageSize: PAGE_SIZE,
        totalPages: Math.ceil(total / PAGE_SIZE),
      },
    });
  } catch (err) {
    console.error('[getTasks]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const createTask = (req, res) => {
  try {
    const userId = req.user.id;
    const { title, description, due_date } = req.body;

    db.prepare(`
      INSERT INTO tasks (user_id, title, description, due_date)
      VALUES (?, ?, ?, ?)
    `).run(userId, title, description || '', toDateString(due_date));

    const newTask = db.prepare(`
      SELECT * FROM tasks
      WHERE user_id = ? AND title = ?
      ORDER BY id DESC LIMIT 1
    `).get(userId, title);

    if (!newTask) {
      return res.status(500).json({ error: 'Error al crear la tarea' });
    }

    res.status(201).json({ ...newTask, completed: Boolean(newTask.completed) });
  } catch (err) {
    console.error('[createTask]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const updateTask = (req, res) => {
  try {
    const userId = req.user.id;
    const taskId = parseInt(req.params.id);
    const { title, description, due_date, completed } = req.body;

    // Verificamos que la tarea existe y pertenece al usuario
    const existing = db.prepare(
      'SELECT id FROM tasks WHERE id = ? AND user_id = ?'
    ).get(taskId, userId);

    if (!existing) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }

    db.prepare(`
      UPDATE tasks
      SET
        title       = COALESCE(?, title),
        description = COALESCE(?, description),
        due_date    = COALESCE(?, due_date),
        completed   = COALESCE(?, completed),
        updated_at  = datetime('now')
      WHERE id = ? AND user_id = ?
    `).run(
      title ?? null,
      description ?? null,
      toDateString(due_date),
      completed != null ? (completed ? 1 : 0) : null,
      taskId,
      userId
    );

    const updated = db.prepare(
      'SELECT * FROM tasks WHERE id = ? AND user_id = ?'
    ).get(taskId, userId);

    res.json({ ...updated, completed: Boolean(updated.completed) });
  } catch (err) {
    console.error('[updateTask]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const deleteTask = (req, res) => {
  try {
    const userId = req.user.id;
    const taskId = parseInt(req.params.id);

    // Verificamos que existe y pertenece al usuario ANTES de borrar
    const task = db.prepare(
      'SELECT id FROM tasks WHERE id = ? AND user_id = ?'
    ).get(taskId, userId);

    if (!task) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }

    db.prepare(
      'DELETE FROM tasks WHERE id = ? AND user_id = ?'
    ).run(taskId, userId);

    res.json({ message: 'Tarea eliminada' });
  } catch (err) {
    console.error('[deleteTask]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const toggleTask = (req, res) => {
  try {
    const userId = req.user.id;
    const taskId = parseInt(req.params.id);

    const task = db.prepare(
      'SELECT * FROM tasks WHERE id = ? AND user_id = ?'
    ).get(taskId, userId);

    if (!task) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }

    const newCompleted = task.completed ? 0 : 1;

    db.prepare(
      "UPDATE tasks SET completed = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?"
    ).run(newCompleted, taskId, userId);

    res.json({ ...task, completed: Boolean(newCompleted) });
  } catch (err) {
    console.error('[toggleTask]', err);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

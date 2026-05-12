const express = require('express');
const { getDB } = require('../db/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

function isMember(db, projectId, userId) {
  return !!db.prepare('SELECT id FROM project_members WHERE project_id = ? AND user_id = ?').get(projectId, userId);
}
function isAdmin(db, projectId, userId) {
  const m = db.prepare('SELECT role FROM project_members WHERE project_id = ? AND user_id = ?').get(projectId, userId);
  return m && m.role === 'admin';
}

// GET /api/tasks?project_id=x  - get tasks for a project
router.get('/', (req, res) => {
  const { project_id, assignee_id, status } = req.query;
  const db = getDB();

  if (project_id) {
    if (!isMember(db, project_id, req.user.id)) {
      return res.status(403).json({ error: 'Access denied' });
    }
    let query = `
      SELECT t.*, 
        u1.name as assignee_name, u1.avatar_color as assignee_color,
        u2.name as creator_name
      FROM tasks t
      LEFT JOIN users u1 ON t.assignee_id = u1.id
      JOIN users u2 ON t.created_by = u2.id
      WHERE t.project_id = ?
    `;
    const params = [project_id];
    if (status) { query += ' AND t.status = ?'; params.push(status); }
    query += ' ORDER BY t.created_at DESC';

    const tasks = db.prepare(query).all(...params);
    return res.json(tasks);
  }

  // Return all tasks assigned to current user
  const tasks = db.prepare(`
    SELECT t.*, 
      u1.name as assignee_name, u1.avatar_color as assignee_color,
      u2.name as creator_name,
      p.name as project_name, p.color as project_color
    FROM tasks t
    LEFT JOIN users u1 ON t.assignee_id = u1.id
    JOIN users u2 ON t.created_by = u2.id
    JOIN projects p ON t.project_id = p.id
    JOIN project_members pm ON t.project_id = pm.project_id AND pm.user_id = ?
    ORDER BY t.due_date ASC, t.created_at DESC
  `).all(req.user.id);
  res.json(tasks);
});

// POST /api/tasks - create task
router.post('/', (req, res) => {
  const { title, description, project_id, assignee_id, status, priority, due_date } = req.body;

  if (!title || !project_id) {
    return res.status(400).json({ error: 'Title and project_id required' });
  }

  const db = getDB();
  if (!isMember(db, project_id, req.user.id)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const validStatuses = ['todo', 'in_progress', 'done'];
  const validPriorities = ['low', 'medium', 'high'];

  const result = db.prepare(`
    INSERT INTO tasks (title, description, project_id, assignee_id, created_by, status, priority, due_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    title,
    description || null,
    project_id,
    assignee_id || null,
    req.user.id,
    validStatuses.includes(status) ? status : 'todo',
    validPriorities.includes(priority) ? priority : 'medium',
    due_date || null
  );

  const task = db.prepare(`
    SELECT t.*, 
      u1.name as assignee_name, u1.avatar_color as assignee_color,
      u2.name as creator_name
    FROM tasks t
    LEFT JOIN users u1 ON t.assignee_id = u1.id
    JOIN users u2 ON t.created_by = u2.id
    WHERE t.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json(task);
});

// PUT /api/tasks/:id - update task
router.put('/:id', (req, res) => {
  const db = getDB();
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  if (!isMember(db, task.project_id, req.user.id)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const { title, description, assignee_id, status, priority, due_date } = req.body;

  db.prepare(`
    UPDATE tasks SET
      title = COALESCE(?, title),
      description = COALESCE(?, description),
      assignee_id = ?,
      status = COALESCE(?, status),
      priority = COALESCE(?, priority),
      due_date = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    title || null,
    description !== undefined ? description : null,
    assignee_id !== undefined ? assignee_id : task.assignee_id,
    status || null,
    priority || null,
    due_date !== undefined ? due_date : task.due_date,
    req.params.id
  );

  const updated = db.prepare(`
    SELECT t.*, 
      u1.name as assignee_name, u1.avatar_color as assignee_color,
      u2.name as creator_name
    FROM tasks t
    LEFT JOIN users u1 ON t.assignee_id = u1.id
    JOIN users u2 ON t.created_by = u2.id
    WHERE t.id = ?
  `).get(req.params.id);

  res.json(updated);
});

// DELETE /api/tasks/:id
router.delete('/:id', (req, res) => {
  const db = getDB();
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  // Only admin or task creator can delete
  const canDelete = task.created_by === req.user.id || isAdmin(db, task.project_id, req.user.id);
  if (!canDelete) return res.status(403).json({ error: 'Access denied' });

  db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  res.json({ message: 'Task deleted' });
});

// GET /api/tasks/dashboard - dashboard stats for current user
router.get('/dashboard', (req, res) => {
  const db = getDB();
  const userId = req.user.id;

  const stats = {
    total: db.prepare(`
      SELECT COUNT(*) as count FROM tasks t
      JOIN project_members pm ON t.project_id = pm.project_id AND pm.user_id = ?
    `).get(userId).count,
    todo: db.prepare(`
      SELECT COUNT(*) as count FROM tasks t
      JOIN project_members pm ON t.project_id = pm.project_id AND pm.user_id = ?
      WHERE t.status = 'todo'
    `).get(userId).count,
    in_progress: db.prepare(`
      SELECT COUNT(*) as count FROM tasks t
      JOIN project_members pm ON t.project_id = pm.project_id AND pm.user_id = ?
      WHERE t.status = 'in_progress'
    `).get(userId).count,
    done: db.prepare(`
      SELECT COUNT(*) as count FROM tasks t
      JOIN project_members pm ON t.project_id = pm.project_id AND pm.user_id = ?
      WHERE t.status = 'done'
    `).get(userId).count,
    overdue: db.prepare(`
      SELECT COUNT(*) as count FROM tasks t
      JOIN project_members pm ON t.project_id = pm.project_id AND pm.user_id = ?
      WHERE t.due_date < date('now') AND t.status != 'done' AND t.due_date IS NOT NULL
    `).get(userId).count,
    assigned_to_me: db.prepare(`
      SELECT COUNT(*) as count FROM tasks WHERE assignee_id = ? AND status != 'done'
    `).get(userId).count,
  };

  const recentTasks = db.prepare(`
    SELECT t.*, p.name as project_name, p.color as project_color,
      u.name as assignee_name
    FROM tasks t
    JOIN projects p ON t.project_id = p.id
    JOIN project_members pm ON t.project_id = pm.project_id AND pm.user_id = ?
    LEFT JOIN users u ON t.assignee_id = u.id
    WHERE t.status != 'done'
    ORDER BY 
      CASE WHEN t.due_date < date('now') AND t.due_date IS NOT NULL THEN 0 ELSE 1 END,
      t.due_date ASC NULLS LAST,
      t.created_at DESC
    LIMIT 10
  `).all(userId);

  res.json({ stats, recentTasks });
});

module.exports = router;

import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { tasks as tasksAPI } from '../api';

function isOverdue(due) {
  if (!due) return false;
  return new Date(due) < new Date(new Date().toDateString());
}

function formatDate(d) {
  if (!d) return null;
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function MyTasks() {
  const [taskList, setTaskList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    tasksAPI.list().then(setTaskList).finally(() => setLoading(false));
  }, []);

  const filtered = taskList.filter(t => {
    if (filter === 'overdue') return isOverdue(t.due_date) && t.status !== 'done';
    if (filter === 'mine') return true; // All are mine already
    if (filter === 'todo') return t.status === 'todo';
    if (filter === 'in_progress') return t.status === 'in_progress';
    if (filter === 'done') return t.status === 'done';
    return true;
  });

  const handleStatusChange = async (taskId, currentStatus) => {
    const next = currentStatus === 'todo' ? 'in_progress' : currentStatus === 'in_progress' ? 'done' : 'todo';
    const updated = await tasksAPI.update(taskId, { status: next });
    setTaskList(prev => prev.map(t => t.id === taskId ? { ...t, ...updated } : t));
  };

  return (
    <Layout
      title="My Tasks"
      subtitle="All tasks across your projects"
    >
      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20, marginTop: 8 }}>
        {[
          { key: 'all', label: `All (${taskList.length})` },
          { key: 'todo', label: `To Do (${taskList.filter(t => t.status === 'todo').length})` },
          { key: 'in_progress', label: `In Progress (${taskList.filter(t => t.status === 'in_progress').length})` },
          { key: 'done', label: `Done (${taskList.filter(t => t.status === 'done').length})` },
          { key: 'overdue', label: `⚠ Overdue (${taskList.filter(t => isOverdue(t.due_date) && t.status !== 'done').length})` },
        ].map(f => (
          <button
            key={f.key}
            className={`btn ${filter === f.key ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="page-loader"><div className="spinner"></div></div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">✅</div>
          <div className="empty-title">No tasks found</div>
          <div className="empty-text">
            {filter === 'overdue' ? 'Great — no overdue tasks!' : 'No tasks match this filter.'}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filtered.map(task => (
            <div key={task.id} className="card card-padding" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <button
                onClick={() => handleStatusChange(task.id, task.status)}
                style={{
                  width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
                  border: `2px solid ${task.status === 'done' ? 'var(--green)' : task.status === 'in_progress' ? 'var(--amber)' : 'var(--border-strong)'}`,
                  background: task.status === 'done' ? 'var(--green)' : 'transparent',
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'white', fontSize: 12, transition: 'all 0.2s'
                }}
              >
                {task.status === 'done' ? '✓' : task.status === 'in_progress' ? '◐' : ''}
              </button>

              <div style={{
                width: 4, height: 36, borderRadius: 2, flexShrink: 0,
                background: task.priority === 'high' ? 'var(--red)' : task.priority === 'medium' ? 'var(--amber)' : 'var(--green)'
              }} />

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 14, fontWeight: 600, marginBottom: 4,
                  textDecoration: task.status === 'done' ? 'line-through' : 'none',
                  color: task.status === 'done' ? 'var(--text-muted)' : 'var(--text-primary)'
                }}>{task.title}</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', fontSize: 12 }}>
                  <span style={{
                    padding: '2px 8px', borderRadius: 'var(--radius-full)',
                    background: `${task.project_color}20`, color: task.project_color, fontWeight: 600, fontSize: 11
                  }}>{task.project_name}</span>
                  <span className={`badge badge-${task.status}`}>{task.status.replace('_', ' ')}</span>
                  {task.due_date && (
                    <span className={`task-due ${isOverdue(task.due_date) && task.status !== 'done' ? 'overdue' : 'normal'}`}>
                      📅 {formatDate(task.due_date)}{isOverdue(task.due_date) && task.status !== 'done' ? ' · Overdue' : ''}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { tasks as tasksAPI, projects as projectsAPI } from '../api';
import { useAuth } from '../contexts/AuthContext';

function isOverdue(dueDate) {
  if (!dueDate) return false;
  return new Date(dueDate) < new Date(new Date().toDateString());
}

function formatDate(date) {
  if (!date) return null;
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([tasksAPI.dashboard(), projectsAPI.list()])
      .then(([dash, projs]) => {
        setData(dash);
        setProjects(projs.slice(0, 4));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <Layout title="Dashboard">
      <div className="page-loader"><div className="spinner"></div></div>
    </Layout>
  );

  const { stats, recentTasks } = data;

  const statCards = [
    { label: 'Total Tasks', value: stats.total, icon: '📋', color: '#5B5FFA' },
    { label: 'In Progress', value: stats.in_progress, icon: '⚡', color: '#F59E0B' },
    { label: 'Completed', value: stats.done, icon: '✅', color: '#10B981' },
    { label: 'Overdue', value: stats.overdue, icon: '🔴', color: '#EF4444' },
    { label: 'My Tasks', value: stats.assigned_to_me, icon: '👤', color: '#8B5CF6' },
    { label: 'Projects', value: projects.length, icon: '📁', color: '#06B6D4' },
  ];

  return (
    <Layout
      title={`Good ${getTimeOfDay()}, ${user?.name?.split(' ')[0]} 👋`}
      subtitle="Here's what's happening in your workspace today."
    >
      {/* Stats */}
      <div className="stats-grid">
        {statCards.map((s) => (
          <div key={s.label} className="stat-card" style={{ '--card-accent': s.color }}>
            <div className="stat-icon">{s.icon}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        {/* Recent Tasks */}
        <div>
          <div className="section-header mt-6">
            <h2 className="section-title">Priority Tasks</h2>
            <Link to="/my-tasks" className="btn btn-ghost btn-sm">View all →</Link>
          </div>

          {recentTasks.length === 0 ? (
            <div className="empty-state card" style={{ padding: '32px' }}>
              <div className="empty-icon">🎉</div>
              <div className="empty-title">All caught up!</div>
              <div className="empty-text">No pending tasks right now.</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {recentTasks.map(task => (
                <div key={task.id} className="card card-padding" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{
                    width: 4, height: 48, borderRadius: 2, flexShrink: 0,
                    background: task.priority === 'high' ? 'var(--red)' :
                      task.priority === 'medium' ? 'var(--amber)' : 'var(--green)'
                  }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{task.title}</div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <span style={{
                        fontSize: 11, padding: '2px 8px', borderRadius: 'var(--radius-full)',
                        background: `${task.project_color}20`, color: task.project_color, fontWeight: 600
                      }}>{task.project_name}</span>
                      {task.due_date && (
                        <span className={`task-due ${isOverdue(task.due_date) ? 'overdue' : 'normal'}`}>
                          📅 {formatDate(task.due_date)}{isOverdue(task.due_date) ? ' · Overdue' : ''}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className={`badge badge-${task.status}`}>
                    {task.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Projects */}
        <div>
          <div className="section-header mt-6">
            <h2 className="section-title">Active Projects</h2>
            <Link to="/projects" className="btn btn-ghost btn-sm">View all →</Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {projects.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📁</div>
                <div className="empty-title">No projects yet</div>
              </div>
            ) : projects.map(project => {
              const pct = project.task_count > 0 ? Math.round((project.done_count / project.task_count) * 100) : 0;
              return (
                <Link key={project.id} to={`/projects/${project.id}`} className="card card-hover" style={{ padding: '14px 16px', display: 'block' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: project.color, flexShrink: 0 }} />
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700, flex: 1 }}>{project.name}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>{pct}%</span>
                  </div>
                  <div className="progress-bar-bg">
                    <div className="progress-bar-fill" style={{ width: `${pct}%`, background: project.color }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 11, color: 'var(--text-muted)' }}>
                    <span>{project.task_count} tasks</span>
                    <span>{project.member_count} members</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </Layout>
  );
}

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

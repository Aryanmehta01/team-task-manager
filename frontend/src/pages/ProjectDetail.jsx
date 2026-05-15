import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import UserSelect from '../components/UserSelect';
import CustomDatePicker from '../components/CustomDatePicker';
import CustomSelect from '../components/CustomSelect';
import { projects as projectsAPI, tasks as tasksAPI, users as usersAPI } from '../api';
import { useAuth } from '../contexts/AuthContext';

const STATUSES = [
  { key: 'todo', label: 'To Do', color: 'var(--text-secondary)' },
  { key: 'in_progress', label: 'In Progress', color: 'var(--amber)' },
  { key: 'done', label: 'Done', color: 'var(--green)' },
];

const PRIORITIES = ['low', 'medium', 'high'];

function getInitials(name) {
  return name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';
}

function isOverdue(due) {
  if (!due) return false;
  return new Date(due) < new Date(new Date().toDateString());
}

function formatDate(d) {
  if (!d) return null;
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [taskList, setTaskList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('board');

  // Task modal
  const [showTask, setShowTask] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskForm, setTaskForm] = useState({ title: '', description: '', assignee_id: '', status: 'todo', priority: 'medium', due_date: '' });
  const [taskSaving, setTaskSaving] = useState(false);
  const [taskSubmitted, setTaskSubmitted] = useState(false);

  // Member modal
  const [showAddMember, setShowAddMember] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [memberRole, setMemberRole] = useState('member');
  const [memberError, setMemberError] = useState('');
  const [addingMember, setAddingMember] = useState(false);

  useEffect(() => {
    Promise.all([projectsAPI.get(id), tasksAPI.list({ project_id: id })])
      .then(([proj, tasks]) => {
        setProject(proj);
        setTaskList(tasks);
      })
      .catch(() => navigate('/projects'))
      .finally(() => setLoading(false));
  }, [id]);

  const isAdmin = project?.user_role === 'admin';

  const openNewTask = () => {
    setEditingTask(null);
    setTaskSubmitted(false);
    setTaskForm({ title: '', description: '', assignee_id: '', status: 'todo', priority: 'medium', due_date: '' });
    setShowTask(true);
  };

  const openEditTask = (task) => {
    setEditingTask(task);
    setTaskSubmitted(false);
    setTaskForm({
      title: task.title,
      description: task.description || '',
      assignee_id: task.assignee_id || '',
      status: task.status,
      priority: task.priority,
      due_date: task.due_date || ''
    });
    setShowTask(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    setTaskSubmitted(true);
    if (!taskForm.title.trim()) return;
    setTaskSaving(true);
    try {
      const payload = {
        ...taskForm,
        project_id: id,
        assignee_id: taskForm.assignee_id || null,
        due_date: taskForm.due_date || null,
      };
      if (editingTask) {
        const updated = await tasksAPI.update(editingTask.id, payload);
        setTaskList(prev => prev.map(t => t.id === editingTask.id ? updated : t));
      } else {
        const created = await tasksAPI.create(payload);
        setTaskList(prev => [created, ...prev]);
      }
      setShowTask(false);
      setTaskSubmitted(false);
    } catch (err) {
      console.error(err);
    } finally {
      setTaskSaving(false);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!confirm('Delete this task?')) return;
    await tasksAPI.delete(taskId);
    setTaskList(prev => prev.filter(t => t.id !== taskId));
  };

  const handleStatusChange = async (taskId, newStatus) => {
    const updated = await tasksAPI.update(taskId, { status: newStatus });
    setTaskList(prev => prev.map(t => t.id === taskId ? updated : t));
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setMemberError('');
    setAddingMember(true);
    try {
      if (!selectedUser) throw new Error('Please select a user');
      const member = await projectsAPI.addMember(id, { email: selectedUser.email, role: memberRole });
      setProject(prev => ({ ...prev, members: [...prev.members, member] }));
      setSelectedUser(null);
      setShowAddMember(false);
    } catch (err) {
      setMemberError(err.message);
    } finally {
      setAddingMember(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!confirm('Remove this member?')) return;
    await projectsAPI.removeMember(id, memberId);
    setProject(prev => ({ ...prev, members: prev.members.filter(m => m.id !== memberId) }));
  };

  const handleDeleteProject = async () => {
    if (!confirm(`Delete project "${project.name}"? This cannot be undone.`)) return;
    await projectsAPI.delete(id);
    navigate('/projects');
  };

  if (loading) return (
    <Layout title="Loading...">
      <div className="page-loader"><div className="spinner"></div></div>
    </Layout>
  );

  const tasksByStatus = STATUSES.reduce((acc, s) => {
    acc[s.key] = taskList.filter(t => t.status === s.key);
    return acc;
  }, {});

  const pct = taskList.length > 0 ? Math.round((tasksByStatus.done.length / taskList.length) * 100) : 0;

  return (
    <Layout
      title={project.name}
      subtitle={project.description || `${taskList.length} tasks · ${project.members?.length} members`}
      actions={
        <div style={{ display: 'flex', gap: 10 }}>
          {isAdmin && (
            <button className="btn btn-danger btn-sm" onClick={handleDeleteProject}>🗑 Delete</button>
          )}
          <button className="btn btn-secondary btn-sm" onClick={() => setActiveTab('members')}>
            👥 {project.members?.length} members
          </button>
          <button className="btn btn-primary" onClick={openNewTask}>+ Add Task</button>
        </div>
      }
    >
      {/* Progress Bar */}
      <div style={{
        background: 'var(--bg-surface)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)', padding: '16px 20px', marginBottom: 24
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
          <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Project Progress</span>
          <span style={{ color: project.color, fontWeight: 700 }}>{pct}% complete</span>
        </div>
        <div className="progress-bar-bg" style={{ height: 6 }}>
          <div className="progress-bar-fill" style={{ width: `${pct}%`, background: project.color }} />
        </div>
        <div style={{ display: 'flex', gap: 20, marginTop: 10, fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
          <span>📋 {tasksByStatus.todo.length} todo</span>
          <span>⚡ {tasksByStatus.in_progress.length} in progress</span>
          <span>✅ {tasksByStatus.done.length} done</span>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ marginBottom: 20 }}>
        <div className="tabs">
          <button className={`tab ${activeTab === 'board' ? 'active' : ''}`} onClick={() => setActiveTab('board')}>📋 Board</button>
          <button className={`tab ${activeTab === 'list' ? 'active' : ''}`} onClick={() => setActiveTab('list')}>☰ List</button>
          <button className={`tab ${activeTab === 'members' ? 'active' : ''}`} onClick={() => setActiveTab('members')}>👥 Members</button>
        </div>
      </div>

      {/* Board View */}
      {activeTab === 'board' && (
        <div className="tasks-board">
          {STATUSES.map(status => (
            <div key={status.key} className="board-column" data-status={status.key}>
              <div className="column-header">
                <span className="column-title">{status.label}</span>
                <span className="column-count">{tasksByStatus[status.key].length}</span>
              </div>
              <div className="column-tasks">
                {tasksByStatus[status.key].length === 0 ? (
                  <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No tasks here
                  </div>
                ) : tasksByStatus[status.key].map(task => (
                  <div key={task.id} className={`task-card priority-${task.priority}`}>
                    <div style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'flex-start' }}>
                      <span className="priority-dot" style={{ marginTop: 4 }} />
                      <div style={{ flex: 1 }}>
                        <div className="task-card-title" style={{ marginBottom: 0 }}>{task.title}</div>
                      </div>
                    </div>
                    {task.description && (
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8, paddingLeft: 16 }}>
                        {task.description.slice(0, 60)}{task.description.length > 60 ? '…' : ''}
                      </div>
                    )}
                    <div className="task-card-meta" style={{ paddingLeft: 16 }}>
                      {task.due_date && (
                        <span className={`task-due ${isOverdue(task.due_date) ? 'overdue' : 'normal'}`}>
                          📅 {formatDate(task.due_date)}
                        </span>
                      )}
                      {task.assignee_name && (
                        <span className="task-assignee">
                          <span style={{ width: 20, height: 20, borderRadius: '50%', background: task.assignee_color || '#5B5FFA', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 700, color: 'white' }}>
                            {getInitials(task.assignee_name)}
                          </span>
                          {task.assignee_name.split(' ')[0]}
                        </span>
                      )}
                    </div>

                    <div className="task-actions">
                      <button className="task-action-btn" onClick={() => openEditTask(task)} title="Edit">✏️</button>
                      <button className="task-action-btn delete" onClick={() => handleDeleteTask(task.id)} title="Delete">🗑</button>
                    </div>
                  </div>
                ))}
                {status.key !== 'done' && (
                  <button
                    onClick={openNewTask}
                    style={{
                      background: 'none', border: '1px dashed var(--border-strong)',
                      borderRadius: 'var(--radius)', padding: '10px', width: '100%',
                      color: 'var(--text-muted)', fontSize: 13, cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={e => e.currentTarget.style.borderColor = 'var(--accent)'}
                    onMouseOut={e => e.currentTarget.style.borderColor = 'var(--border-strong)'}
                  >
                    + Add task
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* List View */}
      {activeTab === 'list' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {taskList.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <div className="empty-title">No tasks yet</div>
              <button className="btn btn-primary" onClick={openNewTask}>+ Add First Task</button>
            </div>
          ) : taskList.map(task => (
            <div key={task.id} className="card card-padding" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              {/* Status toggle */}
              <button
                onClick={() => handleStatusChange(task.id, task.status === 'done' ? 'todo' : task.status === 'todo' ? 'in_progress' : 'done')}
                style={{
                  width: 22, height: 22, borderRadius: '50%',
                  border: `2px solid ${task.status === 'done' ? 'var(--green)' : task.status === 'in_progress' ? 'var(--amber)' : 'var(--border-strong)'}`,
                  background: task.status === 'done' ? 'var(--green)' : 'transparent',
                  cursor: 'pointer', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'white', fontSize: 12, transition: 'all 0.2s'
                }}
              >
                {task.status === 'done' ? '✓' : ''}
              </button>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 14, fontWeight: 600, marginBottom: 3,
                  textDecoration: task.status === 'done' ? 'line-through' : 'none',
                  color: task.status === 'done' ? 'var(--text-muted)' : 'var(--text-primary)'
                }}>{task.title}</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className={`badge badge-${task.status}`}>{task.status.replace('_', ' ')}</span>
                  <span style={{
                    fontSize: 11, padding: '2px 7px', borderRadius: 'var(--radius-full)',
                    background: task.priority === 'high' ? 'var(--red-light)' : task.priority === 'medium' ? 'var(--amber-light)' : 'var(--green-light)',
                    color: task.priority === 'high' ? 'var(--red)' : task.priority === 'medium' ? 'var(--amber)' : 'var(--green)',
                    fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px'
                  }}>{task.priority}</span>
                  {task.assignee_name && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>→ {task.assignee_name}</span>}
                  {task.due_date && (
                    <span className={`task-due ${isOverdue(task.due_date) && task.status !== 'done' ? 'overdue' : 'normal'}`}>
                      📅 {formatDate(task.due_date)}
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn-icon" onClick={() => openEditTask(task)}>✏</button>
                <button className="btn-icon" onClick={() => handleDeleteTask(task.id)}
                  style={{ color: 'var(--red)', borderColor: 'var(--red-light)' }}>🗑</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Members View */}
      {activeTab === 'members' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600 }}>
              {project.members?.length} Members
            </div>
            {isAdmin && (
              <button className="btn btn-primary btn-sm" onClick={() => setShowAddMember(true)}>
                + Add Member
              </button>
            )}
          </div>

          <div className="members-list">
            {project.members?.map(member => (
              <div key={member.id} className="member-row">
                <div className="user-avatar" style={{ background: member.avatar_color, width: 38, height: 38, fontSize: 13 }}>
                  {getInitials(member.name)}
                </div>
                <div className="member-info">
                  <div className="member-name">{member.name} {member.id === user.id && <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(you)</span>}</div>
                  <div className="member-email">{member.email}</div>
                </div>
                <span className={`role-badge role-${member.role}`}>{member.role}</span>
                {isAdmin && member.id !== user.id && (
                  <button className="btn btn-danger btn-sm" onClick={() => handleRemoveMember(member.id)}>Remove</button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Task Modal */}
      <Modal isOpen={showTask} onClose={() => { setShowTask(false); setTaskSubmitted(false); }} title={editingTask ? 'Edit Task' : 'New Task'}>
        <form className="modal-form" onSubmit={handleSaveTask} noValidate>
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              Task title <span style={{ color: 'var(--red)' }}>*</span>
            </label>
            <input
              type="text"
              className={`form-input ${taskSubmitted && !taskForm.title.trim() ? 'error' : ''}`}
              placeholder="What needs to be done?"
              value={taskForm.title}
              onChange={e => {
                setTaskForm({ ...taskForm, title: e.target.value });
                if (taskSubmitted) setTaskSubmitted(false);
              }}
              autoFocus
            />
            {taskSubmitted && !taskForm.title.trim() && (
              <div style={{ color: 'var(--red)', fontSize: 12, marginTop: 4, display: 'flex', gap: 6, alignItems: 'center', fontWeight: 600 }}>
                <span style={{ background: 'var(--red)', color: 'white', width: 14, height: 14, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10 }}>!</span>
                Task title is required.
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-input" placeholder="Add details..."
              value={taskForm.description} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })} rows={2} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Status</label>
              <CustomSelect
                value={taskForm.status}
                onChange={(val) => setTaskForm({ ...taskForm, status: val })}
                options={[
                  { value: 'todo', label: 'To Do', icon: '📋' },
                  { value: 'in_progress', label: 'In Progress', icon: '⚡', color: 'var(--amber)' },
                  { value: 'done', label: 'Done', icon: '✅', color: 'var(--green)' },
                ]}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <CustomSelect
                value={taskForm.priority}
                onChange={(val) => setTaskForm({ ...taskForm, priority: val })}
                options={[
                  { value: 'low', label: 'Low', icon: '🟢', color: 'var(--green)' },
                  { value: 'medium', label: 'Medium', icon: '🟡', color: 'var(--amber)' },
                  { value: 'high', label: 'High', icon: '🔴', color: 'var(--red)' },
                ]}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Assign to</label>
              <CustomSelect
                value={taskForm.assignee_id}
                onChange={(val) => setTaskForm({ ...taskForm, assignee_id: val })}
                placeholder="Unassigned"
                options={[
                  { value: '', label: 'Unassigned', icon: '👤' },
                  ...(project.members?.map(m => ({
                    value: String(m.id),
                    label: m.name,
                    meta: m.role,
                  })) || []),
                ]}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Due date</label>
              <CustomDatePicker 
                value={taskForm.due_date} 
                onChange={(val) => setTaskForm({ ...taskForm, due_date: val })} 
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => setShowTask(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={taskSaving}>
              {taskSaving ? 'Saving...' : editingTask ? '✓ Update Task' : '+ Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Member Modal */}
      <Modal isOpen={showAddMember} onClose={() => { setShowAddMember(false); setMemberError(''); }} title="Add Team Member">
        <form className="modal-form" onSubmit={handleAddMember}>
          {memberError && <div className="auth-error">⚠ {memberError}</div>}

          <div className="form-group">
            <label className="form-label" style={{ fontSize: '12px', letterSpacing: '0.5px' }}>ADD MEMBER</label>
            <UserSelect value={selectedUser} onChange={setSelectedUser} />
          </div>

          <div className="form-group">
            <label className="form-label">Role</label>
            <select className="form-input" value={memberRole} onChange={e => setMemberRole(e.target.value)}>
              <option value="member">Member — can create and edit tasks</option>
              <option value="admin">Admin — full project control</option>
            </select>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => { setShowAddMember(false); setMemberError(''); }}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={addingMember}>
              {addingMember ? 'Adding...' : '+ Add Member'}
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}

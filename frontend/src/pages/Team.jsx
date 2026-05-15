import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { team as teamAPI } from '../api';
import { useAuth } from '../contexts/AuthContext';
import CustomSelect from '../components/CustomSelect';

function getInitials(name) {
  return name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';
}

export default function Team() {
  const { user: currentUser } = useAuth();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [updatingUserId, setUpdatingUserId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchTeam();
  }, []);

  const fetchTeam = async () => {
    try {
      const data = await teamAPI.list();
      setMembers(data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch team members.');
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    setUpdatingUserId(userId);
    try {
      await teamAPI.updateRole(userId, newRole);
      setMembers(prev => prev.map(member => 
        member.id === userId ? { ...member, workspace_role: newRole } : member
      ));
    } catch (err) {
      alert(err.message || 'Failed to update user role.');
    } finally {
      setUpdatingUserId(null);
    }
  };

  const filteredMembers = members.filter(m => {
    const matchesSearch = 
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase());
    
    const matchesRole = roleFilter === 'all' || m.workspace_role === roleFilter;

    return matchesSearch && matchesRole;
  });

  const adminCount = members.filter(m => m.workspace_role === 'admin').length;
  const totalCount = members.length;

  const isAdmin = currentUser?.workspace_role === 'admin';

  return (
    <Layout
      title="Team directory"
      subtitle="Manage who has Admin access in your workspace. Admins can edit projects, teams, and tasks."
      actions={
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'var(--bg-elevated)',
          padding: '6px 12px',
          borderRadius: 'var(--radius)',
          border: '1px solid var(--border)',
          fontSize: '13px',
          fontWeight: '600',
          color: 'var(--text-secondary)'
        }}>
          <span style={{ fontSize: '15px' }}>🛡️</span>
          <span>{adminCount} {adminCount === 1 ? 'admin' : 'admins'}</span>
          <span style={{ color: 'var(--border-strong)' }}>•</span>
          <span>{totalCount} total</span>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Search and Filter Bar */}
        <div className="card" style={{ padding: '16px', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, position: 'relative', minWidth: '250px' }}>
            <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 14, pointerEvents: 'none' }}>🔍</span>
            <input
              type="text"
              className="form-input"
              placeholder="Search by name or email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: 36 }}
            />
          </div>
          <div style={{ minWidth: '160px' }}>
            <CustomSelect
              value={roleFilter}
              onChange={setRoleFilter}
              options={[
                { value: 'all', label: 'All roles' },
                { value: 'admin', label: 'Admins' },
                { value: 'member', label: 'Members' },
              ]}
            />
          </div>
        </div>

        {error && (
          <div className="card" style={{ borderColor: 'var(--red)', color: 'var(--red)', padding: '12px 16px' }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="page-loader">
            <div className="spinner"></div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filteredMembers.length === 0 ? (
              <div className="card" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                No team members found matching your criteria.
              </div>
            ) : (
              filteredMembers.map((member) => {
                const isMe = member.id === currentUser?.id;
                // User can update role only if they are Admin AND it's not themselves
                const canEditRole = isAdmin && !isMe;

                return (
                  <div
                    key={member.id}
                    className="card"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '16px 20px',
                      transition: 'transform var(--transition), box-shadow var(--transition)',
                      flexWrap: 'wrap',
                      gap: '16px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: '200px', flex: 1 }}>
                      {/* Avatar */}
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: '50%',
                          background: member.avatar_color || '#5B5FFA',
                          color: 'white',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '16px',
                          fontWeight: 'bold',
                          fontFamily: 'var(--font-display)',
                          boxShadow: `0 0 12px ${member.avatar_color || '#5B5FFA'}33`
                        }}
                      >
                        {getInitials(member.name)}
                      </div>

                      {/* User Info */}
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '15px' }}>
                            {member.name}
                          </span>
                          {isMe && (
                            <span style={{
                              background: 'var(--accent-light)',
                              color: 'var(--accent)',
                              fontSize: '10px',
                              fontWeight: '700',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              textTransform: 'uppercase'
                            }}>
                              You
                            </span>
                          )}
                          <span style={{
                            background: member.workspace_role === 'admin' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                            color: member.workspace_role === 'admin' ? 'var(--amber)' : 'var(--text-secondary)',
                            fontSize: '10px',
                            fontWeight: '700',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            textTransform: 'uppercase',
                            border: `1px solid ${member.workspace_role === 'admin' ? 'rgba(245, 158, 11, 0.2)' : 'var(--border)'}`
                          }}>
                            {member.workspace_role}
                          </span>
                        </div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px' }}>
                          {member.email}
                        </div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '6px', display: 'flex', gap: '12px' }}>
                          <span>📂 {member.project_count} projects</span>
                          <span>✅ {member.task_count} tasks</span>
                        </div>
                      </div>
                    </div>

                    {/* Role Selector */}
                    <div style={{ width: '180px', display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-end' }}>
                      <div style={{ width: '100%' }}>
                        {updatingUserId === member.id ? (
                          <div style={{ display: 'flex', justifyContent: 'center', padding: '8px' }}>
                            <div className="spinner" style={{ width: 18, height: 18 }}></div>
                          </div>
                        ) : (
                          <CustomSelect
                            disabled={!canEditRole}
                            value={member.workspace_role}
                            onChange={(val) => handleRoleChange(member.id, val)}
                            options={[
                              { value: 'member', label: 'Member' },
                              { value: 'admin', label: 'Admin' }
                            ]}
                          />
                        )}
                      </div>
                      
                      {/* Warnings / Help text */}
                      {isMe ? (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          You cannot change your own role.
                        </span>
                      ) : !isAdmin ? (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          Admins only
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}

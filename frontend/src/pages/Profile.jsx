import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { users as usersAPI } from '../api';
import { useAuth } from '../contexts/AuthContext';

const AVATAR_COLORS = [
  '#5B5FFA', '#10B981', '#F59E0B', '#EF4444',
  '#8B5CF6', '#EC4899', '#06B6D4', '#F97316',
  '#14B8A6', '#84CC16',
];

function getInitials(name) {
  return name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

export default function Profile() {
  const { user: authUser, updateUser } = useAuth();

  // Profile form
  const [profile, setProfile] = useState(null);
  const [profileForm, setProfileForm] = useState({ name: '', avatar_color: '' });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');

  // Password form
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwError, setPwError] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    usersAPI.me().then(data => {
      setProfile(data);
      setProfileForm({ name: data.name, avatar_color: data.avatar_color });
    });
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (!profileForm.name.trim()) { setProfileError('Name is required'); return; }
    setProfileSaving(true);
    setProfileError('');
    setProfileSuccess('');
    try {
      const updated = await usersAPI.updateProfile(profileForm);
      setProfile(updated);
      if (updateUser) updateUser(updated);
      setProfileSuccess('Profile updated successfully!');
      setTimeout(() => setProfileSuccess(''), 3000);
    } catch (err) {
      setProfileError(err.message);
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');
    if (!pwForm.currentPassword || !pwForm.newPassword || !pwForm.confirmPassword) {
      setPwError('All fields are required');
      return;
    }
    if (pwForm.newPassword.length < 6) {
      setPwError('New password must be at least 6 characters');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError('New passwords do not match');
      return;
    }
    setPwSaving(true);
    try {
      await usersAPI.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwSuccess('Password changed successfully!');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setPwSuccess(''), 4000);
    } catch (err) {
      setPwError(err.message);
    } finally {
      setPwSaving(false);
    }
  };

  if (!profile) return (
    <Layout title="My Profile">
      <div className="page-loader"><div className="spinner" /></div>
    </Layout>
  );

  return (
    <Layout
      title="My Profile"
      subtitle="Manage your account details and security"
    >
      <div style={{ maxWidth: 760, display: 'flex', flexDirection: 'column', gap: 24 }}>

        {/* ── Avatar + Meta card ── */}
        <div className="card card-padding" style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            background: profileForm.avatar_color || '#5B5FFA',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800, color: 'white',
            boxShadow: `0 0 30px ${profileForm.avatar_color}55`,
            transition: 'background 0.3s, box-shadow 0.3s',
            flexShrink: 0,
          }}>
            {getInitials(profile.name)}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700 }}>{profile.name}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 2 }}>{profile.email}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 6 }}>
              Member since {formatDate(profile.created_at)}
            </div>
          </div>
          <div style={{
            background: 'var(--accent-light)', color: 'var(--accent)',
            padding: '4px 14px', borderRadius: 'var(--radius-full)',
            fontSize: 12, fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase'
          }}>
            Active
          </div>
        </div>

        {/* ── Edit Profile ── */}
        <div className="card card-padding">
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, marginBottom: 20 }}>
            ✏️ Edit Profile
          </div>

          <form onSubmit={handleProfileSave} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="form-group">
              <label className="form-label">Display Name</label>
              <input
                type="text"
                className="form-input"
                value={profileForm.name}
                onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
                placeholder="Your full name"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className="form-input"
                value={profile.email}
                disabled
                style={{ opacity: 0.5, cursor: 'not-allowed' }}
              />
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Email cannot be changed</span>
            </div>

            <div className="form-group">
              <label className="form-label">Avatar Color</label>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
                {AVATAR_COLORS.map(c => (
                  <button
                    key={c}
                    type="button"
                    title={c}
                    onClick={() => setProfileForm({ ...profileForm, avatar_color: c })}
                    style={{
                      width: 36, height: 36, borderRadius: '50%', background: c,
                      border: profileForm.avatar_color === c ? '3px solid white' : '3px solid transparent',
                      boxShadow: profileForm.avatar_color === c ? `0 0 0 2px ${c}, 0 0 12px ${c}88` : 'none',
                      cursor: 'pointer', transition: 'all 0.2s',
                    }}
                  />
                ))}
              </div>
            </div>

            {profileError && (
              <div style={{ color: 'var(--red)', fontSize: 13, display: 'flex', gap: 8, alignItems: 'center', fontWeight: 600 }}>
                <span style={{ background: 'var(--red)', color: 'white', width: 16, height: 16, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, flexShrink: 0 }}>!</span>
                {profileError}
              </div>
            )}
            {profileSuccess && (
              <div style={{ color: 'var(--green)', fontSize: 13, display: 'flex', gap: 8, alignItems: 'center', fontWeight: 600 }}>
                <span>✅</span> {profileSuccess}
              </div>
            )}

            <div>
              <button type="submit" className="btn btn-primary" disabled={profileSaving}>
                {profileSaving ? <><span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Saving...</> : '✓ Save Changes'}
              </button>
            </div>
          </form>
        </div>

        {/* ── Change Password ── */}
        <div className="card card-padding">
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, marginBottom: 6 }}>
            🔒 Change Password
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>
            Use a strong password with at least 6 characters.
          </div>

          <form onSubmit={handleChangePassword} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showCurrent ? 'text' : 'password'}
                  className="form-input"
                  value={pwForm.currentPassword}
                  onChange={e => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                  placeholder="Enter current password"
                  style={{ paddingRight: 44 }}
                />
                <button type="button" onClick={() => setShowCurrent(p => !p)} style={eyeBtn}>
                  {showCurrent ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">New Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showNew ? 'text' : 'password'}
                  className="form-input"
                  value={pwForm.newPassword}
                  onChange={e => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  placeholder="At least 6 characters"
                  style={{ paddingRight: 44 }}
                />
                <button type="button" onClick={() => setShowNew(p => !p)} style={eyeBtn}>
                  {showNew ? '🙈' : '👁️'}
                </button>
              </div>
              {pwForm.newPassword && (
                <PasswordStrength password={pwForm.newPassword} />
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showConfirm ? 'text' : 'password'}
                  className={`form-input ${pwForm.confirmPassword && pwForm.confirmPassword !== pwForm.newPassword ? 'error' : ''}`}
                  value={pwForm.confirmPassword}
                  onChange={e => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                  placeholder="Re-enter new password"
                  style={{ paddingRight: 44 }}
                />
                <button type="button" onClick={() => setShowConfirm(p => !p)} style={eyeBtn}>
                  {showConfirm ? '🙈' : '👁️'}
                </button>
              </div>
              {pwForm.confirmPassword && pwForm.confirmPassword !== pwForm.newPassword && (
                <span style={{ fontSize: 12, color: 'var(--red)', fontWeight: 600 }}>Passwords do not match</span>
              )}
            </div>

            {pwError && (
              <div style={{ color: 'var(--red)', fontSize: 13, display: 'flex', gap: 8, alignItems: 'center', fontWeight: 600 }}>
                <span style={{ background: 'var(--red)', color: 'white', width: 16, height: 16, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, flexShrink: 0 }}>!</span>
                {pwError}
              </div>
            )}
            {pwSuccess && (
              <div style={{ color: 'var(--green)', fontSize: 13, display: 'flex', gap: 8, alignItems: 'center', fontWeight: 600 }}>
                <span>✅</span> {pwSuccess}
              </div>
            )}

            <div>
              <button type="submit" className="btn btn-primary" disabled={pwSaving}>
                {pwSaving ? <><span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Changing...</> : '🔒 Change Password'}
              </button>
            </div>
          </form>
        </div>

        {/* ── Account Info ── */}
        <div className="card card-padding">
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, marginBottom: 16 }}>
            ℹ️ Account Information
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { label: 'User ID', value: `#${profile.id}` },
              { label: 'Email', value: profile.email },
              { label: 'Member Since', value: formatDate(profile.created_at) },
              { label: 'Account Status', value: 'Active ✅' },
            ].map(({ label, value }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>{label}</span>
                <span style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 500 }}>{value}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </Layout>
  );
}

const eyeBtn = {
  position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
  background: 'none', border: 'none', cursor: 'pointer', fontSize: 16,
  color: 'var(--text-muted)', padding: 0,
};

function PasswordStrength({ password }) {
  let strength = 0;
  if (password.length >= 6) strength++;
  if (password.length >= 10) strength++;
  if (/[A-Z]/.test(password)) strength++;
  if (/[0-9]/.test(password)) strength++;
  if (/[^A-Za-z0-9]/.test(password)) strength++;

  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'];
  const colors = ['', 'var(--red)', '#F97316', 'var(--amber)', 'var(--green)', '#10B981'];

  return (
    <div style={{ marginTop: 6 }}>
      <div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} style={{
            flex: 1, height: 3, borderRadius: 2,
            background: i <= strength ? colors[strength] : 'var(--bg-elevated)',
            transition: 'background 0.2s',
          }} />
        ))}
      </div>
      <span style={{ fontSize: 11, color: colors[strength], fontWeight: 600 }}>{labels[strength]}</span>
    </div>
  );
}

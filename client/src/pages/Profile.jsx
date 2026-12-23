import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Lock, LogOut, Moon, Save, Sun, User } from 'lucide-react';
import { userService } from '../services/authService';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { formatDate, getInitials } from '../utils/formatters';
import { useDocumentTitle } from '../hooks/useDebounce';

export const Profile = () => {
  const { user, updateUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  useDocumentTitle('Profile & Settings');

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    roleTitle: user?.roleTitle || '',
    bio: user?.bio || '',
    theme: user?.preferences?.theme || theme,
    focusDuration: user?.preferences?.focusDuration || 25,
    shortBreakDuration: user?.preferences?.shortBreakDuration || 5,
    longBreakDuration: user?.preferences?.longBreakDuration || 15,
    dailyGoalMinutes: user?.preferences?.dailyGoalMinutes || 120,
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwError, setPwError] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await userService.updateProfile({
        name: profileForm.name.trim(),
        roleTitle: profileForm.roleTitle.trim(),
        bio: profileForm.bio.trim(),
        preferences: {
          theme: profileForm.theme,
          focusDuration: Number(profileForm.focusDuration),
          shortBreakDuration: Number(profileForm.shortBreakDuration),
          longBreakDuration: Number(profileForm.longBreakDuration),
          dailyGoalMinutes: Number(profileForm.dailyGoalMinutes),
        },
      });
      updateUser(res.data.user);
      setTheme(profileForm.theme);
      toast.success('Profile and preferences saved.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }
    setSavingPw(true);
    try {
      await userService.changePassword(pwForm);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated successfully.');
    } catch (err) {
      setPwError(getApiErrorMessage(err, 'Could not change password.'));
    } finally {
      setSavingPw(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out.');
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: 960 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Profile & Settings</h1>
          <p className="page-subtitle">Manage your personal details, theme, focus durations, and security.</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={handleLogout}>
          <LogOut size={16} /> Sign out
        </button>
      </div>

      {/* Header Card */}
      <div className="card card-padding" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
        <div className="avatar avatar-lg">{getInitials(user?.name)}</div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800 }}>{user?.name}</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>{user?.email}</p>
          {user?.createdAt && (
            <p style={{ fontSize: '0.78rem', color: 'var(--text-subtle)', marginTop: 4 }}>
              Member since {formatDate(user.createdAt, { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          )}
        </div>
      </div>

      {/* Profile + Preferences */}
      <form className="card" onSubmit={handleSaveProfile}>
        <div className="card-header">
          <h2 className="card-title"><User size={17} style={{ color: 'var(--primary)' }} /> Personal Info & Workspace Preferences</h2>
        </div>
        <div className="card-padding" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="prof-name">Full Name</label>
              <input
                id="prof-name"
                className="input"
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="prof-role">Role / Headline</label>
              <input
                id="prof-role"
                className="input"
                placeholder="e.g., Full-Stack Developer"
                value={profileForm.roleTitle}
                onChange={(e) => setProfileForm({ ...profileForm, roleTitle: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prof-bio">Bio</label>
            <textarea
              id="prof-bio"
              className="textarea"
              placeholder="A short note about your goals or focus areas…"
              value={profileForm.bio}
              onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
              maxLength={300}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Appearance Theme</label>
            <div className="segmented" style={{ width: 'fit-content' }}>
              <button
                type="button"
                className={`segmented-btn ${profileForm.theme === 'light' ? 'active' : ''}`}
                onClick={() => {
                  setProfileForm({ ...profileForm, theme: 'light' });
                  setTheme('light');
                }}
              >
                <Sun size={14} /> Light
              </button>
              <button
                type="button"
                className={`segmented-btn ${profileForm.theme === 'dark' ? 'active' : ''}`}
                onClick={() => {
                  setProfileForm({ ...profileForm, theme: 'dark' });
                  setTheme('dark');
                }}
              >
                <Moon size={14} /> Dark
              </button>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="pref-focus">Focus Duration (min)</label>
              <input
                id="pref-focus"
                type="number"
                min={5}
                max={120}
                className="input"
                value={profileForm.focusDuration}
                onChange={(e) => setProfileForm({ ...profileForm, focusDuration: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="pref-goal">Daily Focus Goal (min)</label>
              <input
                id="pref-goal"
                type="number"
                min={15}
                max={720}
                className="input"
                value={profileForm.dailyGoalMinutes}
                onChange={(e) => setProfileForm({ ...profileForm, dailyGoalMinutes: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="pref-short">Short Break (min)</label>
              <input
                id="pref-short"
                type="number"
                min={1}
                max={30}
                className="input"
                value={profileForm.shortBreakDuration}
                onChange={(e) => setProfileForm({ ...profileForm, shortBreakDuration: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="pref-long">Long Break (min)</label>
              <input
                id="pref-long"
                type="number"
                min={5}
                max={60}
                className="input"
                value={profileForm.longBreakDuration}
                onChange={(e) => setProfileForm({ ...profileForm, longBreakDuration: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              {savingProfile ? <Loader2 size={15} className="spin" /> : <Save size={15} />}
              Save Changes
            </button>
          </div>
        </div>
      </form>

      {/* Change Password */}
      <form className="card" onSubmit={handleChangePassword}>
        <div className="card-header">
          <h2 className="card-title"><Lock size={17} style={{ color: 'var(--accent)' }} /> Security — Change Password</h2>
        </div>
        <div className="card-padding" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {pwError && <div className="auth-alert" role="alert">{pwError}</div>}

          <div className="form-group">
            <label className="form-label" htmlFor="pw-current">Current Password</label>
            <input
              id="pw-current"
              type="password"
              className="input"
              autoComplete="current-password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="pw-new">New Password</label>
              <input
                id="pw-new"
                type="password"
                className="input"
                autoComplete="new-password"
                placeholder="Min 8 chars, upper, lower & number"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="pw-confirm">Confirm New Password</label>
              <input
                id="pw-confirm"
                type="password"
                className="input"
                autoComplete="new-password"
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                required
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-solid" disabled={savingPw}>
              {savingPw && <Loader2 size={15} className="spin" />}
              Update Password
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Profile;

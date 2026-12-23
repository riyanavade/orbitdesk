import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import OrbitLogo from '../components/common/OrbitLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { useDocumentTitle } from '../hooks/useDebounce';
import '../styles/auth.css';

export const Login = () => {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  useDocumentTitle('Sign in');

  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.email.trim() || !form.password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: form.email.trim(), password: form.password });
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      navigate(from, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-aside">
        <Link to="/" style={{ position: 'relative', zIndex: 1 }}>
          <OrbitLogo />
        </Link>
        <div className="auth-aside-content">
          <h1>Pick up right where your focus left off.</h1>
          <p>
            Your connected tasks, research notes, focus history, and weekly productivity score — always in sync.
          </p>
        </div>
        <div className="auth-feature-list">
          <div className="auth-feature-item"><CheckCircle2 size={17} /> HTTP-only JWT cookie authentication</div>
          <div className="auth-feature-item"><CheckCircle2 size={17} /> Private per-user data isolation</div>
          <div className="auth-feature-item"><CheckCircle2 size={17} /> Timestamp-accurate Focus Studio</div>
        </div>
      </div>

      <div className="auth-form-side">
        <div className="card auth-card">
          <div className="auth-header">
            <div style={{ marginBottom: '0.5rem' }}>
              <Link to="/" style={{ display: 'inline-flex' }}>
                <OrbitLogo size={30} />
              </Link>
            </div>
            <h2>Welcome back</h2>
            <p>Sign in to access your OrbitDesk workspace.</p>
          </div>

          {error && <div className="auth-alert" role="alert">{error}</div>}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Email address</label>
              <div className="input-with-icon">
                <Mail size={16} className="input-icon" />
                <input
                  id="login-email"
                  type="email"
                  className="input"
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">Password</label>
              <div className="input-with-icon input-with-action">
                <Lock size={16} className="input-icon" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
                <button
                  type="button"
                  className="input-action-btn"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((p) => !p)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting} style={{ marginTop: '0.35rem' }}>
              {submitting && <Loader2 size={17} className="spin" />}
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="auth-footer">
            New to OrbitDesk? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;

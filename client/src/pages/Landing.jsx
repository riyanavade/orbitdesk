import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CheckSquare,
  FileText,
  Link2,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Timer,
} from 'lucide-react';
import OrbitLogo from '../components/common/OrbitLogo';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks/useDebounce';
import '../styles/landing.css';

const FEATURES = [
  {
    icon: CheckSquare,
    color: 'var(--primary)',
    bg: 'var(--info-bg)',
    title: 'Smart Task Management',
    desc: 'Organize priorities, deadlines, categories, and tags across a sleek list view and interactive Kanban board.',
  },
  {
    icon: FileText,
    color: 'var(--secondary)',
    bg: 'rgba(124, 58, 237, 0.12)',
    title: 'Structured Smart Notes',
    desc: 'Capture ideas with Markdown formatting, safe rendering, instant search, pinning, favourites, and autosave.',
  },
  {
    icon: Link2,
    color: 'var(--accent)',
    bg: 'var(--success-bg)',
    title: 'Note–Task Connections',
    desc: 'Link multiple notes directly to any task and jump seamlessly between execution and knowledge.',
  },
  {
    icon: Timer,
    color: 'var(--warning)',
    bg: 'var(--warning-bg)',
    title: 'Timestamp-Accurate Focus Studio',
    desc: 'Run Pomodoro sessions tied to real tasks with pause, resume, and refresh-safe elapsed tracking.',
  },
  {
    icon: BarChart3,
    color: 'var(--primary)',
    bg: 'var(--info-bg)',
    title: 'Real-Time Analytics',
    desc: 'Monitor completion trends, weekly momentum, focus minutes, and priority breakdowns from live data.',
  },
  {
    icon: ShieldCheck,
    color: 'var(--accent)',
    bg: 'var(--success-bg)',
    title: 'Security First',
    desc: 'Protected by HTTP-only JWT cookies, bcrypt password hashing, strict ownership checks, and Helmet.',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Plan your work',
    desc: 'Create tasks with priorities, time estimates, and deadlines so your day stays focused.',
  },
  {
    num: '02',
    title: 'Connect your knowledge',
    desc: 'Attach research, architecture notes, and checklists directly to the task they support.',
  },
  {
    num: '03',
    title: 'Focus & measure momentum',
    desc: 'Launch a Focus Studio session, finish with intention, and watch your analytics update in real time.',
  },
];

export const Landing = () => {
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated } = useAuth();
  useDocumentTitle('Productivity & Knowledge Workspace');

  return (
    <div className="landing-page">
      <header className="landing-nav">
        <div className="landing-container landing-nav-inner">
          <Link to="/">
            <OrbitLogo />
          </Link>
          <div className="landing-nav-links">
            <a href="#features" className="landing-nav-link">Features</a>
            <a href="#preview" className="landing-nav-link">Preview</a>
            <a href="#how-it-works" className="landing-nav-link">How it works</a>
          </div>
          <div className="landing-nav-actions">
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              aria-label="Toggle theme"
              onClick={toggleTheme}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn btn-primary btn-sm">
                Open Dashboard <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="hero-section">
        <div className="hero-glow hero-glow-1" aria-hidden="true" />
        <div className="hero-glow hero-glow-2" aria-hidden="true" />
        <div className="landing-container hero-content">
          <span className="hero-pill">
            <Sparkles size={14} /> Connected productivity for builders & learners
          </span>
          <h1 className="hero-title">
            Tasks, notes, and deep focus in{' '}
            <span className="gradient-text">one unified orbit</span>
          </h1>
          <p className="hero-subtitle">
            OrbitDesk turns scattered to-do lists, orphaned notes, and guesswork into a calm, connected workflow.
            Link knowledge directly to tasks, run accurate focus sessions, and track real momentum.
          </p>
          <div className="hero-cta">
            <Link to={isAuthenticated ? '/dashboard' : '/register'} className="btn btn-primary btn-lg">
              {isAuthenticated ? 'Go to Dashboard' : 'Get Started Free'} <ArrowRight size={18} />
            </Link>
            <a href="#features" className="btn btn-secondary btn-lg">
              Explore Features
            </a>
          </div>

          <div className="hero-highlights">
            <span><CheckCircle2 size={15} /> HTTP-only JWT security</span>
            <span><CheckCircle2 size={15} /> Connected Note–Task graph</span>
            <span><CheckCircle2 size={15} /> Real MongoDB analytics</span>
          </div>
        </div>
      </section>

      <section id="preview" className="preview-section">
        <div className="landing-container">
          <div className="preview-frame">
            <div className="preview-chrome">
              <div className="preview-dots">
                <span />
                <span />
                <span />
              </div>
              <div className="preview-url">orbitdesk.app/dashboard</div>
            </div>
            <div className="preview-body">
              <div className="preview-sidebar">
                <div className="preview-brand-bar" />
                <div className="preview-nav-item active">Dashboard</div>
                <div className="preview-nav-item">Tasks</div>
                <div className="preview-nav-item">Smart Notes</div>
                <div className="preview-nav-item">Focus Studio</div>
                <div className="preview-nav-item">Analytics</div>
              </div>
              <div className="preview-main">
                <div className="preview-kpis">
                  <div className="preview-kpi">
                    <span>Weekly Score</span>
                    <strong>86%</strong>
                  </div>
                  <div className="preview-kpi">
                    <span>Focus Today</span>
                    <strong>1h 45m</strong>
                  </div>
                  <div className="preview-kpi">
                    <span>Completed</span>
                    <strong>18 / 22</strong>
                  </div>
                  <div className="preview-kpi">
                    <span>Linked Notes</span>
                    <strong>12</strong>
                  </div>
                </div>
                <div className="preview-grid">
                  <div className="preview-card">
                    <div className="preview-card-title">Today's Focus</div>
                    <div className="preview-task">
                      <span className="dot urgent" />
                      <div>
                        <strong>Learn JWT Authentication</strong>
                        <small>3 linked notes · 25m focus</small>
                      </div>
                    </div>
                    <div className="preview-task">
                      <span className="dot indigo" />
                      <div>
                        <strong>Build Kanban Drag & Drop</strong>
                        <small>1 linked note · 45m est.</small>
                      </div>
                    </div>
                    <div className="preview-task">
                      <span className="dot teal" />
                      <div>
                        <strong>Write API Integration Tests</strong>
                        <small>2 linked notes · Completed</small>
                      </div>
                    </div>
                  </div>
                  <div className="preview-card">
                    <div className="preview-card-title">Weekly Momentum</div>
                    <div className="preview-bars">
                      {[42, 68, 54, 88, 76, 94, 62].map((h, i) => (
                        <div key={i} className="preview-bar-wrap">
                          <div className="preview-bar" style={{ height: `${h}%` }} />
                          <span>{['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <p className="preview-caption">
            Illustrative preview — once signed in, every number, task, note, and chart reflects your live MongoDB data.
          </p>
        </div>
      </section>

      <section id="features" className="landing-section">
        <div className="landing-container">
          <div className="section-head">
            <span className="section-eyebrow">Everything you need</span>
            <h2>Designed for calm, high-output execution</h2>
            <p>
              Built with modern MERN architecture so every action feels fast, connected, and dependable.
            </p>
          </div>
          <div className="features-grid">
            {FEATURES.map(({ icon: Icon, color, bg, title, desc }) => (
              <div key={title} className="feature-card card card-interactive">
                <div className="feature-icon" style={{ color, background: bg }}>
                  <Icon size={22} />
                </div>
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="landing-section landing-section-alt">
        <div className="landing-container">
          <div className="section-head">
            <span className="section-eyebrow">How OrbitDesk works</span>
            <h2>From idea to finished work in three steps</h2>
          </div>
          <div className="steps-grid">
            {STEPS.map((step) => (
              <div key={step.num} className="step-card card">
                <span className="step-num mono">{step.num}</span>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="landing-container">
          <div className="cta-card">
            <h2>Ready to bring your work into orbit?</h2>
            <p>Create your free workspace in seconds and start connecting your tasks, notes, and focus sessions.</p>
            <div className="hero-cta">
              <Link to={isAuthenticated ? '/dashboard' : '/register'} className="btn btn-lg cta-btn-light">
                {isAuthenticated ? 'Open Workspace' : 'Create Free Account'} <ArrowRight size={18} />
              </Link>
              {!isAuthenticated && (
                <Link to="/login" className="btn btn-lg cta-btn-outline">
                  Login
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-container footer-inner">
          <OrbitLogo size={28} />
          <p className="footer-copy">
            OrbitDesk · Built with React, Node.js, Express & MongoDB
          </p>
          <div className="footer-links">
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
            <a href="#features">Features</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;

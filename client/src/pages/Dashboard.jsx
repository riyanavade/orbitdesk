import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  FileText,
  Flame,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  Timer,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsService } from '../services/analyticsService';
import { taskService } from '../services/taskService';
import { noteService } from '../services/noteService';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DashboardSkeleton } from '../components/common/Skeleton';
import EmptyState from '../components/common/EmptyState';
import { PRIORITY_BADGE_MAP } from '../utils/constants';
import {
  formatDate,
  formatDuration,
  formatFullDate,
  formatRelativeTime,
  getGreeting,
} from '../utils/formatters';
import { useDocumentTitle } from '../hooks/useDebounce';
import '../styles/dashboard.css';

export const Dashboard = () => {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  useDocumentTitle('Dashboard');

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quickType, setQuickType] = useState('task');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickSaving, setQuickSaving] = useState(false);

  const loadDashboard = useCallback(async () => {
    setError('');
    try {
      const res = await analyticsService.getDashboard();
      setData(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load dashboard statistics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleQuickCapture = async (e) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    setQuickSaving(true);
    try {
      if (quickType === 'task') {
        await taskService.createTask({ title: quickTitle.trim(), priority: 'Medium', status: 'Todo' });
        toast.success('Task captured!');
      } else {
        await noteService.createNote({ title: quickTitle.trim(), content: '' });
        toast.success('Note captured!');
      }
      setQuickTitle('');
      loadDashboard();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Quick capture failed.'));
    } finally {
      setQuickSaving(false);
    }
  };

  const handleCompleteTask = async (taskId) => {
    try {
      await taskService.updateStatus(taskId, 'Completed');
      toast.success('Task completed!');
      loadDashboard();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  if (loading) return <DashboardSkeleton />;

  if (error) {
    return (
      <div className="card card-padding">
        <EmptyState
          icon={AlertTriangle}
          title="Could not load dashboard"
          description={error}
          action={
            <button type="button" className="btn btn-solid" onClick={loadDashboard}>
              <RefreshCw size={15} /> Retry
            </button>
          }
        />
      </div>
    );
  }

  const stats = data?.stats || {};
  const todaysFocus = data?.todaysFocus || [];
  const upcomingDeadlines = data?.upcomingDeadlines || [];
  const recentNotes = data?.recentNotes || [];
  const weeklyMomentum = data?.weeklyMomentum || [];
  const hasActivity = stats.totalTasks > 0 || stats.totalNotes > 0 || stats.weekFocusMinutes > 0;

  const statCards = [
    {
      label: 'Total Tasks',
      value: stats.totalTasks ?? 0,
      meta: `${stats.completionRate ?? 0}% overall completion`,
      icon: CheckSquare,
      color: 'var(--primary)',
      bg: 'var(--info-bg)',
    },
    {
      label: 'Completed',
      value: stats.completedTasks ?? 0,
      meta: `${stats.inProgressTasks ?? 0} currently in progress`,
      icon: CheckCircle2,
      color: 'var(--accent)',
      bg: 'var(--success-bg)',
    },
    {
      label: 'Pending',
      value: stats.pendingTasks ?? 0,
      meta: `${stats.todoTasks ?? 0} waiting to start`,
      icon: Clock,
      color: 'var(--secondary)',
      bg: 'rgba(124, 58, 237, 0.12)',
    },
    {
      label: 'Overdue',
      value: stats.overdueTasks ?? 0,
      meta: stats.overdueTasks > 0 ? 'Needs attention soon' : 'All caught up!',
      icon: AlertTriangle,
      color: stats.overdueTasks > 0 ? 'var(--danger)' : 'var(--accent)',
      bg: stats.overdueTasks > 0 ? 'var(--danger-bg)' : 'var(--success-bg)',
    },
    {
      label: "Today's Focus",
      value: formatDuration(stats.todayFocusMinutes ?? 0),
      meta: `${formatDuration(stats.weekFocusMinutes ?? 0)} this week`,
      icon: Timer,
      color: 'var(--warning)',
      bg: 'var(--warning-bg)',
    },
    {
      label: 'Weekly Score',
      value: `${stats.weeklyScore ?? 0}`,
      meta: 'Out of 100 productivity pts',
      icon: Flame,
      color: 'var(--primary)',
      bg: 'var(--info-bg)',
    },
  ];

  const completedPct = stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0;
  const inProgressPct = stats.totalTasks > 0 ? Math.round((stats.inProgressTasks / stats.totalTasks) * 100) : 0;
  const todoPct = stats.totalTasks > 0 ? Math.max(0, 100 - completedPct - inProgressPct) : 0;

  return (
    <div className="dashboard-stack">
      <div className="dashboard-hero">
        <div>
          <div className="dashboard-date">{formatFullDate()}</div>
          <h1 className="page-title">
            {getGreeting()}, {user?.name?.split(' ')[0] || 'there'}
          </h1>
          <p className="page-subtitle">
            {hasActivity
              ? 'Here is a live snapshot of your tasks, knowledge base, and focus momentum.'
              : 'Your workspace is clean and ready. Capture your first task or note below to get started.'}
          </p>
        </div>
        <div className="toolbar-group">
          <Link to="/notes" className="btn btn-secondary">
            <FileText size={16} /> New Note
          </Link>
          <Link to="/tasks?new=1" className="btn btn-primary">
            <Plus size={16} /> New Task
          </Link>
        </div>
      </div>

      {/* Quick Capture */}
      <div className="card card-padding">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: 'var(--text-primary)' }}>
            <Zap size={17} style={{ color: 'var(--accent)' }} />
            Quick Capture
          </div>
          <div className="segmented" role="tablist" aria-label="Capture type">
            <button
              type="button"
              className={`segmented-btn ${quickType === 'task' ? 'active' : ''}`}
              onClick={() => setQuickType('task')}
            >
              <CheckSquare size={14} /> Task
            </button>
            <button
              type="button"
              className={`segmented-btn ${quickType === 'note' ? 'active' : ''}`}
              onClick={() => setQuickType('note')}
            >
              <FileText size={14} /> Note
            </button>
          </div>
        </div>
        <form className="quick-capture-form" onSubmit={handleQuickCapture}>
          <input
            type="text"
            className="input"
            placeholder={
              quickType === 'task'
                ? 'e.g., Learn JWT Authentication and build middleware…'
                : 'e.g., Express middleware architecture notes…'
            }
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            maxLength={160}
          />
          <button type="submit" className="btn btn-solid" disabled={quickSaving || !quickTitle.trim()}>
            {quickSaving ? <Loader2 size={15} className="spin" /> : <Plus size={15} />}
            Add {quickType === 'task' ? 'Task' : 'Note'}
          </button>
        </form>
      </div>

      {/* KPI Cards */}
      <div className="grid-stats">
        {statCards.map(({ label, value, meta, icon: Icon, color, bg }) => (
          <div key={label} className="card stat-card card-interactive">
            <div className="stat-top">
              <span className="stat-label">{label}</span>
              <span className="stat-icon" style={{ color, background: bg }}>
                <Icon size={17} />
              </span>
            </div>
            <div className="stat-value">{value}</div>
            <div className="stat-meta">{meta}</div>
          </div>
        ))}
      </div>

      {/* Main Grid: Today's Focus + Weekly Momentum */}
      <div className="dashboard-main-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Flame size={17} style={{ color: 'var(--primary)' }} /> Weekly Momentum
            </h2>
            <Link to="/analytics" className="btn btn-ghost btn-sm">
              Analytics <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card-padding" style={{ height: 270 }}>
            {weeklyMomentum.some((d) => d.completed > 0 || d.focusMinutes > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyMomentum} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="focusGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="taskGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0d9488" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#0d9488" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      color: 'var(--text-primary)',
                      fontSize: 13,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="focusMinutes"
                    name="Focus mins"
                    stroke="#6366f1"
                    strokeWidth={2.4}
                    fill="url(#focusGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name="Tasks completed"
                    stroke="#0d9488"
                    strokeWidth={2.4}
                    fill="url(#taskGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                icon={Timer}
                title="No momentum data yet"
                description="Complete a task or finish a focus session to see your 7-day trend come alive."
                action={
                  <Link to="/focus" className="btn btn-secondary btn-sm">
                    Open Focus Studio
                  </Link>
                }
              />
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <CheckSquare size={17} style={{ color: 'var(--accent)' }} /> Today's Focus
            </h2>
            <Link to="/tasks" className="btn btn-ghost btn-sm">
              All tasks <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card-padding" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {todaysFocus.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="Nothing pending"
                description="You have no open priority tasks. Enjoy the clear horizon or add your next goal."
                action={
                  <Link to="/tasks?new=1" className="btn btn-solid btn-sm">
                    <Plus size={14} /> Create task
                  </Link>
                }
              />
            ) : (
              todaysFocus.map((task) => (
                <div key={task._id} className="list-item-row">
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, minWidth: 0, flex: 1 }}>
                    <button
                      type="button"
                      className="task-check-btn"
                      title="Mark completed"
                      aria-label={`Complete ${task.title}`}
                      onClick={() => handleCompleteTask(task._id)}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: '0.9rem',
                          color: 'var(--text-primary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {task.title}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                        <span className={`badge ${PRIORITY_BADGE_MAP[task.priority] || 'badge-neutral'}`}>
                          {task.priority}
                        </span>
                        {task.linkedNotes?.length > 0 && (
                          <span className="badge badge-indigo">
                            <Link2 size={11} /> {task.linkedNotes.length}
                          </span>
                        )}
                        {task.dueDate && (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Due {formatDate(task.dueDate)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon btn-sm"
                    title="Start focus session on this task"
                    aria-label={`Focus on ${task.title}`}
                    onClick={() => navigate(`/focus?taskId=${task._id}`)}
                  >
                    <Timer size={16} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bottom 3-panel row: Task Progress, Upcoming Deadlines, Recent Notes */}
      <div className="grid-3">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Task Progress</h2>
            <span className="badge badge-teal">{completedPct}% done</span>
          </div>
          <div className="card-padding" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 6 }}>
                <span>Completed</span>
                <strong>{stats.completedTasks ?? 0} ({completedPct}%)</strong>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${completedPct}%`, background: 'var(--accent)' }} />
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 6 }}>
                <span>In Progress</span>
                <strong>{stats.inProgressTasks ?? 0} ({inProgressPct}%)</strong>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${inProgressPct}%`, background: 'var(--secondary)' }} />
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 6 }}>
                <span>To Do</span>
                <strong>{stats.todoTasks ?? 0} ({todoPct}%)</strong>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${todoPct}%`, background: 'var(--primary)' }} />
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Calendar size={16} style={{ color: 'var(--warning)' }} /> Upcoming Deadlines
            </h2>
          </div>
          <div className="card-padding" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {upcomingDeadlines.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', padding: '1rem 0' }}>
                No upcoming deadlines scheduled. Add due dates to stay ahead.
              </p>
            ) : (
              upcomingDeadlines.map((t) => (
                <Link key={t._id} to="/tasks" className="list-item-row">
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '0.86rem',
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {t.title}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{t.category}</div>
                  </div>
                  <span className={`badge ${t.isOverdue ? 'badge-danger' : 'badge-neutral'}`}>
                    {t.isOverdue ? 'Overdue' : formatDate(t.dueDate)}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <FileText size={16} style={{ color: 'var(--secondary)' }} /> Recent Notes
            </h2>
            <Link to="/notes" className="btn btn-ghost btn-sm">View all</Link>
          </div>
          <div className="card-padding" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {recentNotes.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', padding: '1rem 0' }}>
                No notes yet. Capture learnings and link them directly to tasks.
              </p>
            ) : (
              recentNotes.map((note) => (
                <Link key={note._id} to={`/notes?noteId=${note._id}`} className="list-item-row">
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '0.86rem',
                        fontWeight: 600,
                        color: 'var(--text-primary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {note.title}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      {note.category} · {formatRelativeTime(note.updatedAt)}
                    </div>
                  </div>
                  {note.isPinned && <span className="badge badge-indigo">Pinned</span>}
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

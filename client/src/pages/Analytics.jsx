import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, CheckCircle2, Flame, Link2, Timer, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsService } from '../services/analyticsService';
import { getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { DashboardSkeleton } from '../components/common/Skeleton';
import EmptyState from '../components/common/EmptyState';
import { formatDuration } from '../utils/formatters';
import { useDocumentTitle } from '../hooks/useDebounce';

const PRIORITY_COLORS = {
  Low: '#64748b',
  Medium: '#6366f1',
  High: '#f59e0b',
  Urgent: '#dc2626',
};

const TOOLTIP_STYLE = {
  background: 'var(--bg-elevated)',
  border: '1px solid var(--border)',
  borderRadius: 10,
  color: 'var(--text-primary)',
  fontSize: 13,
};

export const Analytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  useDocumentTitle('Analytics');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await analyticsService.getProductivity();
        setData(res.data);
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to load analytics.'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [toast]);

  if (loading) return <DashboardSkeleton />;

  const summary = data?.summary || {};
  const priorityDistribution = (data?.priorityDistribution || []).filter((p) => p.value > 0);
  const dailyTrend = data?.dailyTrend || [];
  const mostProductiveDays = data?.mostProductiveDays || [];
  const categoryDistribution = data?.categoryDistribution || [];
  const hasData = summary.totalTasks > 0 || summary.totalFocusMinutes > 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Productivity Analytics</h1>
          <p className="page-subtitle">
            100% live metrics computed from your MongoDB tasks, linked notes, and focus sessions.
          </p>
        </div>
      </div>

      {!hasData ? (
        <div className="card card-padding">
          <EmptyState
            icon={BarChart3}
            title="Your analytics canvas is waiting"
            description="Complete a few tasks or run a Focus Studio session to unlock real trends, priority breakdowns, and peak productivity insights."
            action={
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link to="/tasks?new=1" className="btn btn-primary">Create a Task</Link>
                <Link to="/focus" className="btn btn-secondary">Start Focus Session</Link>
              </div>
            }
          />
        </div>
      ) : (
        <>
          <div className="grid-stats">
            <div className="card stat-card">
              <div className="stat-top">
                <span className="stat-label">Completion Rate</span>
                <span className="stat-icon" style={{ color: 'var(--accent)', background: 'var(--success-bg)' }}>
                  <CheckCircle2 size={17} />
                </span>
              </div>
              <div className="stat-value">{summary.completionPercentage}%</div>
              <div className="stat-meta">{summary.completedTasks} of {summary.totalTasks} tasks done</div>
            </div>

            <div className="card stat-card">
              <div className="stat-top">
                <span className="stat-label">Total Focus Time</span>
                <span className="stat-icon" style={{ color: 'var(--primary)', background: 'var(--info-bg)' }}>
                  <Timer size={17} />
                </span>
              </div>
              <div className="stat-value">{formatDuration(summary.totalFocusMinutes)}</div>
              <div className="stat-meta">{summary.completedFocusSessions} completed sessions</div>
            </div>

            <div className="card stat-card">
              <div className="stat-top">
                <span className="stat-label">Most Productive Day</span>
                <span className="stat-icon" style={{ color: 'var(--warning)', background: 'var(--warning-bg)' }}>
                  <Flame size={17} />
                </span>
              </div>
              <div className="stat-value">{summary.mostProductiveDay || '—'}</div>
              <div className="stat-meta">Based on tasks & focus time</div>
            </div>

            <div className="card stat-card">
              <div className="stat-top">
                <span className="stat-label">Connected Tasks</span>
                <span className="stat-icon" style={{ color: 'var(--secondary)', background: 'rgba(124, 58, 237, 0.12)' }}>
                  <Link2 size={17} />
                </span>
              </div>
              <div className="stat-value">{summary.linkedTaskCount}</div>
              <div className="stat-meta">{summary.totalNotes} total smart notes</div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <TrendingUp size={17} style={{ color: 'var(--primary)' }} /> 14-Day Completion & Focus Trend
              </h2>
            </div>
            <div className="card-padding" style={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyTrend} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="aFocus" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="aDone" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0d9488" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#0d9488" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend />
                  <Area type="monotone" dataKey="focusMinutes" name="Focus (min)" stroke="#6366f1" strokeWidth={2.3} fill="url(#aFocus)" />
                  <Area type="monotone" dataKey="completed" name="Tasks completed" stroke="#0d9488" strokeWidth={2.3} fill="url(#aDone)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Most Productive Days</h2>
              </div>
              <div className="card-padding" style={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mostProductiveDays} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend />
                    <Bar dataKey="completed" name="Tasks done" fill="#0d9488" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="focusMinutes" name="Focus min" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Priority Distribution</h2>
              </div>
              <div className="card-padding" style={{ height: 280 }}>
                {priorityDistribution.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', textAlign: 'center', paddingTop: '5rem' }}>No tasks to display.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={priorityDistribution}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={58}
                        outerRadius={92}
                        paddingAngle={4}
                      >
                        {priorityDistribution.map((entry) => (
                          <Cell key={entry.name} fill={PRIORITY_COLORS[entry.name] || '#6366f1'} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {categoryDistribution.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Tasks by Category</h2>
              </div>
              <div className="card-padding" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {categoryDistribution.map((cat) => {
                  const pct = summary.totalTasks > 0 ? Math.round((cat.value / summary.totalTasks) * 100) : 0;
                  return (
                    <div key={cat.name}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', marginBottom: 5 }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{cat.name}</span>
                        <span style={{ color: 'var(--text-muted)' }}>{cat.value} tasks ({pct}%)</span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${pct}%`, background: 'var(--gradient-brand)' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Analytics;

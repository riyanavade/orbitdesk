import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, Flame, Pause, Play, Square, Timer, Trophy } from 'lucide-react';
import { focusService } from '../services/focusService';
import { taskService } from '../services/taskService';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDebounce';
import { formatDuration, formatRelativeTime, formatTimer } from '../utils/formatters';
import '../styles/focus.css';

const MODE_LABELS = {
  focus: 'Focus Session',
  short_break: 'Short Break',
  long_break: 'Long Break',
};

const MODE_COLORS = {
  focus: '#6366f1',
  short_break: '#0d9488',
  long_break: '#7c3aed',
};

const computeElapsedFromSession = (session) => {
  if (!session) return 0;
  const endRef = session.pausedAt ? new Date(session.pausedAt).getTime() : Date.now();
  const raw = Math.floor((endRef - new Date(session.startedAt).getTime()) / 1000);
  const net = raw - (session.accumulatedPausedSeconds || 0);
  return Math.max(0, Math.min(net, session.plannedDuration || 14400));
};

export const FocusStudio = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  useDocumentTitle('Focus Studio');

  const durations = useMemo(
    () => ({
      focus: (user?.preferences?.focusDuration || 25) * 60,
      short_break: (user?.preferences?.shortBreakDuration || 5) * 60,
      long_break: (user?.preferences?.longBreakDuration || 15) * 60,
    }),
    [user]
  );

  const [mode, setMode] = useState('focus');
  const [tasks, setTasks] = useState([]);
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [activeSession, setActiveSession] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [history, setHistory] = useState([]);
  const [summary, setSummary] = useState({ todayMinutes: 0, todaySessions: 0, weekMinutes: 0, completedSessions: 0 });
  const [busy, setBusy] = useState(false);
  const completingRef = useRef(false);

  const loadWorkspace = useCallback(async () => {
    try {
      const [tasksRes, activeRes, historyRes, summaryRes] = await Promise.all([
        taskService.getTasks({ limit: 100 }),
        focusService.getActive(),
        focusService.getSessions({ limit: 15 }),
        focusService.getSummary(),
      ]);
      setTasks(tasksRes.data.tasks.filter((t) => t.status !== 'Completed'));
      setHistory(historyRes.data.sessions);
      setSummary(summaryRes.data);

      const active = activeRes.data.session;
      if (active) {
        setActiveSession(active);
        setMode(active.sessionType);
        setSelectedTaskId(active.taskId?._id || active.taskId || '');
        setElapsedSeconds(computeElapsedFromSession(active));
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not load Focus Studio data.'));
    }
  }, [toast]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    const taskIdParam = searchParams.get('taskId');
    if (taskIdParam && !activeSession) {
      setSelectedTaskId(taskIdParam);
      searchParams.delete('taskId');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, activeSession]);

  const handleFinalize = useCallback(
    async (session, completed = true) => {
      if (!session || completingRef.current) return;
      completingRef.current = true;
      setBusy(true);
      try {
        const finalDuration = computeElapsedFromSession(session);
        const res = await focusService.complete(session._id, {
          duration: finalDuration,
          completed,
        });
        toast.success(completed ? res.data.message : 'Session ended and recorded.');
        setActiveSession(null);
        setElapsedSeconds(0);
        await loadWorkspace();
      } catch (err) {
        toast.error(getApiErrorMessage(err));
      } finally {
        completingRef.current = false;
        setBusy(false);
      }
    },
    [loadWorkspace, toast]
  );

  // Timestamp-based tick loop (stays accurate across tab switches & refreshes)
  useEffect(() => {
    if (!activeSession || activeSession.status !== 'active') return undefined;

    const tick = () => {
      const nextElapsed = computeElapsedFromSession(activeSession);
      setElapsedSeconds(nextElapsed);
      if (nextElapsed >= activeSession.plannedDuration) {
        handleFinalize(activeSession, true);
      }
    };

    tick();
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [activeSession, handleFinalize]);

  const handleStart = async () => {
    setBusy(true);
    try {
      const res = await focusService.start({
        taskId: selectedTaskId || null,
        sessionType: mode,
        plannedDuration: durations[mode],
      });
      setActiveSession(res.data.session);
      setElapsedSeconds(0);
      toast.info(`${MODE_LABELS[mode]} started. Stay in flow!`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not start session.'));
    } finally {
      setBusy(false);
    }
  };

  const handlePause = async () => {
    if (!activeSession) return;
    setBusy(true);
    try {
      const res = await focusService.pause(activeSession._id);
      setActiveSession(res.data.session);
      setElapsedSeconds(computeElapsedFromSession(res.data.session));
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResume = async () => {
    if (!activeSession) return;
    setBusy(true);
    try {
      const res = await focusService.resume(activeSession._id);
      setActiveSession(res.data.session);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const totalPlanned = activeSession?.plannedDuration || durations[mode];
  const remaining = Math.max(0, totalPlanned - elapsedSeconds);
  const progress = Math.min(1, totalPlanned > 0 ? elapsedSeconds / totalPlanned : 0);
  const radius = 114;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);
  const ringColor = MODE_COLORS[activeSession?.sessionType || mode] || '#6366f1';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Focus Studio</h1>
          <p className="page-subtitle">
            Timestamp-accurate Pomodoro sessions linked directly to your tasks and analytics.
          </p>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid-stats">
        <div className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">Today's Focus</span>
            <span className="stat-icon" style={{ color: 'var(--primary)', background: 'var(--info-bg)' }}>
              <Timer size={17} />
            </span>
          </div>
          <div className="stat-value">{formatDuration(summary.todayMinutes)}</div>
          <div className="stat-meta">{summary.todaySessions} completed today</div>
        </div>
        <div className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">This Week</span>
            <span className="stat-icon" style={{ color: 'var(--secondary)', background: 'rgba(124, 58, 237, 0.12)' }}>
              <Flame size={17} />
            </span>
          </div>
          <div className="stat-value">{formatDuration(summary.weekMinutes)}</div>
          <div className="stat-meta">Tracked deep work</div>
        </div>
        <div className="card stat-card">
          <div className="stat-top">
            <span className="stat-label">Completed Sessions</span>
            <span className="stat-icon" style={{ color: 'var(--accent)', background: 'var(--success-bg)' }}>
              <Trophy size={17} />
            </span>
          </div>
          <div className="stat-value">{summary.completedSessions}</div>
          <div className="stat-meta">All-time focus blocks</div>
        </div>
      </div>

      <div className="focus-grid">
        {/* Timer Panel */}
        <div className="card focus-card">
          <div className="segmented" role="tablist" aria-label="Session mode">
            {Object.entries(MODE_LABELS).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`segmented-btn ${mode === key ? 'active' : ''}`}
                disabled={Boolean(activeSession)}
                onClick={() => setMode(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="timer-ring-wrap">
            <svg className="timer-ring-svg" viewBox="0 0 260 260" aria-hidden="true">
              <circle
                cx="130"
                cy="130"
                r={radius}
                fill="none"
                stroke="var(--border)"
                strokeWidth="12"
              />
              <circle
                cx="130"
                cy="130"
                r={radius}
                fill="none"
                stroke={ringColor}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                style={{ transition: 'stroke-dashoffset 0.45s linear' }}
              />
            </svg>
            <div className="timer-display">
              <span className="timer-digits">{formatTimer(remaining)}</span>
              <span className="timer-mode-label">
                {activeSession?.status === 'paused' ? 'Paused' : MODE_LABELS[activeSession?.sessionType || mode]}
              </span>
            </div>
          </div>

          <div className="focus-task-picker form-group">
            <label className="form-label" htmlFor="focus-task-select">Associated Task (Optional)</label>
            <select
              id="focus-task-select"
              className="select"
              value={selectedTaskId}
              disabled={Boolean(activeSession)}
              onChange={(e) => setSelectedTaskId(e.target.value)}
            >
              <option value="">General deep focus</option>
              {tasks.map((t) => (
                <option key={t._id} value={t._id}>{t.title}</option>
              ))}
            </select>
          </div>

          <div className="timer-controls">
            {!activeSession ? (
              <button type="button" className="btn btn-primary btn-lg" onClick={handleStart} disabled={busy}>
                <Play size={18} /> Start {MODE_LABELS[mode]}
              </button>
            ) : (
              <>
                {activeSession.status === 'active' ? (
                  <button type="button" className="btn btn-secondary btn-lg" onClick={handlePause} disabled={busy}>
                    <Pause size={18} /> Pause
                  </button>
                ) : (
                  <button type="button" className="btn btn-primary btn-lg" onClick={handleResume} disabled={busy}>
                    <Play size={18} /> Resume
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-solid btn-lg"
                  onClick={() => handleFinalize(activeSession, true)}
                  disabled={busy}
                >
                  <CheckCircle2 size={18} /> Complete
                </button>
                <button
                  type="button"
                  className="btn btn-danger-ghost btn-lg"
                  onClick={() => handleFinalize(activeSession, false)}
                  disabled={busy}
                >
                  <Square size={16} /> End
                </button>
              </>
            )}
          </div>
          <p className="form-hint">
            Elapsed time is anchored to server timestamps — refreshing the page or switching tabs keeps your session accurate.
          </p>
        </div>

        {/* History Panel */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Clock size={17} style={{ color: 'var(--primary)' }} /> Recent Focus Sessions
            </h2>
            <span className="badge badge-neutral">{history.length}</span>
          </div>
          <div className="card-padding">
            {history.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', padding: '1.5rem 0', textAlign: 'center' }}>
                No completed focus sessions yet. Start your first session to build momentum.
              </p>
            ) : (
              <div className="session-history-list">
                {history.map((s) => (
                  <div key={s._id} className="list-item-row">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {s.taskId?.title || MODE_LABELS[s.sessionType] || 'Focus session'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        {MODE_LABELS[s.sessionType]} · {formatRelativeTime(s.startedAt)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span className="mono" style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                        {Math.max(1, Math.round((s.duration || 0) / 60))}m
                      </span>
                      <span className={`badge ${s.completed ? 'badge-teal' : 'badge-neutral'}`}>
                        {s.completed ? 'Done' : 'Ended'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FocusStudio;

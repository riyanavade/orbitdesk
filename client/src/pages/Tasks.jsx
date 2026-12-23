import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Check,
  CheckSquare,
  Clock,
  Columns3,
  Edit2,
  ExternalLink,
  FileText,
  Link2,
  List,
  Plus,
  Search,
  Timer,
  Trash2,
  Unlink,
} from 'lucide-react';
import { taskService } from '../services/taskService';
import { noteService } from '../services/noteService';
import { getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useDebounce, useDocumentTitle } from '../hooks/useDebounce';
import TaskModal from '../components/tasks/TaskModal';
import ConfirmModal from '../components/common/ConfirmModal';
import Modal from '../components/common/Modal';
import EmptyState from '../components/common/EmptyState';
import { Skeleton } from '../components/common/Skeleton';
import { PRIORITY_BADGE_MAP, STATUS_BADGE_MAP, TASK_PRIORITIES, TASK_STATUSES } from '../utils/constants';
import { formatDate, formatDuration, isTaskOverdue } from '../utils/formatters';
import '../styles/tasks.css';

const COLUMN_COLORS = {
  Todo: '#6366f1',
  'In Progress': '#7c3aed',
  Completed: '#0d9488',
};

export const Tasks = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  useDocumentTitle('Tasks');

  const [tasks, setTasks] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('kanban');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('all');
  const [sortBy, setSortBy] = useState('createdAt');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [detailTask, setDetailTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  const fetchTasksAndNotes = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        sortBy,
        order: sortBy === 'dueDate' ? 'asc' : 'desc',
        limit: 100,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (statusFilter !== 'All') params.status = statusFilter;
      if (priorityFilter !== 'All') params.priority = priorityFilter;
      if (dateFilter !== 'all') params.filter = dateFilter;

      const [taskRes, noteRes] = await Promise.all([
        taskService.getTasks(params),
        noteService.getNotes({ limit: 100 }),
      ]);
      setTasks(taskRes.data.tasks);
      setNotes(noteRes.data.notes);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load tasks.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, priorityFilter, dateFilter, sortBy, toast]);

  useEffect(() => {
    fetchTasksAndNotes();
  }, [fetchTasksAndNotes]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingTask(null);
      setModalOpen(true);
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
    const taskId = searchParams.get('taskId');
    if (taskId && tasks.length > 0) {
      const found = tasks.find((t) => t._id === taskId);
      if (found) setDetailTask(found);
      searchParams.delete('taskId');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, tasks]);

  const handleSaveTask = async (payload) => {
    setSaving(true);
    try {
      if (editingTask) {
        const res = await taskService.updateTask(editingTask._id, payload);
        toast.success('Task updated.');
        if (detailTask?._id === editingTask._id) setDetailTask(res.data.task);
      } else {
        await taskService.createTask(payload);
        toast.success('Task created.');
      }
      setModalOpen(false);
      setEditingTask(null);
      fetchTasksAndNotes();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not save task.'));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (task, newStatus) => {
    if (task.status === newStatus) return;
    // Optimistic update
    setTasks((prev) => prev.map((t) => (t._id === task._id ? { ...t, status: newStatus } : t)));
    if (detailTask?._id === task._id) {
      setDetailTask((prev) => (prev ? { ...prev, status: newStatus } : prev));
    }
    try {
      const res = await taskService.updateStatus(task._id, newStatus);
      setTasks((prev) => prev.map((t) => (t._id === task._id ? res.data.task : t)));
      if (detailTask?._id === task._id) setDetailTask(res.data.task);
      toast.success(`Moved to ${newStatus}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not update status.'));
      fetchTasksAndNotes();
    }
  };

  const handleDeleteTask = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await taskService.deleteTask(deleteTarget._id);
      setTasks((prev) => prev.filter((t) => t._id !== deleteTarget._id));
      if (detailTask?._id === deleteTarget._id) setDetailTask(null);
      setDeleteTarget(null);
      toast.success('Task deleted.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not delete task.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleUnlinkNote = async (taskId, noteId) => {
    try {
      const res = await taskService.unlinkNote(taskId, noteId);
      setTasks((prev) => prev.map((t) => (t._id === taskId ? res.data.task : t)));
      setDetailTask(res.data.task);
      toast.success('Note unlinked.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleLinkNote = async (taskId, noteId) => {
    if (!noteId) return;
    try {
      const res = await taskService.linkNote(taskId, noteId);
      setTasks((prev) => prev.map((t) => (t._id === taskId ? res.data.task : t)));
      setDetailTask(res.data.task);
      toast.success('Note linked to task!');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDropOnColumn = (targetStatus) => {
    setDragOverCol(null);
    if (!draggedTaskId) return;
    const task = tasks.find((t) => t._id === draggedTaskId);
    setDraggedTaskId(null);
    if (task && task.status !== targetStatus) {
      handleStatusChange(task, targetStatus);
    }
  };

  const unlinkedNotesForDetail = detailTask
    ? notes.filter((n) => !(detailTask.linkedNotes || []).some((ln) => ln._id === n._id))
    : [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Task Management</h1>
          <p className="page-subtitle">
            Plan, prioritize, connect research notes, and drag tasks across your Kanban workflow.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditingTask(null);
            setModalOpen(true);
          }}
        >
          <Plus size={16} /> New Task
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="card card-padding" style={{ marginBottom: '1.1rem' }}>
        <div className="toolbar" style={{ marginBottom: 0 }}>
          <div className="toolbar-group" style={{ flex: 1, minWidth: 220 }}>
            <div className="input-with-icon" style={{ flex: 1, maxWidth: 320 }}>
              <Search size={16} className="input-icon" />
              <input
                className="input"
                placeholder="Search tasks, tags, categories…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search tasks"
              />
            </div>

            <select
              className="select"
              style={{ width: 'auto' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="All">All Statuses</option>
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              className="select"
              style={{ width: 'auto' }}
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter by priority"
            >
              <option value="All">All Priorities</option>
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>

            <select
              className="select"
              style={{ width: 'auto' }}
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by due window"
            >
              <option value="all">Any Date</option>
              <option value="overdue">Overdue</option>
              <option value="today">Due Today</option>
              <option value="upcoming">Upcoming</option>
            </select>

            <select
              className="select"
              style={{ width: 'auto' }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort tasks"
            >
              <option value="createdAt">Sort: Newest</option>
              <option value="dueDate">Sort: Due Date</option>
              <option value="priority">Sort: Priority</option>
              <option value="title">Sort: Title</option>
            </select>
          </div>

          <div className="segmented" role="tablist" aria-label="View mode">
            <button
              type="button"
              className={`segmented-btn ${view === 'kanban' ? 'active' : ''}`}
              onClick={() => setView('kanban')}
            >
              <Columns3 size={15} /> Board
            </button>
            <button
              type="button"
              className={`segmented-btn ${view === 'list' ? 'active' : ''}`}
              onClick={() => setView('list')}
            >
              <List size={15} /> List
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card card-padding">
              <Skeleton width="50%" height={18} style={{ marginBottom: 14 }} />
              <Skeleton height={86} style={{ marginBottom: 10 }} />
              <Skeleton height={86} />
            </div>
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="card card-padding">
          <EmptyState
            icon={CheckSquare}
            title="No tasks found"
            description="Create a task to organize your goals, attach smart notes, and start focused sessions."
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setEditingTask(null);
                  setModalOpen(true);
                }}
              >
                <Plus size={15} /> Create Your First Task
              </button>
            }
          />
        </div>
      ) : view === 'kanban' ? (
        <div className="kanban-board">
          {TASK_STATUSES.map((status) => {
            const colTasks = tasks.filter((t) => t.status === status);
            return (
              <section
                key={status}
                className={`kanban-column ${dragOverCol === status ? 'drag-over' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverCol(status);
                }}
                onDragLeave={() => setDragOverCol(null)}
                onDrop={() => handleDropOnColumn(status)}
                aria-label={`${status} column`}
              >
                <div className="kanban-col-header">
                  <div className="kanban-col-title">
                    <span className="kanban-dot" style={{ background: COLUMN_COLORS[status] }} />
                    <span>{status}</span>
                  </div>
                  <span className="badge badge-neutral">{colTasks.length}</span>
                </div>

                {colTasks.length === 0 && (
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-subtle)', padding: '1rem 0.25rem', textAlign: 'center' }}>
                    Drop tasks here
                  </p>
                )}

                {colTasks.map((task) => {
                  const overdue = isTaskOverdue(task);
                  return (
                    <article
                      key={task._id}
                      className={`kanban-card ${draggedTaskId === task._id ? 'dragging' : ''}`}
                      draggable
                      onDragStart={() => setDraggedTaskId(task._id)}
                      onDragEnd={() => {
                        setDraggedTaskId(null);
                        setDragOverCol(null);
                      }}
                      onClick={() => setDetailTask(task)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                        <span className={`badge ${PRIORITY_BADGE_MAP[task.priority] || 'badge-neutral'}`}>
                          {task.priority}
                        </span>
                        <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>{task.category}</span>
                      </div>

                      <h3
                        style={{
                          fontSize: '0.95rem',
                          fontWeight: 700,
                          textDecoration: task.status === 'Completed' ? 'line-through' : 'none',
                          opacity: task.status === 'Completed' ? 0.72 : 1,
                        }}
                      >
                        {task.title}
                      </h3>

                      {task.description && (
                        <p
                          style={{
                            fontSize: '0.82rem',
                            color: 'var(--text-muted)',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {task.description}
                        </p>
                      )}

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.75rem', color: overdue ? 'var(--danger)' : 'var(--text-muted)' }}>
                          {task.dueDate && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Calendar size={12} /> {overdue ? 'Overdue · ' : ''}{formatDate(task.dueDate)}
                            </span>
                          )}
                          {task.linkedNotes?.length > 0 && (
                            <span className="badge badge-indigo">
                              <Link2 size={11} /> {task.linkedNotes.length}
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: 2 }} onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            title="Focus on this task"
                            onClick={() => navigate(`/focus?taskId=${task._id}`)}
                          >
                            <Timer size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            title="Edit task"
                            onClick={() => {
                              setEditingTask(task);
                              setModalOpen(true);
                            }}
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-ghost btn-icon btn-sm"
                            title="Delete task"
                            onClick={() => setDeleteTarget(task)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="task-list-table">
          {tasks.map((task) => {
            const overdue = isTaskOverdue(task);
            const isDone = task.status === 'Completed';
            return (
              <div key={task._id} className="task-list-row">
                <div className="task-list-main">
                  <button
                    type="button"
                    className={`task-check-btn ${isDone ? 'completed' : ''}`}
                    aria-label={isDone ? 'Mark as Todo' : 'Mark as Completed'}
                    onClick={() => handleStatusChange(task, isDone ? 'Todo' : 'Completed')}
                  >
                    {isDone && <Check size={13} strokeWidth={3} />}
                  </button>
                  <div style={{ cursor: 'pointer', minWidth: 0, flex: 1 }} onClick={() => setDetailTask(task)}>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: '0.96rem',
                        color: 'var(--text-primary)',
                        textDecoration: isDone ? 'line-through' : 'none',
                        opacity: isDone ? 0.7 : 1,
                      }}
                    >
                      {task.title}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 5 }}>
                      <span className={`badge ${STATUS_BADGE_MAP[task.status] || 'badge-neutral'}`}>{task.status}</span>
                      <span className={`badge ${PRIORITY_BADGE_MAP[task.priority] || 'badge-neutral'}`}>{task.priority}</span>
                      <span className="badge badge-neutral">{task.category}</span>
                      {task.dueDate && (
                        <span style={{ fontSize: '0.78rem', color: overdue ? 'var(--danger)' : 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Calendar size={12} /> {overdue ? 'Overdue · ' : ''}{formatDate(task.dueDate)}
                        </span>
                      )}
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={12} /> {formatDuration(task.estimatedDuration)}
                      </span>
                      {task.linkedNotes?.length > 0 && (
                        <span className="badge badge-indigo">
                          <Link2 size={11} /> {task.linkedNotes.length} linked {task.linkedNotes.length === 1 ? 'note' : 'notes'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => navigate(`/focus?taskId=${task._id}`)}
                  >
                    <Timer size={14} /> Focus
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon btn-sm"
                    aria-label="Edit task"
                    onClick={() => {
                      setEditingTask(task);
                      setModalOpen(true);
                    }}
                  >
                    <Edit2 size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-ghost btn-icon btn-sm"
                    aria-label="Delete task"
                    onClick={() => setDeleteTarget(task)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Task Create / Edit Modal */}
      <TaskModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        task={editingTask}
        availableNotes={notes}
        saving={saving}
      />

      {/* Task Detail + Note–Task Connections Modal */}
      <Modal
        isOpen={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        title={detailTask?.title || 'Task Details'}
        size="lg"
        footer={
          detailTask && (
            <>
              <button
                type="button"
                className="btn btn-danger-ghost"
                onClick={() => setDeleteTarget(detailTask)}
                style={{ marginRight: 'auto' }}
              >
                <Trash2 size={15} /> Delete
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setEditingTask(detailTask);
                  setModalOpen(true);
                }}
              >
                <Edit2 size={15} /> Edit
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate(`/focus?taskId=${detailTask._id}`)}
              >
                <Timer size={15} /> Start Focus Session
              </button>
            </>
          )
        }
      >
        {detailTask && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <select
                className="select"
                style={{ width: 'auto', padding: '0.35rem 0.7rem', fontSize: '0.82rem' }}
                value={detailTask.status}
                onChange={(e) => handleStatusChange(detailTask, e.target.value)}
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <span className={`badge ${PRIORITY_BADGE_MAP[detailTask.priority]}`}>{detailTask.priority}</span>
              <span className="badge badge-neutral">{detailTask.category}</span>
              {detailTask.dueDate && (
                <span className={`badge ${isTaskOverdue(detailTask) ? 'badge-danger' : 'badge-neutral'}`}>
                  <Calendar size={11} /> Due {formatDate(detailTask.dueDate)}
                </span>
              )}
              <span className="badge badge-neutral">
                <Clock size={11} /> Est. {formatDuration(detailTask.estimatedDuration)}
              </span>
            </div>

            {detailTask.description && (
              <p style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                {detailTask.description}
              </p>
            )}

            {detailTask.tags?.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {detailTask.tags.map((tag) => (
                  <span key={tag} className="badge badge-violet">#{tag}</span>
                ))}
              </div>
            )}

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem', gap: 8, flexWrap: 'wrap' }}>
                <h3 style={{ fontSize: '0.96rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Link2 size={16} style={{ color: 'var(--primary)' }} />
                  Linked Knowledge Notes ({detailTask.linkedNotes?.length || 0})
                </h3>
                {unlinkedNotesForDetail.length > 0 && (
                  <select
                    className="select"
                    style={{ width: 'auto', padding: '0.35rem 0.7rem', fontSize: '0.82rem' }}
                    defaultValue=""
                    onChange={(e) => {
                      handleLinkNote(detailTask._id, e.target.value);
                      e.target.value = '';
                    }}
                  >
                    <option value="">+ Attach existing note…</option>
                    {unlinkedNotesForDetail.map((n) => (
                      <option key={n._id} value={n._id}>{n.title}</option>
                    ))}
                  </select>
                )}
              </div>

              {(detailTask.linkedNotes || []).length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                  No notes linked yet. Attach a note above or create one in{' '}
                  <Link to="/notes" style={{ color: 'var(--primary)', fontWeight: 600 }}>Smart Notes</Link>.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {detailTask.linkedNotes.map((note) => (
                    <div key={note._id} className="list-item-row">
                      <Link
                        to={`/notes?noteId=${note._id}`}
                        style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1, fontWeight: 600, color: 'var(--text-primary)' }}
                      >
                        <FileText size={15} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{note.title}</span>
                        <ExternalLink size={12} style={{ color: 'var(--text-subtle)', flexShrink: 0 }} />
                      </Link>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleUnlinkNote(detailTask._id, note._id)}
                        title="Unlink note"
                      >
                        <Unlink size={14} /> Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteTask}
        title="Delete task?"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title || ''}"? This cannot be undone.`}
        confirmLabel="Delete Task"
        loading={deleting}
      />
    </div>
  );
};

export default Tasks;

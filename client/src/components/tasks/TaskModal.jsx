import { useEffect, useState } from 'react';
import { FileText, Link2, Loader2 } from 'lucide-react';
import Modal from '../common/Modal';
import { TASK_CATEGORIES, TASK_PRIORITIES, TASK_STATUSES } from '../../utils/constants';
import { toDateInputValue } from '../../utils/formatters';

const EMPTY_FORM = {
  title: '',
  description: '',
  status: 'Todo',
  priority: 'Medium',
  category: 'General',
  dueDate: '',
  estimatedDuration: 30,
  tagsText: '',
  linkedNotes: [],
};

export const TaskModal = ({ isOpen, onClose, onSave, task, availableNotes = [], saving = false }) => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  useEffect(() => {
    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        status: task.status || 'Todo',
        priority: task.priority || 'Medium',
        category: task.category || 'General',
        dueDate: toDateInputValue(task.dueDate),
        estimatedDuration: task.estimatedDuration || 30,
        tagsText: (task.tags || []).join(', '),
        linkedNotes: (task.linkedNotes || []).map((n) => (typeof n === 'object' ? n._id : n)),
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setError('');
  }, [task, isOpen]);

  const toggleNoteLink = (noteId) => {
    setForm((prev) => ({
      ...prev,
      linkedNotes: prev.linkedNotes.includes(noteId)
        ? prev.linkedNotes.filter((id) => id !== noteId)
        : [...prev.linkedNotes, noteId],
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Task title is required.');
      return;
    }
    const tags = form.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    onSave({
      title: form.title.trim(),
      description: form.description.trim(),
      status: form.status,
      priority: form.priority,
      category: form.category.trim() || 'General',
      dueDate: form.dueDate || null,
      estimatedDuration: Number(form.estimatedDuration) || 30,
      tags,
      linkedNotes: form.linkedNotes,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={task ? 'Edit Task' : 'Create New Task'}
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="task-modal-form" className="btn btn-primary" disabled={saving}>
            {saving && <Loader2 size={15} className="spin" />}
            {task ? 'Save Changes' : 'Create Task'}
          </button>
        </>
      }
    >
      <form id="task-modal-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {error && <div className="auth-alert">{error}</div>}

        <div className="form-group">
          <label className="form-label" htmlFor="task-title">Title *</label>
          <input
            id="task-title"
            className="input"
            placeholder="e.g., Build Authentication API"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            maxLength={160}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="task-desc">Description</label>
          <textarea
            id="task-desc"
            className="textarea"
            placeholder="Add context, acceptance criteria, or key steps…"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            maxLength={4000}
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label" htmlFor="task-status">Status</label>
            <select
              id="task-status"
              className="select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="task-priority">Priority</label>
            <select
              id="task-priority"
              className="select"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label" htmlFor="task-category">Category</label>
            <select
              id="task-category"
              className="select"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {TASK_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="task-due">Due date</label>
            <input
              id="task-due"
              type="date"
              className="input"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label" htmlFor="task-est">Estimated duration (minutes)</label>
            <input
              id="task-est"
              type="number"
              min={1}
              max={1440}
              className="input"
              value={form.estimatedDuration}
              onChange={(e) => setForm({ ...form, estimatedDuration: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="task-tags">Tags (comma separated)</label>
            <input
              id="task-tags"
              className="input"
              placeholder="jwt, backend, mern"
              value={form.tagsText}
              onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Link2 size={15} style={{ color: 'var(--primary)' }} />
            Linked Smart Notes ({form.linkedNotes.length} selected)
          </label>
          {availableNotes.length === 0 ? (
            <p className="form-hint">No notes created yet. Create notes in Smart Notes to link them here.</p>
          ) : (
            <div className="note-picker-list">
              {availableNotes.map((note) => {
                const checked = form.linkedNotes.includes(note._id);
                return (
                  <label key={note._id} className="note-picker-item">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleNoteLink(note._id)}
                    />
                    <FileText size={14} style={{ color: checked ? 'var(--primary)' : 'var(--text-subtle)', flexShrink: 0 }} />
                    <span style={{ flex: 1, fontWeight: checked ? 600 : 400 }}>{note.title}</span>
                    <span className="badge badge-neutral">{note.category}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default TaskModal;

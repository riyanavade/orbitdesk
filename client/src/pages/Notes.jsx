import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bold,
  Check,
  Code,
  ExternalLink,
  Eye,
  FileText,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  PenLine,
  Pin,
  Plus,
  Save,
  Search,
  Star,
  Trash2,
  Unlink,
} from 'lucide-react';
import { noteService } from '../services/noteService';
import { taskService } from '../services/taskService';
import { getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useDebounce, useDocumentTitle } from '../hooks/useDebounce';
import SafeMarkdown from '../components/common/SafeMarkdown';
import ConfirmModal from '../components/common/ConfirmModal';
import EmptyState from '../components/common/EmptyState';
import { NOTE_CATEGORIES, STATUS_BADGE_MAP } from '../utils/constants';
import { formatRelativeTime } from '../utils/formatters';
import '../styles/notes.css';

export const Notes = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  useDocumentTitle('Smart Notes');

  const [notes, setNotes] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 280);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [quickFilter, setQuickFilter] = useState('all'); // all | pinned | favourite

  const [draft, setDraft] = useState({ title: '', content: '', category: 'General', tagsText: '' });
  const [isDirty, setIsDirty] = useState(false);
  const [saveState, setSaveState] = useState('saved'); // saved | saving | unsaved | error
  const [mode, setMode] = useState('edit'); // edit | preview
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const textareaRef = useRef(null);
  const autosaveTimerRef = useRef(null);

  const selectedNote = notes.find((n) => n._id === selectedId) || null;

  const loadData = useCallback(async () => {
    try {
      const params = { limit: 100 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (categoryFilter !== 'All') params.category = categoryFilter;
      if (quickFilter === 'pinned') params.pinned = 'true';
      if (quickFilter === 'favourite') params.favourite = 'true';

      const [notesRes, tasksRes] = await Promise.all([
        noteService.getNotes(params),
        taskService.getTasks({ limit: 100 }),
      ]);
      setNotes(notesRes.data.notes);
      setTasks(tasksRes.data.tasks);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load notes.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, categoryFilter, quickFilter, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Select note from URL ?noteId= or default to first note
  useEffect(() => {
    const noteIdParam = searchParams.get('noteId');
    if (noteIdParam && notes.some((n) => n._id === noteIdParam)) {
      setSelectedId(noteIdParam);
      searchParams.delete('noteId');
      setSearchParams(searchParams, { replace: true });
    } else if (!selectedId && notes.length > 0) {
      setSelectedId(notes[0]._id);
    } else if (selectedId && notes.length > 0 && !notes.some((n) => n._id === selectedId)) {
      setSelectedId(notes[0]._id);
    }
  }, [notes, selectedId, searchParams, setSearchParams]);

  // Sync draft when switching selected note
  useEffect(() => {
    if (selectedNote) {
      setDraft({
        title: selectedNote.title || '',
        content: selectedNote.content || '',
        category: selectedNote.category || 'General',
        tagsText: (selectedNote.tags || []).join(', '),
      });
      setIsDirty(false);
      setSaveState('saved');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const persistDraft = useCallback(
    async (noteId, currentDraft, { silent = false } = {}) => {
      if (!noteId || !currentDraft.title.trim()) return;
      setSaveState('saving');
      try {
        const tags = currentDraft.tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
        const res = await noteService.updateNote(noteId, {
          title: currentDraft.title.trim(),
          content: currentDraft.content,
          category: currentDraft.category,
          tags,
        });
        setNotes((prev) => prev.map((n) => (n._id === noteId ? res.data.note : n)));
        setIsDirty(false);
        setSaveState('saved');
        if (!silent) toast.success('Note saved.');
      } catch (err) {
        setSaveState('error');
        if (!silent) toast.error(getApiErrorMessage(err, 'Could not save note.'));
      }
    },
    [toast]
  );

  // Debounced autosave
  useEffect(() => {
    if (!isDirty || !selectedId) return undefined;
    setSaveState('unsaved');
    clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      persistDraft(selectedId, draft, { silent: true });
    }, 1100);
    return () => clearTimeout(autosaveTimerRef.current);
  }, [draft, isDirty, selectedId, persistDraft]);

  const handleCreateNote = async () => {
    try {
      const res = await noteService.createNote({
        title: 'Untitled Note',
        content: '',
        category: categoryFilter !== 'All' ? categoryFilter : 'General',
      });
      const created = res.data.note;
      setNotes((prev) => [created, ...prev]);
      setSelectedId(created._id);
      setMode('edit');
      toast.success('New note created.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to create note.'));
    }
  };

  const handleTogglePin = async (note) => {
    try {
      const res = await noteService.togglePin(note._id);
      setNotes((prev) =>
        prev
          .map((n) => (n._id === note._id ? { ...n, isPinned: res.data.note.isPinned } : n))
          .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
      );
      toast.success(res.data.message);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleToggleFavourite = async (note) => {
    try {
      const res = await noteService.toggleFavourite(note._id);
      setNotes((prev) =>
        prev.map((n) => (n._id === note._id ? { ...n, isFavourite: res.data.note.isFavourite } : n))
      );
      toast.success(res.data.message);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDeleteNote = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await noteService.deleteNote(deleteTarget._id);
      setNotes((prev) => {
        const remaining = prev.filter((n) => n._id !== deleteTarget._id);
        if (selectedId === deleteTarget._id) {
          setSelectedId(remaining[0]?._id || null);
        }
        return remaining;
      });
      setDeleteTarget(null);
      toast.success('Note deleted.');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete note.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleLinkTask = async (taskId) => {
    if (!taskId || !selectedNote) return;
    try {
      await taskService.linkNote(taskId, selectedNote._id);
      await loadData();
      toast.success('Linked note to task.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleUnlinkTask = async (taskId) => {
    if (!selectedNote) return;
    try {
      await taskService.unlinkNote(taskId, selectedNote._id);
      await loadData();
      toast.success('Removed link from task.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const applyFormat = (before, after = '', fallback = 'text') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = draft.content.slice(start, end) || fallback;
    const next = draft.content.slice(0, start) + before + selected + after + draft.content.slice(end);
    setDraft((prev) => ({ ...prev, content: next }));
    setIsDirty(true);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const unlinkedTasks = selectedNote
    ? tasks.filter((t) => !(selectedNote.linkedTasks || []).some((lt) => lt._id === t._id))
    : [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Smart Notes</h1>
          <p className="page-subtitle">
            Structured Markdown notes with autosave, pinning, safe preview, and linked task context.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleCreateNote}>
          <Plus size={16} /> New Note
        </button>
      </div>

      <div className="notes-workspace">
        {/* Sidebar List */}
        <div className="card notes-list-panel">
          <div style={{ padding: '0.85rem', borderBottom: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <div className="input-with-icon">
              <Search size={15} className="input-icon" />
              <input
                className="input"
                placeholder="Search notes…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search notes"
              />
            </div>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <select
                className="select"
                style={{ flex: 1, padding: '0.4rem 0.65rem', fontSize: '0.82rem' }}
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter notes by category"
              >
                <option value="All">All Categories</option>
                {NOTE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                className="select"
                style={{ width: 'auto', padding: '0.4rem 0.65rem', fontSize: '0.82rem' }}
                value={quickFilter}
                onChange={(e) => setQuickFilter(e.target.value)}
                aria-label="Filter pinned or favourites"
              >
                <option value="all">All</option>
                <option value="pinned">Pinned</option>
                <option value="favourite">Favourites</option>
              </select>
            </div>
          </div>

          <div className="notes-list-scroll">
            {loading ? (
              <div style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.86rem', textAlign: 'center' }}>
                Loading notes…
              </div>
            ) : notes.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No notes yet"
                description="Capture your first insight or reference note."
                action={
                  <button type="button" className="btn btn-solid btn-sm" onClick={handleCreateNote}>
                    <Plus size={14} /> Create note
                  </button>
                }
              />
            ) : (
              notes.map((note) => (
                <button
                  key={note._id}
                  type="button"
                  className={`note-list-item ${note._id === selectedId ? 'active' : ''}`}
                  onClick={() => setSelectedId(note._id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, width: '100%' }}>
                    <span
                      style={{
                        fontWeight: 700,
                        fontSize: '0.9rem',
                        color: 'var(--text-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {note.title}
                    </span>
                    <span style={{ display: 'inline-flex', gap: 4, flexShrink: 0 }}>
                      {note.isPinned && <Pin size={12} style={{ color: 'var(--primary)' }} />}
                      {note.isFavourite && <Star size={12} style={{ color: 'var(--warning)', fill: 'var(--warning)' }} />}
                    </span>
                  </div>
                  <p
                    style={{
                      fontSize: '0.79rem',
                      color: 'var(--text-muted)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      width: '100%',
                    }}
                  >
                    {note.content?.trim() || 'Empty note…'}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginTop: 2 }}>
                    <span className="badge badge-neutral">{note.category}</span>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-subtle)' }}>
                      {note.linkedTasks?.length > 0 && (
                        <span style={{ marginRight: 6, color: 'var(--primary)', fontWeight: 600 }}>
                          {note.linkedTasks.length} task{note.linkedTasks.length > 1 ? 's' : ''}
                        </span>
                      )}
                      {formatRelativeTime(note.updatedAt)}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Editor Panel */}
        <div className="card note-editor-panel">
          {!selectedNote ? (
            <EmptyState
              icon={PenLine}
              title="Select or create a note"
              description="Your notes support Markdown headings, bold, italic, code, and lists — rendered safely."
              action={
                <button type="button" className="btn btn-primary" onClick={handleCreateNote}>
                  <Plus size={15} /> Create Note
                </button>
              }
            />
          ) : (
            <>
              <div style={{ padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span className="save-pill">
                    {saveState === 'saving' && <><Loader2 size={13} className="spin" /> Saving…</>}
                    {saveState === 'saved' && <><Check size={13} style={{ color: 'var(--accent)' }} /> Saved</>}
                    {saveState === 'unsaved' && <>Unsaved changes…</>}
                    {saveState === 'error' && <span style={{ color: 'var(--danger)' }}>Save failed</span>}
                  </span>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${selectedNote.isPinned ? 'btn-solid' : 'btn-secondary'}`}
                      onClick={() => handleTogglePin(selectedNote)}
                      title={selectedNote.isPinned ? 'Unpin note' : 'Pin note'}
                    >
                      <Pin size={14} /> {selectedNote.isPinned ? 'Pinned' : 'Pin'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-icon btn-sm"
                      onClick={() => handleToggleFavourite(selectedNote)}
                      title={selectedNote.isFavourite ? 'Remove favourite' : 'Mark favourite'}
                      aria-label="Toggle favourite"
                    >
                      <Star
                        size={15}
                        style={
                          selectedNote.isFavourite
                            ? { color: 'var(--warning)', fill: 'var(--warning)' }
                            : undefined
                        }
                      />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => persistDraft(selectedNote._id, draft)}
                      disabled={saveState === 'saving'}
                    >
                      <Save size={14} /> Save
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-ghost btn-icon btn-sm"
                      onClick={() => setDeleteTarget(selectedNote)}
                      title="Delete note"
                      aria-label="Delete note"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <input
                  className="note-title-input"
                  value={draft.title}
                  placeholder="Note title…"
                  maxLength={160}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, title: e.target.value }));
                    setIsDirty(true);
                  }}
                />

                <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <select
                    className="select"
                    style={{ width: 'auto', padding: '0.35rem 0.65rem', fontSize: '0.82rem' }}
                    value={draft.category}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, category: e.target.value }));
                      setIsDirty(true);
                    }}
                  >
                    {NOTE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <input
                    className="input"
                    style={{ flex: 1, minWidth: 160, padding: '0.35rem 0.65rem', fontSize: '0.82rem' }}
                    placeholder="Tags (comma separated, e.g. jwt, express)"
                    value={draft.tagsText}
                    onChange={(e) => {
                      setDraft((prev) => ({ ...prev, tagsText: e.target.value }));
                      setIsDirty(true);
                    }}
                  />
                </div>
              </div>

              <div className="format-toolbar">
                <div className="segmented" style={{ marginRight: '0.5rem' }}>
                  <button
                    type="button"
                    className={`segmented-btn ${mode === 'edit' ? 'active' : ''}`}
                    onClick={() => setMode('edit')}
                  >
                    <PenLine size={13} /> Write
                  </button>
                  <button
                    type="button"
                    className={`segmented-btn ${mode === 'preview' ? 'active' : ''}`}
                    onClick={() => setMode('preview')}
                  >
                    <Eye size={13} /> Preview
                  </button>
                </div>

                {mode === 'edit' && (
                  <>
                    <button type="button" className="btn btn-ghost btn-icon btn-sm" title="Heading" onClick={() => applyFormat('## ', '', 'Heading')}>
                      <Heading2 size={15} />
                    </button>
                    <button type="button" className="btn btn-ghost btn-icon btn-sm" title="Bold" onClick={() => applyFormat('**', '**', 'bold text')}>
                      <Bold size={15} />
                    </button>
                    <button type="button" className="btn btn-ghost btn-icon btn-sm" title="Italic" onClick={() => applyFormat('*', '*', 'italic text')}>
                      <Italic size={15} />
                    </button>
                    <button type="button" className="btn btn-ghost btn-icon btn-sm" title="Bullet list" onClick={() => applyFormat('- ', '', 'list item')}>
                      <List size={15} />
                    </button>
                    <button type="button" className="btn btn-ghost btn-icon btn-sm" title="Numbered list" onClick={() => applyFormat('1. ', '', 'step')}>
                      <ListOrdered size={15} />
                    </button>
                    <button type="button" className="btn btn-ghost btn-icon btn-sm" title="Inline code" onClick={() => applyFormat('`', '`', 'code')}>
                      <Code size={15} />
                    </button>
                  </>
                )}
              </div>

              {mode === 'edit' ? (
                <textarea
                  ref={textareaRef}
                  className="note-textarea"
                  placeholder="Write your notes here… Use ## Headings, **bold**, *italic*, - bullet lists, or `code`."
                  value={draft.content}
                  onChange={(e) => {
                    setDraft((prev) => ({ ...prev, content: e.target.value }));
                    setIsDirty(true);
                  }}
                />
              ) : (
                <div className="note-preview-box">
                  <SafeMarkdown content={draft.content} />
                </div>
              )}

              {/* Bi-directional Related Tasks */}
              <div style={{ borderTop: '1px solid var(--border)', padding: '1rem 1.25rem', background: 'var(--bg-surface-alt)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: '0.65rem' }}>
                  <h3 style={{ fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Link2 size={15} style={{ color: 'var(--primary)' }} />
                    Related Tasks ({selectedNote.linkedTasks?.length || 0})
                  </h3>
                  {unlinkedTasks.length > 0 && (
                    <select
                      className="select"
                      style={{ width: 'auto', padding: '0.3rem 0.65rem', fontSize: '0.8rem' }}
                      defaultValue=""
                      onChange={(e) => {
                        handleLinkTask(e.target.value);
                        e.target.value = '';
                      }}
                    >
                      <option value="">+ Link to a task…</option>
                      {unlinkedTasks.map((t) => (
                        <option key={t._id} value={t._id}>{t.title}</option>
                      ))}
                    </select>
                  )}
                </div>

                {(selectedNote.linkedTasks || []).length === 0 ? (
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Not connected to any tasks yet. Link a task above to jump seamlessly between execution and knowledge.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {selectedNote.linkedTasks.map((task) => (
                      <div
                        key={task._id}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '0.35rem 0.6rem',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border)',
                          fontSize: '0.82rem',
                        }}
                      >
                        <Link
                          to={`/tasks?taskId=${task._id}`}
                          style={{ fontWeight: 600, color: 'var(--text-primary)', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                        >
                          {task.title}
                          <ExternalLink size={11} style={{ color: 'var(--text-subtle)' }} />
                        </Link>
                        <span className={`badge ${STATUS_BADGE_MAP[task.status] || 'badge-neutral'}`}>
                          {task.status}
                        </span>
                        <button
                          type="button"
                          className="toast-close"
                          title="Unlink task"
                          onClick={() => handleUnlinkTask(task._id)}
                        >
                          <Unlink size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteNote}
        title="Delete note?"
        message={`Delete "${deleteTarget?.title || ''}"? Links from any tasks will also be removed cleanly.`}
        confirmLabel="Delete Note"
        loading={deleting}
      />
    </div>
  );
};

export default Notes;

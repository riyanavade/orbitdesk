import Note from '../models/Note.js';
import Task from '../models/Task.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { escapeRegex, normalizeTags } from '../utils/helpers.js';

export const getNotes = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { search, category, pinned, favourite, page = 1, limit = 50 } = req.query;

  const query = { userId };

  if (category && category !== 'All') {
    query.category = category;
  }
  if (pinned === 'true') {
    query.isPinned = true;
  }
  if (favourite === 'true') {
    query.isFavourite = true;
  }
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ title: regex }, { content: regex }, { category: regex }, { tags: regex }];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [notes, total, categories, tasks] = await Promise.all([
    Note.find(query)
      .sort({ isPinned: -1, updatedAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Note.countDocuments(query),
    Note.distinct('category', { userId }),
    Task.find({ userId, linkedNotes: { $exists: true, $ne: [] } })
      .select('title status priority linkedNotes dueDate')
      .lean(),
  ]);

  const linkedTasksMap = new Map();
  for (const task of tasks) {
    for (const noteId of task.linkedNotes || []) {
      const key = String(noteId);
      if (!linkedTasksMap.has(key)) linkedTasksMap.set(key, []);
      linkedTasksMap.get(key).push({
        _id: task._id,
        title: task.title,
        status: task.status,
        priority: task.priority,
        dueDate: task.dueDate,
      });
    }
  }

  const enrichedNotes = notes.map((note) => ({
    ...note,
    linkedTasks: linkedTasksMap.get(String(note._id)) || [],
  }));

  res.status(200).json({
    success: true,
    data: {
      notes: enrichedNotes,
      categories: categories.filter(Boolean).sort(),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
});

export const createNote = asyncHandler(async (req, res) => {
  const {
    title,
    content = '',
    category = 'General',
    tags = [],
    isPinned = false,
    isFavourite = false,
  } = req.body;

  const note = await Note.create({
    userId: req.user._id,
    title: title.trim(),
    content,
    category: category?.trim() || 'General',
    tags: normalizeTags(tags),
    isPinned: Boolean(isPinned),
    isFavourite: Boolean(isFavourite),
  });

  res.status(201).json({
    success: true,
    message: 'Note created successfully.',
    data: {
      note: {
        ...note.toJSON(),
        linkedTasks: [],
      },
    },
  });
});

export const getNoteById = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const note = await Note.findOne({ _id: req.params.id, userId }).lean();

  if (!note) {
    throw new ApiError(404, 'Note not found.');
  }

  const linkedTasks = await Task.find({ userId, linkedNotes: note._id })
    .select('title status priority dueDate category')
    .lean();

  res.status(200).json({
    success: true,
    data: {
      note: {
        ...note,
        linkedTasks,
      },
    },
  });
});

export const updateNote = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const note = await Note.findOne({ _id: req.params.id, userId });

  if (!note) {
    throw new ApiError(404, 'Note not found.');
  }

  const allowedFields = ['title', 'content', 'category', 'isPinned', 'isFavourite'];
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      if (field === 'title') {
        note.title = req.body.title.trim();
      } else if (field === 'category') {
        note.category = req.body.category?.trim() || 'General';
      } else {
        note[field] = req.body[field];
      }
    }
  }

  if (Object.prototype.hasOwnProperty.call(req.body, 'tags')) {
    note.tags = normalizeTags(req.body.tags);
  }

  await note.save();

  const linkedTasks = await Task.find({ userId, linkedNotes: note._id })
    .select('title status priority dueDate category')
    .lean();

  res.status(200).json({
    success: true,
    message: 'Note saved.',
    data: {
      note: {
        ...note.toJSON(),
        linkedTasks,
      },
    },
  });
});

export const deleteNote = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const note = await Note.findOneAndDelete({ _id: req.params.id, userId });

  if (!note) {
    throw new ApiError(404, 'Note not found.');
  }

  // Clean up dangling references from tasks owned by this user
  await Task.updateMany({ userId, linkedNotes: note._id }, { $pull: { linkedNotes: note._id } });

  res.status(200).json({
    success: true,
    message: 'Note deleted successfully.',
    data: { id: note._id },
  });
});

export const togglePin = asyncHandler(async (req, res) => {
  const note = await Note.findOne({ _id: req.params.id, userId: req.user._id });
  if (!note) {
    throw new ApiError(404, 'Note not found.');
  }
  note.isPinned = !note.isPinned;
  await note.save();

  res.status(200).json({
    success: true,
    message: note.isPinned ? 'Note pinned.' : 'Note unpinned.',
    data: { note },
  });
});

export const toggleFavourite = asyncHandler(async (req, res) => {
  const note = await Note.findOne({ _id: req.params.id, userId: req.user._id });
  if (!note) {
    throw new ApiError(404, 'Note not found.');
  }
  note.isFavourite = !note.isFavourite;
  await note.save();

  res.status(200).json({
    success: true,
    message: note.isFavourite ? 'Added to favourites.' : 'Removed from favourites.',
    data: { note },
  });
});

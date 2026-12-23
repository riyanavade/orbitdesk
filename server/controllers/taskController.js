import Task from '../models/Task.js';
import Note from '../models/Note.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { escapeRegex, normalizeTags } from '../utils/helpers.js';

const verifyUserNotes = async (userId, noteIds = []) => {
  if (!Array.isArray(noteIds) || noteIds.length === 0) return [];
  const uniqueIds = [...new Set(noteIds.map(String))];
  const notes = await Note.find({ _id: { $in: uniqueIds }, userId }).select('_id');
  if (notes.length !== uniqueIds.length) {
    throw new ApiError(400, 'One or more linked notes do not exist or do not belong to you.');
  }
  return notes.map((n) => n._id);
};

const populateTaskNotes = (query) =>
  query.populate({
    path: 'linkedNotes',
    select: 'title category isPinned isFavourite updatedAt',
  });

export const getTasks = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const {
    search,
    status,
    priority,
    category,
    filter,
    sortBy = 'createdAt',
    order = 'desc',
    page = 1,
    limit = 50,
  } = req.query;

  const query = { userId };

  if (status && ['Todo', 'In Progress', 'Completed'].includes(status)) {
    query.status = status;
  }
  if (priority && ['Low', 'Medium', 'High', 'Urgent'].includes(priority)) {
    query.priority = priority;
  }
  if (category && category !== 'All') {
    query.category = category;
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ title: regex }, { description: regex }, { category: regex }, { tags: regex }];
  }

  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);

  if (filter === 'overdue') {
    query.status = { $ne: 'Completed' };
    query.dueDate = { $lt: startOfToday, $ne: null };
  } else if (filter === 'upcoming') {
    query.status = { $ne: 'Completed' };
    query.dueDate = { $gte: startOfToday };
  } else if (filter === 'today') {
    query.dueDate = { $gte: startOfToday, $lte: endOfToday };
  }

  const allowedSorts = ['createdAt', 'updatedAt', 'dueDate', 'priority', 'title', 'status'];
  const sortField = allowedSorts.includes(sortBy) ? sortBy : 'createdAt';
  const sortDir = order === 'asc' ? 1 : -1;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [tasks, total, categories] = await Promise.all([
    populateTaskNotes(
      Task.find(query)
        .sort({ [sortField]: sortDir, createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
    ).lean(),
    Task.countDocuments(query),
    Task.distinct('category', { userId }),
  ]);

  const sanitizedTasks = tasks.map((task) => ({
    ...task,
    linkedNotes: (task.linkedNotes || []).filter(Boolean),
  }));

  res.status(200).json({
    success: true,
    data: {
      tasks: sanitizedTasks,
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

export const createTask = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const {
    title,
    description = '',
    status = 'Todo',
    priority = 'Medium',
    category = 'General',
    dueDate = null,
    estimatedDuration = 30,
    tags = [],
    linkedNotes = [],
  } = req.body;

  const validNoteIds = await verifyUserNotes(userId, linkedNotes);

  const task = await Task.create({
    userId,
    title: title.trim(),
    description: description.trim(),
    status,
    priority,
    category: category?.trim() || 'General',
    dueDate: dueDate ? new Date(dueDate) : null,
    estimatedDuration: Number(estimatedDuration) || 30,
    tags: normalizeTags(tags),
    linkedNotes: validNoteIds,
    completedAt: status === 'Completed' ? new Date() : null,
  });

  await task.populate({
    path: 'linkedNotes',
    select: 'title category isPinned isFavourite updatedAt',
  });

  res.status(201).json({
    success: true,
    message: 'Task created successfully.',
    data: { task },
  });
});

export const getTaskById = asyncHandler(async (req, res) => {
  const task = await populateTaskNotes(
    Task.findOne({ _id: req.params.id, userId: req.user._id })
  );

  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  const obj = task.toJSON();
  obj.linkedNotes = (obj.linkedNotes || []).filter(Boolean);

  res.status(200).json({
    success: true,
    data: { task: obj },
  });
});

export const updateTask = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const task = await Task.findOne({ _id: req.params.id, userId });

  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  const allowedFields = ['title', 'description', 'status', 'priority', 'category', 'dueDate', 'estimatedDuration'];
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      if (field === 'dueDate') {
        task.dueDate = req.body.dueDate ? new Date(req.body.dueDate) : null;
      } else if (field === 'category') {
        task.category = req.body.category?.trim() || 'General';
      } else if (field === 'title' || field === 'description') {
        task[field] = typeof req.body[field] === 'string' ? req.body[field].trim() : task[field];
      } else if (field === 'estimatedDuration') {
        task.estimatedDuration = req.body.estimatedDuration ? Number(req.body.estimatedDuration) : task.estimatedDuration;
      } else {
        task[field] = req.body[field];
      }
    }
  }

  if (Object.prototype.hasOwnProperty.call(req.body, 'tags')) {
    task.tags = normalizeTags(req.body.tags);
  }

  if (Object.prototype.hasOwnProperty.call(req.body, 'linkedNotes')) {
    task.linkedNotes = await verifyUserNotes(userId, req.body.linkedNotes);
  }

  if (req.body.status === 'Completed' && !task.completedAt) {
    task.completedAt = new Date();
  } else if (req.body.status && req.body.status !== 'Completed') {
    task.completedAt = null;
  }

  await task.save();
  await task.populate({
    path: 'linkedNotes',
    select: 'title category isPinned isFavourite updatedAt',
  });

  const obj = task.toJSON();
  obj.linkedNotes = (obj.linkedNotes || []).filter(Boolean);

  res.status(200).json({
    success: true,
    message: 'Task updated successfully.',
    data: { task: obj },
  });
});

export const updateTaskStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const task = await Task.findOne({ _id: req.params.id, userId: req.user._id });

  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  task.status = status;
  task.completedAt = status === 'Completed' ? new Date() : null;
  await task.save();
  await task.populate({
    path: 'linkedNotes',
    select: 'title category isPinned isFavourite updatedAt',
  });

  res.status(200).json({
    success: true,
    message: 'Task status updated.',
    data: { task },
  });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user._id });

  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  res.status(200).json({
    success: true,
    message: 'Task deleted successfully.',
    data: { id: task._id },
  });
});

export const linkNoteToTask = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { id, noteId } = req.params;

  const [task, note] = await Promise.all([
    Task.findOne({ _id: id, userId }),
    Note.findOne({ _id: noteId, userId }).select('_id title'),
  ]);

  if (!task) throw new ApiError(404, 'Task not found.');
  if (!note) throw new ApiError(404, 'Note not found.');

  if (!task.linkedNotes.some((nid) => String(nid) === String(note._id))) {
    task.linkedNotes.push(note._id);
    await task.save();
  }

  await task.populate({
    path: 'linkedNotes',
    select: 'title category isPinned isFavourite updatedAt',
  });

  res.status(200).json({
    success: true,
    message: 'Note linked to task.',
    data: { task },
  });
});

export const unlinkNoteFromTask = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { id, noteId } = req.params;

  const task = await Task.findOneAndUpdate(
    { _id: id, userId },
    { $pull: { linkedNotes: noteId } },
    { new: true }
  ).populate({
    path: 'linkedNotes',
    select: 'title category isPinned isFavourite updatedAt',
  });

  if (!task) throw new ApiError(404, 'Task not found.');

  res.status(200).json({
    success: true,
    message: 'Note unlinked from task.',
    data: { task },
  });
});

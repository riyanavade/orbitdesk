import Reminder from '../models/Reminder.js';
import Task from '../models/Task.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/helpers.js';
import { addSseClient, emitToUser } from '../services/reminderEngine.js';

const populateTask = (query) =>
  query.populate({ path: 'taskId', select: 'title priority status category dueDate' });

export const streamReminders = (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, timestamp: new Date().toISOString() })}\n\n`);

  const removeClient = addSseClient(req.user._id, res);

  req.on('close', () => {
    removeClient();
    res.end();
  });
};

export const getReminders = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { status, search, unacknowledged, limit = 100 } = req.query;

  const query = { userId };
  if (status && ['scheduled', 'triggered', 'completed', 'snoozed'].includes(status)) {
    query.status = status;
  }
  if (unacknowledged === 'true') {
    query.status = 'triggered';
    query.acknowledged = false;
  }
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ title: regex }, { message: regex }];
  }

  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 100));

  const [reminders, unackCount, scheduledCount, triggeredCount, completedCount] = await Promise.all([
    populateTask(
      Reminder.find(query)
        .sort({ remindAt: 1, createdAt: -1 })
        .limit(limitNum)
    ).lean(),
    Reminder.countDocuments({ userId, status: 'triggered', acknowledged: false }),
    Reminder.countDocuments({ userId, status: { $in: ['scheduled', 'snoozed'] } }),
    Reminder.countDocuments({ userId, status: 'triggered' }),
    Reminder.countDocuments({ userId, status: 'completed' }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      reminders,
      counts: {
        unacknowledged: unackCount,
        scheduled: scheduledCount,
        triggered: triggeredCount,
        completed: completedCount,
      },
    },
  });
});

export const createReminder = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const {
    title,
    message = '',
    remindAt,
    repeat = 'none',
    sound = 'chime',
    taskId = null,
  } = req.body;

  if (taskId) {
    const task = await Task.findOne({ _id: taskId, userId }).select('_id');
    if (!task) {
      throw new ApiError(404, 'Linked task not found.');
    }
  }

  const remindDate = new Date(remindAt);
  if (Number.isNaN(remindDate.getTime())) {
    throw new ApiError(400, 'Please provide a valid reminder date and time.');
  }

  const reminder = await Reminder.create({
    userId,
    title: title.trim(),
    message: message.trim(),
    remindAt: remindDate,
    repeat,
    sound,
    taskId: taskId || null,
    status: 'scheduled',
    notified: false,
    acknowledged: false,
  });

  await reminder.populate({ path: 'taskId', select: 'title priority status category dueDate' });
  emitToUser(userId, 'reminder_updated', { action: 'created', reminder: reminder.toJSON() });

  res.status(201).json({
    success: true,
    message: 'Reminder scheduled.',
    data: { reminder },
  });
});

export const updateReminder = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const reminder = await Reminder.findOne({ _id: req.params.id, userId });
  if (!reminder) throw new ApiError(404, 'Reminder not found.');

  if (req.body.title !== undefined) reminder.title = req.body.title.trim();
  if (req.body.message !== undefined) reminder.message = req.body.message.trim();
  if (req.body.repeat !== undefined) reminder.repeat = req.body.repeat;
  if (req.body.sound !== undefined) reminder.sound = req.body.sound;

  if (req.body.taskId !== undefined) {
    if (req.body.taskId) {
      const task = await Task.findOne({ _id: req.body.taskId, userId }).select('_id');
      if (!task) throw new ApiError(404, 'Linked task not found.');
      reminder.taskId = task._id;
    } else {
      reminder.taskId = null;
    }
  }

  if (req.body.remindAt !== undefined) {
    const nextDate = new Date(req.body.remindAt);
    if (Number.isNaN(nextDate.getTime())) {
      throw new ApiError(400, 'Please provide a valid reminder date and time.');
    }
    reminder.remindAt = nextDate;
    // Re-arm notification if rescheduled
    if (reminder.status !== 'completed') {
      reminder.status = 'scheduled';
      reminder.notified = false;
      reminder.acknowledged = false;
      reminder.triggeredAt = null;
    }
  }

  await reminder.save();
  await reminder.populate({ path: 'taskId', select: 'title priority status category dueDate' });
  emitToUser(userId, 'reminder_updated', { action: 'updated', reminder: reminder.toJSON() });

  res.status(200).json({
    success: true,
    message: 'Reminder updated.',
    data: { reminder },
  });
});

export const snoozeReminder = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const minutes = Math.min(1440, Math.max(1, Number(req.body.minutes) || 10));

  const reminder = await Reminder.findOne({ _id: req.params.id, userId });
  if (!reminder) throw new ApiError(404, 'Reminder not found.');

  reminder.remindAt = new Date(Date.now() + minutes * 60 * 1000);
  reminder.status = 'snoozed';
  reminder.notified = false;
  reminder.acknowledged = true;
  reminder.triggeredAt = null;
  await reminder.save();
  await reminder.populate({ path: 'taskId', select: 'title priority status category dueDate' });
  emitToUser(userId, 'reminder_updated', { action: 'snoozed', reminder: reminder.toJSON() });

  res.status(200).json({
    success: true,
    message: `Snoozed for ${minutes} minute${minutes > 1 ? 's' : ''}.`,
    data: { reminder },
  });
});

export const acknowledgeReminder = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const reminder = await Reminder.findOneAndUpdate(
    { _id: req.params.id, userId },
    { $set: { acknowledged: true } },
    { new: true }
  ).populate({ path: 'taskId', select: 'title priority status category dueDate' });

  if (!reminder) throw new ApiError(404, 'Reminder not found.');
  emitToUser(userId, 'reminder_updated', { action: 'acknowledged', reminder: reminder.toJSON() });

  res.status(200).json({
    success: true,
    message: 'Reminder dismissed.',
    data: { reminder },
  });
});

export const completeReminder = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const reminder = await Reminder.findOneAndUpdate(
    { _id: req.params.id, userId },
    { $set: { status: 'completed', acknowledged: true, notified: true, completedAt: new Date() } },
    { new: true }
  ).populate({ path: 'taskId', select: 'title priority status category dueDate' });

  if (!reminder) throw new ApiError(404, 'Reminder not found.');
  emitToUser(userId, 'reminder_updated', { action: 'completed', reminder: reminder.toJSON() });

  res.status(200).json({
    success: true,
    message: 'Reminder marked as done.',
    data: { reminder },
  });
});

export const deleteReminder = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const reminder = await Reminder.findOneAndDelete({ _id: req.params.id, userId });
  if (!reminder) throw new ApiError(404, 'Reminder not found.');
  emitToUser(userId, 'reminder_updated', { action: 'deleted', id: String(reminder._id) });

  res.status(200).json({
    success: true,
    message: 'Reminder deleted.',
    data: { id: reminder._id },
  });
});

import FocusSession from '../models/FocusSession.js';
import Task from '../models/Task.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const DEFAULT_DURATIONS = {
  focus: 25 * 60,
  short_break: 5 * 60,
  long_break: 15 * 60,
};

const computeElapsedSeconds = (session, now = new Date()) => {
  const endRef = session.pausedAt ? new Date(session.pausedAt) : now;
  const rawSeconds = Math.floor((endRef.getTime() - new Date(session.startedAt).getTime()) / 1000);
  const net = rawSeconds - (session.accumulatedPausedSeconds || 0);
  return Math.max(0, Math.min(net, 14400));
};

export const startSession = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { taskId = null, sessionType = 'focus', plannedDuration } = req.body;

  if (taskId) {
    const task = await Task.findOne({ _id: taskId, userId }).select('_id');
    if (!task) {
      throw new ApiError(404, 'Selected task not found.');
    }
  }

  // Cancel any leftover active/paused sessions for this user so only one runs at a time
  const existingActive = await FocusSession.find({
    userId,
    status: { $in: ['active', 'paused'] },
  });

  const now = new Date();
  for (const old of existingActive) {
    old.status = 'cancelled';
    old.endedAt = now;
    old.duration = computeElapsedSeconds(old, now);
    old.completed = false;
    await old.save();
  }

  const durationSeconds = plannedDuration || DEFAULT_DURATIONS[sessionType] || DEFAULT_DURATIONS.focus;

  const session = await FocusSession.create({
    userId,
    taskId: taskId || null,
    sessionType,
    plannedDuration: durationSeconds,
    duration: 0,
    startedAt: now,
    status: 'active',
    completed: false,
  });

  await session.populate({ path: 'taskId', select: 'title priority status category' });

  res.status(201).json({
    success: true,
    message: 'Focus session started.',
    data: { session },
  });
});

export const pauseSession = asyncHandler(async (req, res) => {
  const session = await FocusSession.findOne({ _id: req.params.id, userId: req.user._id });
  if (!session) throw new ApiError(404, 'Focus session not found.');
  if (session.status !== 'active') {
    throw new ApiError(400, 'Only an active session can be paused.');
  }

  const now = new Date();
  session.pausedAt = now;
  session.status = 'paused';
  session.duration = computeElapsedSeconds(session, now);
  await session.save();
  await session.populate({ path: 'taskId', select: 'title priority status category' });

  res.status(200).json({
    success: true,
    message: 'Focus session paused.',
    data: { session },
  });
});

export const resumeSession = asyncHandler(async (req, res) => {
  const session = await FocusSession.findOne({ _id: req.params.id, userId: req.user._id });
  if (!session) throw new ApiError(404, 'Focus session not found.');
  if (session.status !== 'paused' || !session.pausedAt) {
    throw new ApiError(400, 'Only a paused session can be resumed.');
  }

  const now = new Date();
  const pausedDelta = Math.max(0, Math.floor((now.getTime() - new Date(session.pausedAt).getTime()) / 1000));
  session.accumulatedPausedSeconds = (session.accumulatedPausedSeconds || 0) + pausedDelta;
  session.pausedAt = null;
  session.status = 'active';
  await session.save();
  await session.populate({ path: 'taskId', select: 'title priority status category' });

  res.status(200).json({
    success: true,
    message: 'Focus session resumed.',
    data: { session },
  });
});

export const completeSession = asyncHandler(async (req, res) => {
  const session = await FocusSession.findOne({ _id: req.params.id, userId: req.user._id });
  if (!session) {
    throw new ApiError(404, 'Focus session not found.');
  }

  if (session.status === 'completed' || session.status === 'cancelled') {
    await session.populate({ path: 'taskId', select: 'title priority status category' });
    return res.status(200).json({
      success: true,
      message: 'Session already finalized.',
      data: { session },
    });
  }

  const now = new Date();
  const serverElapsed = computeElapsedSeconds(session, now);
  const clientDuration = typeof req.body.duration === 'number' ? req.body.duration : serverElapsed;
  // Cap duration reasonably around server elapsed time so clients cannot spoof huge times
  const finalDuration = Math.max(0, Math.min(clientDuration, Math.max(serverElapsed + 5, session.plannedDuration)));
  const isCompleted = req.body.completed !== undefined ? Boolean(req.body.completed) : true;

  session.endedAt = now;
  session.pausedAt = null;
  session.duration = finalDuration;
  session.completed = isCompleted;
  session.status = isCompleted ? 'completed' : 'cancelled';
  await session.save();
  await session.populate({ path: 'taskId', select: 'title priority status category' });

  res.status(200).json({
    success: true,
    message: isCompleted ? 'Focus session completed!' : 'Focus session ended.',
    data: { session },
  });
});

export const getActiveSession = asyncHandler(async (req, res) => {
  const session = await FocusSession.findOne({
    userId: req.user._id,
    status: { $in: ['active', 'paused'] },
  })
    .sort({ startedAt: -1 })
    .populate({ path: 'taskId', select: 'title priority status category' });

  res.status(200).json({
    success: true,
    data: { session: session || null },
  });
});

export const getSessions = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const query = { userId, status: { $in: ['completed', 'cancelled'] } };
  if (req.query.sessionType) {
    query.sessionType = req.query.sessionType;
  }

  const [sessions, total] = await Promise.all([
    FocusSession.find(query)
      .sort({ startedAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate({ path: 'taskId', select: 'title priority status category' })
      .lean(),
    FocusSession.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: {
      sessions,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum) || 1,
      },
    },
  });
});

export const getFocusSummary = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const startOfWeek = new Date(startOfToday);
  startOfWeek.setDate(startOfWeek.getDate() - 6);

  const [allFocusSessions] = await Promise.all([
    FocusSession.find({
      userId,
      sessionType: 'focus',
      status: { $in: ['completed', 'cancelled'] },
      duration: { $gt: 0 },
    })
      .select('duration startedAt completed')
      .lean(),
  ]);

  let todaySeconds = 0;
  let todaySessions = 0;
  let weekSeconds = 0;
  let totalSeconds = 0;
  let completedSessions = 0;

  for (const s of allFocusSessions) {
    const started = new Date(s.startedAt);
    totalSeconds += s.duration || 0;
    if (s.completed) completedSessions += 1;
    if (started >= startOfWeek) {
      weekSeconds += s.duration || 0;
    }
    if (started >= startOfToday) {
      todaySeconds += s.duration || 0;
      if (s.completed) todaySessions += 1;
    }
  }

  res.status(200).json({
    success: true,
    data: {
      todaySeconds,
      todayMinutes: Math.round(todaySeconds / 60),
      todaySessions,
      weekMinutes: Math.round(weekSeconds / 60),
      totalMinutes: Math.round(totalSeconds / 60),
      completedSessions,
    },
  });
});

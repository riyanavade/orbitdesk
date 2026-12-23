import Task from '../models/Task.js';
import Note from '../models/Note.js';
import FocusSession from '../models/FocusSession.js';
import asyncHandler from '../utils/asyncHandler.js';

const toDateKey = (date) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getDayLabel = (date) =>
  new Date(date).toLocaleDateString('en-US', { weekday: 'short' });

const buildLastNDays = (days) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const list = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    list.push({
      date: toDateKey(d),
      day: getDayLabel(d),
      fullDate: d,
    });
  }
  return list;
};

export const getDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  const startOfWeek = new Date(startOfToday);
  startOfWeek.setDate(startOfWeek.getDate() - 6);

  const [tasks, notes, sessions] = await Promise.all([
    Task.find({ userId })
      .populate({ path: 'linkedNotes', select: 'title category' })
      .sort({ dueDate: 1, priority: -1, createdAt: -1 })
      .lean(),
    Note.find({ userId })
      .sort({ isPinned: -1, updatedAt: -1 })
      .limit(5)
      .lean(),
    FocusSession.find({
      userId,
      sessionType: 'focus',
      startedAt: { $gte: startOfWeek },
      duration: { $gt: 0 },
    })
      .select('duration startedAt completed status')
      .lean(),
  ]);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const inProgressTasks = tasks.filter((t) => t.status === 'In Progress').length;
  const todoTasks = tasks.filter((t) => t.status === 'Todo').length;
  const pendingTasks = totalTasks - completedTasks;
  const overdueTasks = tasks.filter(
    (t) => t.status !== 'Completed' && t.dueDate && new Date(t.dueDate) < startOfToday
  ).length;

  let todayFocusSeconds = 0;
  let weekFocusSeconds = 0;
  const focusByDay = new Map();
  for (const s of sessions) {
    const key = toDateKey(s.startedAt);
    weekFocusSeconds += s.duration || 0;
    focusByDay.set(key, (focusByDay.get(key) || 0) + (s.duration || 0));
    if (new Date(s.startedAt) >= startOfToday) {
      todayFocusSeconds += s.duration || 0;
    }
  }

  const completedByDay = new Map();
  let weekCompletedCount = 0;
  for (const t of tasks) {
    if (t.status === 'Completed' && t.completedAt && new Date(t.completedAt) >= startOfWeek) {
      const key = toDateKey(t.completedAt);
      completedByDay.set(key, (completedByDay.get(key) || 0) + 1);
      weekCompletedCount += 1;
    }
  }

  const days = buildLastNDays(7);
  const weeklyMomentum = days.map(({ date, day }) => ({
    date,
    day,
    completed: completedByDay.get(date) || 0,
    focusMinutes: Math.round((focusByDay.get(date) || 0) / 60),
  }));

  const completionRatio = totalTasks > 0 ? completedTasks / totalTasks : 0;
  const focusGoalMinutes = (req.user.preferences?.dailyGoalMinutes || 120) * 7;
  const focusRatio = Math.min(1, weekFocusSeconds / 60 / focusGoalMinutes);
  const activityBonus = weekCompletedCount > 0 || weekFocusSeconds > 0 ? Math.min(1, weekCompletedCount / 7) : 0;
  const weeklyScore =
    totalTasks === 0 && weekFocusSeconds === 0
      ? 0
      : Math.round(Math.min(100, completionRatio * 45 + focusRatio * 35 + activityBonus * 20));

  const priorityRank = { Urgent: 4, High: 3, Medium: 2, Low: 1 };
  const todaysFocusTasks = tasks
    .filter((t) => t.status !== 'Completed')
    .sort((a, b) => {
      const aToday = a.dueDate && new Date(a.dueDate) <= endOfToday ? 1 : 0;
      const bToday = b.dueDate && new Date(b.dueDate) <= endOfToday ? 1 : 0;
      if (aToday !== bToday) return bToday - aToday;
      return (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0);
    })
    .slice(0, 4)
    .map((t) => ({ ...t, linkedNotes: (t.linkedNotes || []).filter(Boolean) }));

  const upcomingDeadlines = tasks
    .filter((t) => t.status !== 'Completed' && t.dueDate)
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 5)
    .map((t) => ({
      _id: t._id,
      title: t.title,
      priority: t.priority,
      status: t.status,
      dueDate: t.dueDate,
      category: t.category,
      isOverdue: new Date(t.dueDate) < startOfToday,
    }));

  const noteCount = await Note.countDocuments({ userId });

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalTasks,
        completedTasks,
        inProgressTasks,
        todoTasks,
        pendingTasks,
        overdueTasks,
        todayFocusMinutes: Math.round(todayFocusSeconds / 60),
        todayFocusSeconds,
        weekFocusMinutes: Math.round(weekFocusSeconds / 60),
        weeklyScore,
        totalNotes: noteCount,
        completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
      },
      todaysFocus: todaysFocusTasks,
      upcomingDeadlines,
      recentNotes: notes,
      weeklyMomentum,
    },
  });
});

export const getWeeklyAnalytics = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const days = buildLastNDays(7);
  const startDate = days[0].fullDate;

  const [completedTasks, createdTasks, sessions] = await Promise.all([
    Task.find({ userId, status: 'Completed', completedAt: { $gte: startDate } })
      .select('completedAt priority')
      .lean(),
    Task.find({ userId, createdAt: { $gte: startDate } })
      .select('createdAt')
      .lean(),
    FocusSession.find({ userId, sessionType: 'focus', startedAt: { $gte: startDate } })
      .select('startedAt duration completed')
      .lean(),
  ]);

  const byDay = new Map();
  for (const d of days) {
    byDay.set(d.date, {
      date: d.date,
      day: d.day,
      completed: 0,
      created: 0,
      focusMinutes: 0,
      sessionsCompleted: 0,
    });
  }

  for (const t of completedTasks) {
    const entry = byDay.get(toDateKey(t.completedAt));
    if (entry) entry.completed += 1;
  }
  for (const t of createdTasks) {
    const entry = byDay.get(toDateKey(t.createdAt));
    if (entry) entry.created += 1;
  }
  for (const s of sessions) {
    const entry = byDay.get(toDateKey(s.startedAt));
    if (entry) {
      entry.focusMinutes += Math.round((s.duration || 0) / 60);
      if (s.completed) entry.sessionsCompleted += 1;
    }
  }

  res.status(200).json({
    success: true,
    data: {
      days: Array.from(byDay.values()),
    },
  });
});

export const getProductivityAnalytics = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const days14 = buildLastNDays(14);
  const start14 = days14[0].fullDate;

  const [tasks, focusSessions, totalNotes] = await Promise.all([
    Task.find({ userId }).select('status priority category dueDate completedAt createdAt linkedNotes').lean(),
    FocusSession.find({ userId, sessionType: 'focus' }).select('duration startedAt completed').lean(),
    Note.countDocuments({ userId }),
  ]);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed').length;
  const completionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const totalFocusSeconds = focusSessions.reduce((acc, s) => acc + (s.duration || 0), 0);
  const completedFocusSessions = focusSessions.filter((s) => s.completed).length;

  const priorityMap = { Low: 0, Medium: 0, High: 0, Urgent: 0 };
  const statusMap = { Todo: 0, 'In Progress': 0, Completed: 0 };
  const categoryMap = new Map();
  const weekdayMap = new Map([
    ['Mon', { day: 'Mon', completed: 0, focusMinutes: 0 }],
    ['Tue', { day: 'Tue', completed: 0, focusMinutes: 0 }],
    ['Wed', { day: 'Wed', completed: 0, focusMinutes: 0 }],
    ['Thu', { day: 'Thu', completed: 0, focusMinutes: 0 }],
    ['Fri', { day: 'Fri', completed: 0, focusMinutes: 0 }],
    ['Sat', { day: 'Sat', completed: 0, focusMinutes: 0 }],
    ['Sun', { day: 'Sun', completed: 0, focusMinutes: 0 }],
  ]);

  let linkedTaskCount = 0;
  for (const t of tasks) {
    if (priorityMap[t.priority] !== undefined) priorityMap[t.priority] += 1;
    if (statusMap[t.status] !== undefined) statusMap[t.status] += 1;
    const cat = t.category || 'General';
    categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);
    if ((t.linkedNotes || []).length > 0) linkedTaskCount += 1;
    if (t.status === 'Completed' && t.completedAt) {
      const label = getDayLabel(t.completedAt);
      const entry = weekdayMap.get(label);
      if (entry) entry.completed += 1;
    }
  }

  for (const s of focusSessions) {
    const label = getDayLabel(s.startedAt);
    const entry = weekdayMap.get(label);
    if (entry) entry.focusMinutes += Math.round((s.duration || 0) / 60);
  }

  const dailyTrendMap = new Map();
  for (const d of days14) {
    dailyTrendMap.set(d.date, {
      date: d.date,
      label: d.fullDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      completed: 0,
      focusMinutes: 0,
    });
  }

  for (const t of tasks) {
    if (t.status === 'Completed' && t.completedAt && new Date(t.completedAt) >= start14) {
      const entry = dailyTrendMap.get(toDateKey(t.completedAt));
      if (entry) entry.completed += 1;
    }
  }
  for (const s of focusSessions) {
    if (new Date(s.startedAt) >= start14) {
      const entry = dailyTrendMap.get(toDateKey(s.startedAt));
      if (entry) entry.focusMinutes += Math.round((s.duration || 0) / 60);
    }
  }

  const mostProductiveDays = Array.from(weekdayMap.values());
  const bestDay = mostProductiveDays.reduce(
    (best, curr) => {
      const score = curr.completed * 10 + curr.focusMinutes;
      const bestScore = best.completed * 10 + best.focusMinutes;
      return score > bestScore ? curr : best;
    },
    mostProductiveDays[0]
  );

  res.status(200).json({
    success: true,
    data: {
      summary: {
        totalTasks,
        completedTasks,
        completionPercentage,
        totalFocusMinutes: Math.round(totalFocusSeconds / 60),
        completedFocusSessions,
        totalNotes,
        linkedTaskCount,
        mostProductiveDay: bestDay && (bestDay.completed > 0 || bestDay.focusMinutes > 0) ? bestDay.day : null,
      },
      priorityDistribution: Object.entries(priorityMap).map(([name, value]) => ({ name, value })),
      statusDistribution: Object.entries(statusMap).map(([name, value]) => ({ name, value })),
      categoryDistribution: Array.from(categoryMap.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 8),
      dailyTrend: Array.from(dailyTrendMap.values()),
      mostProductiveDays,
    },
  });
});

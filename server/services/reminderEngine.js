import Reminder from '../models/Reminder.js';

// Map<userIdString, Set<ServerResponse>>
const clients = new Map();
let schedulerTimer = null;
let heartbeatTimer = null;
let isProcessing = false;

export const addSseClient = (userId, res) => {
  const key = String(userId);
  if (!clients.has(key)) {
    clients.set(key, new Set());
  }
  clients.get(key).add(res);

  return () => {
    const set = clients.get(key);
    if (set) {
      set.delete(res);
      if (set.size === 0) clients.delete(key);
    }
  };
};

export const emitToUser = (userId, eventName, payload) => {
  const key = String(userId);
  const set = clients.get(key);
  if (!set || set.size === 0) return 0;

  const data = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  let delivered = 0;
  for (const res of set) {
    try {
      res.write(data);
      delivered += 1;
    } catch {
      set.delete(res);
    }
  }
  return delivered;
};

export const computeNextRemindAt = (currentDate, repeat) => {
  const next = new Date(currentDate);
  if (repeat === 'daily') {
    next.setDate(next.getDate() + 1);
    return next;
  }
  if (repeat === 'weekly') {
    next.setDate(next.getDate() + 7);
    return next;
  }
  if (repeat === 'weekdays') {
    do {
      next.setDate(next.getDate() + 1);
    } while (next.getDay() === 0 || next.getDay() === 6);
    return next;
  }
  return null;
};

/**
 * Finds all due, un-notified reminders, marks them triggered atomically,
 * schedules next occurrence for repeating reminders, and emits SSE events.
 */
export const processDueReminders = async () => {
  if (isProcessing) return [];
  isProcessing = true;
  const triggered = [];

  try {
    const now = new Date();
    const due = await Reminder.find({
      status: { $in: ['scheduled', 'snoozed'] },
      notified: false,
      remindAt: { $lte: now },
    })
      .select('_id')
      .limit(50)
      .lean();

    for (const item of due) {
      const updated = await Reminder.findOneAndUpdate(
        {
          _id: item._id,
          status: { $in: ['scheduled', 'snoozed'] },
          notified: false,
        },
        {
          $set: {
            status: 'triggered',
            notified: true,
            acknowledged: false,
            triggeredAt: now,
          },
        },
        { new: true }
      ).populate({ path: 'taskId', select: 'title priority status category' });

      if (!updated) continue;

      triggered.push(updated);
      emitToUser(updated.userId, 'reminder', {
        reminder: updated.toJSON(),
        serverTime: now.toISOString(),
      });

      // Spawn next occurrence for repeating reminders
      if (updated.repeat && updated.repeat !== 'none') {
        let nextTime = computeNextRemindAt(updated.remindAt, updated.repeat);
        while (nextTime && nextTime <= now) {
          nextTime = computeNextRemindAt(nextTime, updated.repeat);
        }
        if (nextTime) {
          const nextReminder = await Reminder.create({
            userId: updated.userId,
            title: updated.title,
            message: updated.message,
            remindAt: nextTime,
            repeat: updated.repeat,
            sound: updated.sound,
            taskId: updated.taskId?._id || updated.taskId || null,
            status: 'scheduled',
            notified: false,
            acknowledged: false,
          });
          await nextReminder.populate({ path: 'taskId', select: 'title priority status category' });
          emitToUser(updated.userId, 'reminder_scheduled', {
            reminder: nextReminder.toJSON(),
          });
        }
      }
    }
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('Reminder scheduler error:', err.message);
    }
  } finally {
    isProcessing = false;
  }

  return triggered;
};

export const startReminderScheduler = () => {
  if (schedulerTimer || process.env.NODE_ENV === 'test') return;

  schedulerTimer = setInterval(() => {
    processDueReminders();
  }, 5000);

  heartbeatTimer = setInterval(() => {
    for (const set of clients.values()) {
      for (const res of set) {
        try {
          res.write(': heartbeat\n\n');
        } catch {
          set.delete(res);
        }
      }
    }
  }, 25000);

  // Run an initial sweep on startup
  setTimeout(() => {
    processDueReminders();
  }, 1500);
};

export const stopReminderScheduler = () => {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
};

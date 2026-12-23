import mongoose from 'mongoose';

export const REMINDER_REPEATS = ['none', 'daily', 'weekly', 'weekdays'];
export const REMINDER_SOUNDS = ['chime', 'bell', 'ping', 'gentle', 'none'];
export const REMINDER_STATUSES = ['scheduled', 'triggered', 'completed', 'snoozed'];

const reminderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Reminder title is required'],
      trim: true,
      minlength: [1, 'Reminder title is required'],
      maxlength: [160, 'Reminder title cannot exceed 160 characters'],
    },
    message: {
      type: String,
      trim: true,
      maxlength: [500, 'Message cannot exceed 500 characters'],
      default: '',
    },
    remindAt: {
      type: Date,
      required: [true, 'Reminder date and time is required'],
      index: true,
    },
    repeat: {
      type: String,
      enum: REMINDER_REPEATS,
      default: 'none',
    },
    sound: {
      type: String,
      enum: REMINDER_SOUNDS,
      default: 'chime',
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    status: {
      type: String,
      enum: REMINDER_STATUSES,
      default: 'scheduled',
    },
    notified: {
      type: Boolean,
      default: false,
    },
    acknowledged: {
      type: Boolean,
      default: false,
    },
    triggeredAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

reminderSchema.index({ userId: 1, remindAt: 1 });
reminderSchema.index({ status: 1, notified: 1, remindAt: 1 });
reminderSchema.index({ userId: 1, acknowledged: 1, status: 1 });

const Reminder = mongoose.model('Reminder', reminderSchema);
export default Reminder;

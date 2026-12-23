import mongoose from 'mongoose';

export const SESSION_TYPES = ['focus', 'short_break', 'long_break'];
export const SESSION_STATUSES = ['active', 'paused', 'completed', 'cancelled'];

const focusSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    sessionType: {
      type: String,
      enum: SESSION_TYPES,
      default: 'focus',
    },
    plannedDuration: {
      type: Number,
      min: 60,
      max: 7200,
      default: 1500,
    },
    duration: {
      type: Number,
      min: 0,
      max: 14400,
      default: 0,
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    pausedAt: {
      type: Date,
      default: null,
    },
    accumulatedPausedSeconds: {
      type: Number,
      min: 0,
      default: 0,
    },
    status: {
      type: String,
      enum: SESSION_STATUSES,
      default: 'active',
    },
    completed: {
      type: Boolean,
      default: false,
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

focusSessionSchema.index({ userId: 1, startedAt: -1 });
focusSessionSchema.index({ userId: 1, status: 1 });
focusSessionSchema.index({ userId: 1, completed: 1, startedAt: -1 });

const FocusSession = mongoose.model('FocusSession', focusSessionSchema);
export default FocusSession;

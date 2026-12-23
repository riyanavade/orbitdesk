import { body, param } from 'express-validator';
import { TASK_PRIORITIES, TASK_STATUSES } from '../models/Task.js';
import { SESSION_TYPES } from '../models/FocusSession.js';

export const mongoIdParam = (name = 'id') =>
  param(name).isMongoId().withMessage(`Invalid ${name} format`);

export const registerValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ min: 2, max: 80 })
    .withMessage('Full name must be between 2 and 80 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/[a-z]/)
    .withMessage('Password must contain at least one lowercase letter')
    .matches(/[A-Z]/)
    .withMessage('Password must contain at least one uppercase letter')
    .matches(/[0-9]/)
    .withMessage('Password must contain at least one number'),
  body('confirmPassword')
    .optional()
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Passwords do not match');
      }
      return true;
    }),
];

export const loginValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

export const createTaskValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Task title is required')
    .isLength({ max: 160 })
    .withMessage('Task title cannot exceed 160 characters'),
  body('description')
    .optional()
    .isString()
    .isLength({ max: 4000 })
    .withMessage('Description cannot exceed 4000 characters'),
  body('status')
    .optional()
    .isIn(TASK_STATUSES)
    .withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}`),
  body('priority')
    .optional()
    .isIn(TASK_PRIORITIES)
    .withMessage(`Priority must be one of: ${TASK_PRIORITIES.join(', ')}`),
  body('category')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Category cannot exceed 50 characters'),
  body('dueDate')
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage('Due date must be a valid date'),
  body('estimatedDuration')
    .optional({ nullable: true })
    .isInt({ min: 1, max: 1440 })
    .withMessage('Estimated duration must be between 1 and 1440 minutes'),
  body('tags').optional().isArray({ max: 12 }).withMessage('Tags must be an array (max 12)'),
  body('linkedNotes').optional().isArray().withMessage('linkedNotes must be an array'),
  body('linkedNotes.*').optional().isMongoId().withMessage('Each linked note ID must be valid'),
];

export const updateTaskValidator = [
  mongoIdParam('id'),
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Task title cannot be empty')
    .isLength({ max: 160 })
    .withMessage('Task title cannot exceed 160 characters'),
  body('description')
    .optional()
    .isString()
    .isLength({ max: 4000 })
    .withMessage('Description cannot exceed 4000 characters'),
  body('status')
    .optional()
    .isIn(TASK_STATUSES)
    .withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}`),
  body('priority')
    .optional()
    .isIn(TASK_PRIORITIES)
    .withMessage(`Priority must be one of: ${TASK_PRIORITIES.join(', ')}`),
  body('category')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Category cannot exceed 50 characters'),
  body('dueDate')
    .optional({ nullable: true, checkFalsy: true })
    .isISO8601()
    .withMessage('Due date must be a valid date'),
  body('estimatedDuration')
    .optional({ nullable: true })
    .isInt({ min: 1, max: 1440 })
    .withMessage('Estimated duration must be between 1 and 1440 minutes'),
  body('tags').optional().isArray({ max: 12 }).withMessage('Tags must be an array (max 12)'),
  body('linkedNotes').optional().isArray().withMessage('linkedNotes must be an array'),
  body('linkedNotes.*').optional().isMongoId().withMessage('Each linked note ID must be valid'),
];

export const updateTaskStatusValidator = [
  mongoIdParam('id'),
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(TASK_STATUSES)
    .withMessage(`Status must be one of: ${TASK_STATUSES.join(', ')}`),
];

export const createNoteValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Note title is required')
    .isLength({ max: 160 })
    .withMessage('Note title cannot exceed 160 characters'),
  body('content')
    .optional()
    .isString()
    .isLength({ max: 50000 })
    .withMessage('Note content cannot exceed 50000 characters'),
  body('category')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Category cannot exceed 50 characters'),
  body('tags').optional().isArray({ max: 12 }).withMessage('Tags must be an array (max 12)'),
  body('isPinned').optional().isBoolean().withMessage('isPinned must be a boolean'),
  body('isFavourite').optional().isBoolean().withMessage('isFavourite must be a boolean'),
];

export const updateNoteValidator = [
  mongoIdParam('id'),
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Note title cannot be empty')
    .isLength({ max: 160 })
    .withMessage('Note title cannot exceed 160 characters'),
  body('content')
    .optional()
    .isString()
    .isLength({ max: 50000 })
    .withMessage('Note content cannot exceed 50000 characters'),
  body('category')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Category cannot exceed 50 characters'),
  body('tags').optional().isArray({ max: 12 }).withMessage('Tags must be an array (max 12)'),
  body('isPinned').optional().isBoolean().withMessage('isPinned must be a boolean'),
  body('isFavourite').optional().isBoolean().withMessage('isFavourite must be a boolean'),
];

export const startFocusValidator = [
  body('taskId')
    .optional({ nullable: true, checkFalsy: true })
    .isMongoId()
    .withMessage('Invalid taskId format'),
  body('sessionType')
    .optional()
    .isIn(SESSION_TYPES)
    .withMessage(`Session type must be one of: ${SESSION_TYPES.join(', ')}`),
  body('plannedDuration')
    .optional()
    .isInt({ min: 60, max: 7200 })
    .withMessage('Planned duration must be between 60 and 7200 seconds'),
];

export const completeFocusValidator = [
  mongoIdParam('id'),
  body('duration')
    .optional()
    .isInt({ min: 0, max: 14400 })
    .withMessage('Duration must be between 0 and 14400 seconds'),
  body('completed').optional().isBoolean().withMessage('completed must be a boolean'),
];

export const updateProfileValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Full name must be between 2 and 80 characters'),
  body('roleTitle')
    .optional()
    .trim()
    .isLength({ max: 80 })
    .withMessage('Role title cannot exceed 80 characters'),
  body('bio')
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Bio cannot exceed 300 characters'),
  body('preferences.theme')
    .optional()
    .isIn(['light', 'dark', 'system'])
    .withMessage('Theme must be light, dark, or system'),
  body('preferences.focusDuration')
    .optional()
    .isInt({ min: 5, max: 120 })
    .withMessage('Focus duration must be between 5 and 120 minutes'),
  body('preferences.shortBreakDuration')
    .optional()
    .isInt({ min: 1, max: 30 })
    .withMessage('Short break duration must be between 1 and 30 minutes'),
  body('preferences.longBreakDuration')
    .optional()
    .isInt({ min: 5, max: 60 })
    .withMessage('Long break duration must be between 5 and 60 minutes'),
  body('preferences.dailyGoalMinutes')
    .optional()
    .isInt({ min: 15, max: 720 })
    .withMessage('Daily goal must be between 15 and 720 minutes'),
];

export const changePasswordValidator = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .notEmpty()
    .withMessage('New password is required')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters long')
    .matches(/[a-z]/)
    .withMessage('New password must contain at least one lowercase letter')
    .matches(/[A-Z]/)
    .withMessage('New password must contain at least one uppercase letter')
    .matches(/[0-9]/)
    .withMessage('New password must contain at least one number'),
  body('confirmPassword')
    .optional()
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('New passwords do not match');
      }
      return true;
    }),
];

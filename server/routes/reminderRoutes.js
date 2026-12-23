import { Router } from 'express';
import {
  acknowledgeReminder,
  completeReminder,
  createReminder,
  deleteReminder,
  getReminders,
  snoozeReminder,
  streamReminders,
  updateReminder,
} from '../controllers/reminderController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  createReminderValidator,
  mongoIdParam,
  snoozeReminderValidator,
  updateReminderValidator,
} from '../validators/index.js';

const router = Router();

router.use(protect);

router.get('/stream', streamReminders);
router.route('/').get(getReminders).post(createReminderValidator, validate, createReminder);
router
  .route('/:id')
  .put(updateReminderValidator, validate, updateReminder)
  .delete(mongoIdParam('id'), validate, deleteReminder);

router.patch('/:id/snooze', snoozeReminderValidator, validate, snoozeReminder);
router.patch('/:id/acknowledge', mongoIdParam('id'), validate, acknowledgeReminder);
router.patch('/:id/complete', mongoIdParam('id'), validate, completeReminder);

export default router;

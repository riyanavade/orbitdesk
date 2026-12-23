import { Router } from 'express';
import {
  completeSession,
  getActiveSession,
  getFocusSummary,
  getSessions,
  pauseSession,
  resumeSession,
  startSession,
} from '../controllers/focusController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { completeFocusValidator, mongoIdParam, startFocusValidator } from '../validators/index.js';

const router = Router();

router.use(protect);

router.get('/', getSessions);
router.get('/summary', getFocusSummary);
router.get('/active', getActiveSession);
router.post('/start', startFocusValidator, validate, startSession);
router.post('/:id/pause', mongoIdParam('id'), validate, pauseSession);
router.post('/:id/resume', mongoIdParam('id'), validate, resumeSession);
router.post('/:id/complete', completeFocusValidator, validate, completeSession);

export default router;

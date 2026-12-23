import { Router } from 'express';
import {
  getDashboard,
  getProductivityAnalytics,
  getWeeklyAnalytics,
} from '../controllers/analyticsController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/dashboard', getDashboard);
router.get('/weekly', getWeeklyAnalytics);
router.get('/productivity', getProductivityAnalytics);

export default router;

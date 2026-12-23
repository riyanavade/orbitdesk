import { Router } from 'express';
import { changePassword, getProfile, updateProfile } from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { changePasswordValidator, updateProfileValidator } from '../validators/index.js';

const router = Router();

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfileValidator, validate, updateProfile);
router.patch('/change-password', changePasswordValidator, validate, changePassword);

export default router;

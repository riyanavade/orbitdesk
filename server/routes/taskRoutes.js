import { Router } from 'express';
import {
  createTask,
  deleteTask,
  getTaskById,
  getTasks,
  linkNoteToTask,
  unlinkNoteFromTask,
  updateTask,
  updateTaskStatus,
} from '../controllers/taskController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  createTaskValidator,
  mongoIdParam,
  updateTaskStatusValidator,
  updateTaskValidator,
} from '../validators/index.js';

const router = Router();

router.use(protect);

router.route('/').get(getTasks).post(createTaskValidator, validate, createTask);
router
  .route('/:id')
  .get(mongoIdParam('id'), validate, getTaskById)
  .put(updateTaskValidator, validate, updateTask)
  .delete(mongoIdParam('id'), validate, deleteTask);

router.patch('/:id/status', updateTaskStatusValidator, validate, updateTaskStatus);
router.post('/:id/notes/:noteId', mongoIdParam('id'), mongoIdParam('noteId'), validate, linkNoteToTask);
router.delete('/:id/notes/:noteId', mongoIdParam('id'), mongoIdParam('noteId'), validate, unlinkNoteFromTask);

export default router;

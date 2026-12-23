import { Router } from 'express';
import {
  createNote,
  deleteNote,
  getNoteById,
  getNotes,
  toggleFavourite,
  togglePin,
  updateNote,
} from '../controllers/noteController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { createNoteValidator, mongoIdParam, updateNoteValidator } from '../validators/index.js';

const router = Router();

router.use(protect);

router.route('/').get(getNotes).post(createNoteValidator, validate, createNote);
router
  .route('/:id')
  .get(mongoIdParam('id'), validate, getNoteById)
  .put(updateNoteValidator, validate, updateNote)
  .delete(mongoIdParam('id'), validate, deleteNote);

router.patch('/:id/pin', mongoIdParam('id'), validate, togglePin);
router.patch('/:id/favourite', mongoIdParam('id'), validate, toggleFavourite);

export default router;

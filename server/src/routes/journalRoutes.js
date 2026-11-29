import { Router } from 'express';
import asyncHandler from '../middleware/asyncHandler.js';
import {
  listEntries,
  getEntry,
  createEntry,
  updateEntry,
  deleteEntry,
} from '../controllers/journalController.js';
import { mediaUpload } from '../middleware/upload.js';
import JournalEntry from '../models/JournalEntry.js';
import createImageHandlers from '../utils/imageHandlers.js';

const router = Router();
const images = createImageHandlers(JournalEntry);
const chartReviewOnly = asyncHandler(async (req, res, next) => {
  const entry = await JournalEntry.exists({
    _id: req.params.id,
    userId: req.user.id,
    type: 'chart-review',
  });
  if (!entry) {
    res.status(404);
    throw new Error('Chart review entry not found');
  }
  next();
});

router.get('/', asyncHandler(listEntries));
router.post('/', asyncHandler(createEntry));
router.post(
  '/:id/images',
  chartReviewOnly,
  mediaUpload.single('file'),
  asyncHandler(images.upload)
);
router.put(
  '/:id/images/:imageId',
  chartReviewOnly,
  asyncHandler(images.updateCaption)
);
router.delete(
  '/:id/images/:imageId',
  chartReviewOnly,
  asyncHandler(images.remove)
);
router.get('/:id', asyncHandler(getEntry));
router.put('/:id', asyncHandler(updateEntry));
router.delete('/:id', asyncHandler(deleteEntry));

export default router;

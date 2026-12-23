import { Router } from 'express';
import asyncHandler from '../middleware/asyncHandler.js';
import {
  getDevelopmentPlan,
  listDevelopmentPlans,
  createDevelopmentPlan,
  updateDevelopmentPlan,
  archiveDevelopmentPlan,
  saveDevelopmentPlan,
} from '../controllers/developmentPlanController.js';

const router = Router();

router.get('/', asyncHandler(listDevelopmentPlans));
router.get('/:id', asyncHandler(getDevelopmentPlan));
router.post('/', asyncHandler(createDevelopmentPlan));
router.put('/:id', asyncHandler(updateDevelopmentPlan));
router.patch('/:id/archive', asyncHandler(archiveDevelopmentPlan));
router.put('/', asyncHandler(saveDevelopmentPlan));

export default router;

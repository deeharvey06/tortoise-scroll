import { Router } from 'express';
import asyncHandler from '../middleware/asyncHandler.js';
import {
  getDevelopmentPlan,
  saveDevelopmentPlan,
} from '../controllers/developmentPlanController.js';

const router = Router();

router.get('/', asyncHandler(getDevelopmentPlan));
router.put('/', asyncHandler(saveDevelopmentPlan));

export default router;

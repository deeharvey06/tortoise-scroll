import { Router } from 'express';
import asyncHandler from '../middleware/asyncHandler.js';
import { requireFeature } from '../middleware/auth.js';
import {
  getEvaluationReadiness,
  saveEvaluationProfile,
} from '../controllers/evaluationReadinessController.js';

const router = Router();
router.use(requireFeature('evaluationReadiness'));
router.get('/', asyncHandler(getEvaluationReadiness));
router.put('/profiles', asyncHandler(saveEvaluationProfile));
export default router;

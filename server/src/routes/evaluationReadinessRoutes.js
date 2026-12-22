import { Router } from 'express';
import asyncHandler from '../middleware/asyncHandler.js';
import { requireRoot } from '../middleware/auth.js';
import { getEvaluationReadiness, saveEvaluationProfile } from '../controllers/evaluationReadinessController.js';

const router = Router();
router.use(requireRoot);
router.get('/', asyncHandler(getEvaluationReadiness));
router.put('/profiles', asyncHandler(saveEvaluationProfile));
export default router;

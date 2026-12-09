import { Router } from 'express';
import asyncHandler from '../middleware/asyncHandler.js';
import {
  getDailyProcess,
  saveDailyProcess,
} from '../controllers/dailyProcessController.js';

const router = Router();
router.get('/', asyncHandler(getDailyProcess));
router.put('/', asyncHandler(saveDailyProcess));

export default router;

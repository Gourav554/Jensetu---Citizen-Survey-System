import { Router } from 'express';
import { requestLimit } from '../../middleware/rateLimits.js';
import adminRoutes from './adminRoutes.js';
import { analyticsRoutes } from './analyticsRoutes.js';
import authRoutes from './authRoutes.js';
import { citizenRoutes, householdRoutes, surveyRoutes } from './surveyRoutes.js';
import healthRoutes from './healthRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use(requestLimit);
// Everything below is personal to the signed-in account.
router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/households', householdRoutes);
router.use('/citizens', citizenRoutes);
router.use('/surveys', surveyRoutes);
router.use('/analytics', analyticsRoutes);

export default router;

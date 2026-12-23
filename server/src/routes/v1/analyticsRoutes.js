import { Router } from 'express';
import { analyticsController } from '../../controllers/analyticsController.js';
import { authenticate } from '../../middleware/auth.js';

// The service limits an officer to their own records.
export const analyticsRoutes = Router();
analyticsRoutes.use(authenticate);
analyticsRoutes.get('/overview', analyticsController.overview);

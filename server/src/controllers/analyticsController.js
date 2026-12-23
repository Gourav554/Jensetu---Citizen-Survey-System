import * as analytics from '../services/analyticsService.js';
import { item } from '../utils/handlers.js';

export const analyticsController = {
  overview: item((_input, { user }) => analytics.getOverview(user)),
};

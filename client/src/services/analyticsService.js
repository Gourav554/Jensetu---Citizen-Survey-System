import apiClient from './apiClient.js';
import { toData } from './responses.js';

export const getOverview = (_params, options) => apiClient.get('/analytics/overview', options).then(toData);

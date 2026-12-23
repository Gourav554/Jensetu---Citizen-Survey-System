import apiClient from './apiClient.js';
import { toData, toPage } from './responses.js';

export const listUsers = (params, options) =>
  apiClient.get('/admin/users', { params, ...options }).then(toPage);
export const changeStatus = (id, body) =>
  apiClient.patch(`/admin/users/${id}/status`, body).then(toData);

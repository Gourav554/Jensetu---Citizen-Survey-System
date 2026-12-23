import apiClient from './apiClient.js';
import { toData } from './responses.js';

const PORTALS = { ADMINISTRATOR: 'admin', USER: 'user' };

export const getMe = (options) => apiClient.get('/auth/me', options).then(toData);
export const login = (role, credentials) =>
  apiClient.post(`/auth/${PORTALS[role]}/login`, credentials).then(toData);
export const register = (values) => apiClient.post('/auth/register', values).then(toData);
export const logout = () => apiClient.post('/auth/logout').then(toData);
export const updateMe = (values) => apiClient.patch('/auth/me', values).then(toData);
export const changePassword = (values) => apiClient.post('/auth/me/password', values).then(toData);

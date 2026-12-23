import apiClient from './apiClient.js';
import { toData, toPage } from './responses.js';

const getById = (path) => ({ id }, options) => apiClient.get(`${path}/${id}`, options).then(toData);
const list = (path) => (params, options) => apiClient.get(path, { params, ...options }).then(toPage);

export const listAllOfficers = (params, options) =>
  apiClient.get('/surveys/officers', { params, ...options }).then(toData);

export const getHousehold = getById('/households');
export const createHousehold = (body) => apiClient.post('/households', body).then(toData);
export const updateHousehold = (id, body) => apiClient.put(`/households/${id}`, body).then(toData);
export const deleteHousehold = (id) => apiClient.delete(`/households/${id}`).then(toData);
export const addMember = (id, body) => apiClient.post(`/households/${id}/members`, body).then(toData);

export const listCitizens = list('/citizens');
export const getCitizen = getById('/citizens');
export const updateCitizen = (id, body) => apiClient.put(`/citizens/${id}`, body).then(toData);
export const deleteCitizen = (id) => apiClient.delete(`/citizens/${id}`).then(toData);

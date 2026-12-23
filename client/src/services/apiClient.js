import axios from 'axios';
import i18n from '../i18n/index.js';

// What every failed request rejects with. `code` is stable; translate it with errors.<code>.
class ApiRequestError extends Error {
  constructor({ code, message, status, details = [], requestId }) {
    super(message);
    this.name = 'ApiRequestError';
    this.code = code;
    this.status = status;
    this.details = details;
    this.requestId = requestId;
  }
}

async function toRequestError(error) {
  let data = error.response?.data;
  // A file was asked for, so the reason arrives as a file too.
  if (data instanceof Blob) data = await data.text().then(JSON.parse).catch(() => null);
  const body = data?.error;
  if (body?.code) return new ApiRequestError({ ...body, status: error.response.status });
  return new ApiRequestError({
    code: error.response ? 'UNEXPECTED_RESPONSE' : 'NETWORK_ERROR',
    message: error.message,
    status: error.response?.status,
  });
}

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: 15_000,
  withCredentials: true, // the session is an HttpOnly cookie, which page scripts never see
});

let sessionEndHandler = () => {};

// Called with the error code when the server says this browser is no longer signed in.
export function onSessionEnd(handler) {
  sessionEndHandler = handler;
  return () => {
    sessionEndHandler = () => {};
  };
}

apiClient.interceptors.request.use((config) => {
  config.headers.set('Accept-Language', i18n.language);
  return config;
});

apiClient.interceptors.response.use(undefined, async (error) => {
  if (axios.isCancel(error)) throw error;
  const requestError = await toRequestError(error);
  if (requestError.status === 401 && requestError.code !== 'INVALID_CREDENTIALS') {
    sessionEndHandler(requestError.code);
  }
  throw requestError;
});

export default apiClient;

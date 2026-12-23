import apiClient from './apiClient.js';

// 503 is a normal answer here: the API is up but its database is not.
export async function getHealth({ signal } = {}) {
  const { data } = await apiClient.get('/health', {
    signal,
    validateStatus: (status) => status === 200 || status === 503,
  });
  if (!data?.data?.status) throw new Error('Unexpected health response');
  return data.data;
}

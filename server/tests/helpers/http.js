export const listen = (handler) =>
  new Promise((resolve) => {
    const server = handler.listen(0, () => {
      resolve({ server, url: `http://127.0.0.1:${server.address().port}` });
    });
  });

// A minimal browser: keeps the session cookie between requests.
export function createClient(baseUrl) {
  const client = { cookie: undefined };
  const send = (method) => async (path, body, headers = {}) => {
    const response = await fetch(baseUrl + path, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(client.cookie && { Cookie: client.cookie }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const [setCookie] = response.headers.getSetCookie();
    if (setCookie) client.cookie = /Expires=Thu, 01 Jan 1970/.test(setCookie) ? undefined : setCookie.split(';')[0];
    const payload = await response.json();
    return {
      status: response.status,
      setCookie,
      data: payload.data,
      meta: payload.meta,
      code: payload.error?.code,
      fields: payload.error?.details?.map(({ field, code, count }) => `${field}:${code ?? count}`),
    };
  };
  return Object.assign(client, {
    get: send('GET'),
    post: send('POST'),
    put: send('PUT'),
    patch: send('PATCH'),
    delete: send('DELETE'),
  });
}

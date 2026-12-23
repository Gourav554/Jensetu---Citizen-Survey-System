export const userAgentOf = (request) => request?.get('User-Agent')?.slice(0, 512);

export function readCookie(request, name) {
  for (const pair of (request.get('Cookie') ?? '').split(';')) {
    const separator = pair.indexOf('=');
    if (separator > 0 && pair.slice(0, separator).trim() === name) {
      return pair.slice(separator + 1).trim();
    }
  }
  return undefined;
}

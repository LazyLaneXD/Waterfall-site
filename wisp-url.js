export function validateWispUrl(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error('Enter a valid Wisp WebSocket URL.'); }
  if (!['wss:', 'ws:'].includes(url.protocol) || url.pathname !== '/wisp/' || url.search || url.hash || url.username || url.password) {
    throw new Error('Use a Wisp URL such as wss://proxy.example.com/wisp/.');
  }
  if (url.protocol !== 'wss:' && !['localhost', '127.0.0.1'].includes(url.hostname)) throw new Error('Remote Wisp endpoints must use wss://.');
  return url.href;
}

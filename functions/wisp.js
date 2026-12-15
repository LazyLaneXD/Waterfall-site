import { connect } from 'cloudflare:sockets';
import { startWisp } from '../proxy/pages-wisp.js';

export async function onRequestGet({ request, env }) {
  if (new URL(request.url).pathname !== '/wisp/') return new Response('Not found', { status: 404 });
  if (env.WISP_ENABLED !== 'true') return new Response('Wisp is disabled. Set WISP_ENABLED=true after protecting the endpoint.', { status: 503 });
  if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('Wisp is enabled');
  if (request.headers.get('Origin') !== new URL(request.url).origin) return new Response('Forbidden', { status: 403 });
  const protocol = request.headers.get('Sec-WebSocket-Protocol')?.split(',')[0].trim();
  if (protocol && !/^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/.test(protocol)) return new Response('Invalid protocol', { status: 400 });
  const pair = new WebSocketPair();
  const [client, server] = Object.values(pair);
  server.accept();
  server.binaryType = 'arraybuffer';
  startWisp(server, connect, protocol ? 2 : 1);
  const headers = protocol ? { 'Sec-WebSocket-Protocol': protocol } : {};
  return new Response(null, { status: 101, webSocket: client, headers });
}

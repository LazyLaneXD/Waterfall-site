import { createServer } from 'node:http';
import { server as wisp, logging } from '@mercuryworkshop/wisp-js/server';
import { parseOrigins, upgradeAllowed, wispRestrictions } from './policy.mjs';

const origins = parseOrigins(process.env.ALLOWED_ORIGINS);
const port = Number(process.env.PORT || 8080);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer between 1 and 65535.');

logging.set_level(logging.ERROR);
Object.assign(wisp.options, wispRestrictions);

const server = createServer((req, res) => {
  if (req.url === '/health' && req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' }).end('ok');
  } else res.writeHead(404).end();
});
server.on('upgrade', (req, socket, head) => {
  if (!upgradeAllowed(req, origins)) {
    socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    socket.destroy();
    return;
  }
  wisp.routeRequest(req, socket, head);
});
const host = process.env.HOST || '127.0.0.1';
server.listen(port, host, () => console.log(`Wisp listening on ${host}:${port}`));

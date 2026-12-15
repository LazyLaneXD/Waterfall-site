// Local test fixture only: maps the fake upstream hostname to a loopback server.
import { createServer } from 'node:http';
import { createConnection } from 'node:net';
import { once } from 'node:events';
import { Readable, Writable } from 'node:stream';
import { WebSocketServer } from 'ws';
import { startWisp } from '../proxy/pages-wisp.js';

const upstream = createServer((request, response) => {
  if (request.url.startsWith('/script.js')) {
    response.writeHead(200, { 'content-type': 'application/javascript' });
    response.end('document.querySelector("#result").textContent = "PROXY FIXTURE SCRIPT OK " + new URLSearchParams(location.search).get("engine");');
  } else {
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end('<!doctype html><title>Proxy fixture</title><p id="result">Waiting</p><script src="/script.js"></script>');
  }
});
upstream.listen(18745, '127.0.0.1');
const server = createServer();
const wss = new WebSocketServer({ server });
wss.on('connection', (ws, request) => {
  ws.binaryType = 'arraybuffer';
  startWisp(ws, () => {
    const socket = createConnection(18745, '127.0.0.1');
    return {
      opened: once(socket, 'connect'),
      readable: Readable.toWeb(socket),
      writable: Writable.toWeb(socket),
      close() { socket.destroy(); return Promise.resolve(); },
    };
  }, request.headers['sec-websocket-protocol'] ? 2 : 1);
});
server.listen(18744, '127.0.0.1', () => console.log('Local Pages Wisp fixture ready'));

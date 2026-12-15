import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { WebSocketServer } from 'ws';
import { client as wisp } from '@mercuryworkshop/wisp-js/client';
import { startWisp } from '../proxy/pages-wisp.js';

test('real Wisp v1 and v2 clients exchange data with the Pages protocol handler', { timeout: 5000 }, async (t) => {
  const server = createServer();
  const sockets = new WebSocketServer({ server });
  sockets.on('connection', (ws, request) => {
    ws.binaryType = 'arraybuffer';
    startWisp(ws, () => {
      let controller;
      return {
        opened: Promise.resolve(),
        readable: new ReadableStream({ start(value) { controller = value; } }),
        writable: new WritableStream({ write(data) { controller.enqueue(data); } }),
        close() { controller.close(); return Promise.resolve(); },
      };
    }, request.headers['sec-websocket-protocol'] ? 2 : 1);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { sockets.close(); server.close(); });
  const endpoint = `ws://127.0.0.1:${server.address().port}/wisp/`;
  for (const version of [1, 2]) {
    const connection = new wisp.ClientConnection(endpoint, { wisp_version: version });
    await new Promise((resolve, reject) => {
      connection.onopen = resolve;
      connection.onerror = () => reject(new Error(`Wisp v${version} connection failed`));
    });
    assert.equal(connection.wisp_version, version);
    const stream = connection.create_stream('example.com', 443);
    const received = new Promise((resolve) => { stream.onmessage = resolve; });
    stream.send(Uint8Array.of(version, 42));
    assert.deepEqual([...await received], [version, 42]);
    stream.close();
    connection.close();
  }
});

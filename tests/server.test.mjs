import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer, connect } from 'node:net';
import { once } from 'node:events';

test('Wisp backend serves health and enforces WebSocket origin and route', async (t) => {
  const reservation = createServer();
  reservation.listen(0, '127.0.0.1');
  await once(reservation, 'listening');
  const { port } = reservation.address();
  await new Promise((resolve) => reservation.close(resolve));

  const child = spawn(process.execPath, ['proxy/server.mjs'], {
    env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), ALLOWED_ORIGINS: 'http://127.0.0.1:8080' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  t.after(() => child.kill());
  await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(([code]) => { throw new Error(`Wisp server exited before startup: ${code}`); }),
  ]);
  const health = await fetch(`http://127.0.0.1:${port}/health`);
  assert.equal(health.status, 200);
  assert.equal(await health.text(), 'ok');

  const upgrade = (origin, path) => new Promise((resolve, reject) => {
    const socket = connect(port, '127.0.0.1');
    let response = '';
    socket.setTimeout(3000, () => socket.destroy(new Error('Upgrade timed out')));
    socket.on('error', reject);
    socket.on('connect', () => socket.write(
      `GET ${path} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nOrigin: ${origin}\r\n\r\n`,
    ));
    socket.on('data', (data) => {
      response += data.toString('latin1');
      if (response.includes('\r\n\r\n')) {
        socket.destroy();
        resolve(Number(response.match(/^HTTP\/1\.1 (\d+)/)?.[1]));
      }
    });
  });
  assert.equal(await upgrade('http://127.0.0.1:8080', '/wisp/'), 101);
  assert.equal(await upgrade('http://attacker.example', '/wisp/'), 403);
  assert.equal(await upgrade('http://127.0.0.1:8080', '/wrong'), 403);
});

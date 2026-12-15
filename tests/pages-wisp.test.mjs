import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startWisp } from '../proxy/pages-wisp.js';

class FakeWebSocket {
  listeners = new Map();
  sent = [];
  addEventListener(type, fn) { this.listeners.set(type, fn); }
  send(data) { this.sent.push(data); }
  close() { this.closed = true; }
  receive(bytes) {
    const data = Uint8Array.from(bytes);
    this.listeners.get('message')({ data: data.buffer });
  }
}

function frame(type, id, payload = []) {
  const result = new Uint8Array(5 + payload.length);
  const view = new DataView(result.buffer);
  view.setUint8(0, type);
  view.setUint32(1, id, true);
  result.set(payload, 5);
  return result;
}

function createSocket() {
  let reader;
  const writes = [];
  const socket = {
    opened: Promise.resolve(),
    readable: new ReadableStream({ start(controller) { reader = controller; } }),
    writable: new WritableStream({ write(bytes) { writes.push([...bytes]); } }),
    close() { reader.close(); return Promise.resolve(); },
    writes,
    receive(bytes) { reader.enqueue(Uint8Array.from(bytes)); },
  };
  return socket;
}

test('Wisp v1 relays TCP data in both directions and closes streams', async () => {
  const ws = new FakeWebSocket();
  const socket = createSocket();
  let address;
  startWisp(ws, (value) => { address = value; return socket; });
  assert.deepEqual([...ws.sent.shift()], [...continueFrame(0, 32)]);
  ws.receive(frame(1, 1, [1, 80, 0, ...new TextEncoder().encode('example.com')]));
  assert.deepEqual(address, { hostname: 'example.com', port: 80 });
  ws.receive(frame(2, 1, [10, 20, 30]));
  await new Promise(setImmediate);
  assert.deepEqual(socket.writes, [[10, 20, 30]]);
  socket.receive([40, 50]);
  await new Promise(setImmediate);
  assert.deepEqual([...ws.sent.shift()], [...frame(2, 1, [40, 50])]);
  ws.receive(frame(4, 1, [2]));
  await new Promise(setImmediate);
});

function continueFrame(id, count) {
  const payload = new Uint8Array(4);
  new DataView(payload.buffer).setUint32(0, count, true);
  return frame(3, id, payload);
}

test('Wisp v2 negotiates without UDP and blocks unsafe destinations', () => {
  const ws = new FakeWebSocket();
  let calls = 0;
  startWisp(ws, () => { calls++; return createSocket(); }, 2);
  assert.deepEqual([...ws.sent.shift()], [...frame(5, 0, [2, 0])]);
  ws.receive(frame(5, 0, [2, 0]));
  assert.deepEqual([...ws.sent.shift()], [...continueFrame(0, 32)]);
  for (const host of ['127.0.0.1', 'localhost', 'device.local']) {
    ws.receive(frame(1, 1, [1, 80, 0, ...new TextEncoder().encode(host)]));
    assert.deepEqual([...ws.sent.shift()], [...frame(4, 1, [0x48])]);
  }
  ws.receive(frame(1, 2, [2, 80, 0, ...new TextEncoder().encode('example.com')]));
  assert.deepEqual([...ws.sent.shift()], [...frame(4, 2, [0x41])]);
  ws.receive(frame(1, 3, [1, 22, 0, ...new TextEncoder().encode('example.com')]));
  assert.deepEqual([...ws.sent.shift()], [...frame(4, 3, [0x48])]);
  assert.equal(calls, 0);
});

test('Wisp replenishes a stream window and rejects malformed packets', async () => {
  const ws = new FakeWebSocket();
  const socket = createSocket();
  startWisp(ws, () => socket);
  ws.sent.shift();
  ws.receive(frame(1, 7, [1, 187, 1, ...new TextEncoder().encode('example.com')]));
  for (let i = 0; i < 16; i++) ws.receive(frame(2, 7, [i]));
  await new Promise(setImmediate);
  assert.deepEqual([...ws.sent.shift()], [...continueFrame(7, 32)]);
  assert.equal(socket.writes.length, 16);
  ws.receive([1]);
  assert.equal(ws.closed, true);
});

// Wisp protocol: https://github.com/MercuryWorkshop/wisp-protocol (CC BY 4.0).
const WINDOW = 32;
const MAX_STREAMS = 4;
const MAX_PENDING_BYTES = 1024 * 1024;
const decoder = new TextDecoder('utf-8', { fatal: true });

function packet(type, id, payload) {
  const result = new Uint8Array(5 + payload.length);
  const view = new DataView(result.buffer);
  view.setUint8(0, type);
  view.setUint32(1, id, true);
  result.set(payload, 5);
  return result;
}

function continuePacket(id, count) {
  const payload = new Uint8Array(4);
  new DataView(payload.buffer).setUint32(0, count, true);
  return packet(3, id, payload);
}

function allowedHostname(name) {
  if (name.length > 253 || /^[0-9.]+$/.test(name) || !name.includes('.')) return false;
  const lower = name.toLowerCase();
  if (lower.endsWith('.local') || lower.endsWith('.internal') || lower.endsWith('.localhost')) return false;
  return name.split('.').every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label));
}

export function startWisp(ws, connect, version = 1) {
  const streams = new Map();
  let handshake = version === 1;
  let closed = false;
  const send = (data) => {
    if (closed) return;
    try { ws.send(data); } catch { cleanup(); }
  };
  const closeStream = (id, reason, notify = true) => {
    const stream = streams.get(id);
    if (!stream) return;
    streams.delete(id);
    stream.closed = true;
    try { Promise.resolve(stream.socket.close()).catch(() => {}); } catch { /* The socket is already closed. */ }
    if (notify) send(packet(4, id, Uint8Array.of(reason)));
  };
  const cleanup = () => {
    if (closed) return;
    closed = true;
    for (const id of streams.keys()) closeStream(id, 2, false);
  };
  const stop = () => { cleanup(); ws.close(1002, 'Invalid Wisp packet'); };
  const pump = async (id, stream) => {
    try {
      await stream.socket.opened;
      const reader = stream.socket.readable.getReader();
      while (!stream.closed) {
        const { value, done } = await reader.read();
        if (done) break;
        if (!stream.closed) send(packet(2, id, value));
      }
      closeStream(id, 2);
    } catch {
      closeStream(id, 3);
    }
  };

  ws.addEventListener('close', cleanup);
  ws.addEventListener('error', cleanup);
  ws.addEventListener('message', (event) => {
    if (!(event.data instanceof ArrayBuffer) || event.data.byteLength < 5 || event.data.byteLength > MAX_PENDING_BYTES + 5) { stop(); return; }
    const data = new Uint8Array(event.data);
    const view = new DataView(data.buffer);
    const type = data[0];
    const id = view.getUint32(1, true);
    if (!handshake) {
      if (type !== 5 || id !== 0 || data.length < 7 || data[5] !== 2) { stop(); return; }
      handshake = true;
      send(continuePacket(0, WINDOW));
      return;
    }
    if (id === 0) { stop(); return; }
    if (type === 1) {
      if (streams.has(id)) { stop(); return; }
      if (data.length < 9 || data[5] !== 1) { send(packet(4, id, Uint8Array.of(0x41))); return; }
      const port = view.getUint16(6, true);
      let hostname;
      try { hostname = decoder.decode(data.subarray(8)); } catch { send(packet(4, id, Uint8Array.of(0x41))); return; }
      if ((port !== 80 && port !== 443) || !allowedHostname(hostname)) { send(packet(4, id, Uint8Array.of(0x48))); return; }
      if (streams.size >= MAX_STREAMS) { send(packet(4, id, Uint8Array.of(0x49))); return; }
      try {
        const socket = connect({ hostname, port });
        const stream = { socket, writer: socket.writable.getWriter(), pending: 0, pendingBytes: 0, written: 0, queue: Promise.resolve(), closed: false };
        streams.set(id, stream);
        void pump(id, stream);
      } catch {
        send(packet(4, id, Uint8Array.of(3)));
      }
    } else if (type === 2) {
      const stream = streams.get(id);
      if (!stream) return;
      const payload = data.slice(5);
      if (stream.pending >= WINDOW || stream.pendingBytes + payload.length > MAX_PENDING_BYTES) { closeStream(id, 0x49); return; }
      stream.pending++;
      stream.pendingBytes += payload.length;
      stream.queue = stream.queue.then(async () => {
        if (stream.closed) return;
        await stream.writer.write(payload);
        stream.pending--;
        stream.pendingBytes -= payload.length;
        if (++stream.written % (WINDOW / 2) === 0) send(continuePacket(id, WINDOW - stream.pending));
      }).catch(() => closeStream(id, 3));
    } else if (type === 4 && data.length === 6) {
      closeStream(id, data[5], false);
    } else {
      stop();
    }
  });
  if (version === 2) send(packet(5, 0, Uint8Array.of(2, 0)));
  else send(continuePacket(0, WINDOW));
}

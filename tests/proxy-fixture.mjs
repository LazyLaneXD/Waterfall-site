// Local-only upstream and Wisp fixture. Never deploy this server.
import { createServer } from 'node:http';
import { server as wisp, logging } from '@mercuryworkshop/wisp-js/server';

logging.set_level(logging.ERROR);
Object.assign(wisp.options, {
  dns_method: async () => '127.0.0.1',
  allow_direct_ip: false,
  allow_loopback_ips: true,
  allow_private_ips: true,
  allow_udp_streams: false,
});
const upstream = createServer((req, res) => {
  if (req.url.startsWith('/script.js')) {
    res.writeHead(200, { 'content-type': 'application/javascript' });
    res.end('document.querySelector("#result").textContent = "PROXY FIXTURE SCRIPT OK " + new URLSearchParams(location.search).get("engine");');
  } else {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end('<!doctype html><title>Proxy fixture</title><p id="result">Waiting</p><script src="/script.js"></script>');
  }
});
upstream.listen(18745, '127.0.0.1');
const server = createServer((_req, res) => res.writeHead(404).end());
server.on('upgrade', (req, socket, head) => {
  if (req.url === '/wisp/') wisp.routeRequest(req, socket, head);
  else socket.destroy();
});
server.listen(18744, '127.0.0.1', () => console.log('Fixture listening'));

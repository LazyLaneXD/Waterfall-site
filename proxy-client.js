import { validateWispUrl } from './wisp-url.js';

let controller;
let connection;
let frame;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Could not load ${src}. Deploy the built site, not the source directory.`));
    document.head.appendChild(script);
  });
}

export async function browse({ url, provider, endpoint, iframe }) {
  if (!navigator.serviceWorker) throw new Error('Proxy browsing requires HTTPS and service worker support.');
  const wisp = validateWispUrl(endpoint);
  const wispHttp = new URL(wisp);
  wispHttp.protocol = wispHttp.protocol === 'wss:' ? 'https:' : 'http:';
  if (wispHttp.origin === location.origin) {
    const health = await fetch(wispHttp);
    if (!health.ok || await health.text() !== 'Wisp is enabled') throw new Error(`Same-origin Wisp is unavailable (${health.status}). Enable the Pages Function in your Cloudflare settings.`);
  }
  if (!['scramjet-libcurl', 'scramjet-epoxy', 'uv-libcurl', 'uv-epoxy'].includes(provider)) throw new Error('Unknown proxy option.');
  if (!connection) {
    await loadScript('/baremux/index.js');
    await loadScript('/scram/scramjet.all.js');
    await loadScript('/uv/uv.bundle.js');
    await loadScript('/uv/uv.config.js');
    const { ScramjetController } = $scramjetLoadController();
    controller = new ScramjetController({ files: {
      wasm: '/scram/scramjet.wasm.wasm',
      all: '/scram/scramjet.all.js',
      sync: '/scram/scramjet.sync.js',
    } });
    controller.init();
    connection = new BareMux.BareMuxConnection('/baremux/worker.js');
  }
  await navigator.serviceWorker.register('/proxy-sw.js', { scope: '/' });
  await navigator.serviceWorker.ready;
  const transport = provider.endsWith('epoxy') ? 'epoxy' : 'libcurl';
  await connection.setTransport(`/${transport}/index.mjs`, [transport === 'epoxy' ? { wisp } : { websocket: wisp }]);
  if (provider.startsWith('scramjet')) {
    if (!frame) {
      frame = controller.createFrame();
      iframe.replaceWith(frame.frame);
      frame.frame.id = 'proxy-frame';
      frame.frame.title = 'Proxied website';
    }
    frame.go(url);
  } else {
    const target = document.querySelector('#proxy-frame');
    target.src = __uv$config.prefix + __uv$config.encodeUrl(url);
  }
}

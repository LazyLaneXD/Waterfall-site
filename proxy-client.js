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
  let wisp;
  try { wisp = new URL(endpoint); } catch { throw new Error('Enter a valid Wisp WebSocket URL.'); }
  if (!['wss:', 'ws:'].includes(wisp.protocol) || wisp.pathname !== '/wisp/' || wisp.search || wisp.hash || wisp.username || wisp.password) {
    throw new Error('Use a Wisp URL such as wss://proxy.example.com/wisp/.');
  }
  if (wisp.protocol !== 'wss:' && !['localhost', '127.0.0.1'].includes(wisp.hostname)) throw new Error('Remote Wisp endpoints must use wss://.');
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
  await connection.setTransport(`/${transport}/index.mjs`, [transport === 'epoxy' ? { wisp: wisp.href } : { websocket: wisp.href }]);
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

importScripts('/scram/scramjet.all.js', '/uv/uv.bundle.js', '/uv/uv.config.js', '/uv/uv.sw.js');

const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();
const ultraviolet = new UVServiceWorker();

self.addEventListener('fetch', (event) => {
  event.respondWith((async () => {
    if (new URL(event.request.url).pathname.startsWith(__uv$config.prefix)) return ultraviolet.fetch(event);
    await scramjet.loadConfig();
    if (scramjet.route(event)) return scramjet.fetch(event);
    return fetch(event.request);
  })());
});

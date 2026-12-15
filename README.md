# Waterfall

A Cloudflare Pages arcade with ten original browser games and an optional self-hosted web proxy. No games are embedded or loaded from other websites.

## Run locally

Install Node.js 22, build, and serve the output with any static file server:

```sh
npm ci
npm run build
cd dist && python3 -m http.server 8080
```

The checked-in `.npmrc` disables dependency install scripts; the proxy packages ship prebuilt assets, so they are not needed.

Open `http://localhost:8080` and enter PIN `5121`. The PIN and favorites are remembered in browser local storage. The PIN is a convenience screen, **not authentication**: anyone can inspect the client-side code or clear storage. Use **Lock site** to show the PIN screen again.

## Deploy to Cloudflare Pages

Connect this repository to Cloudflare Pages. Use **None** as the framework preset, `npm run build` as the build command, and `dist` as the build output directory. Set `NODE_VERSION` to `22`. The build downloads and bundles the pinned engine and transport packages. Set the optional `WISP_URL` build variable to your public Wisp URL to prefill it for visitors. This value is public, not a secret. Redeploy after changing it; a previously saved endpoint takes precedence.

## Web search and proxies

The Web Search page uses Scramjet or UltraViolet with a choice of Libcurl or Epoxy transport: four combinations of **two engines**, not four distinct engines. It needs a separately hosted Wisp backend; Pages cannot run the Node server. Some websites may not work with either engine.

Deploy this repository to a Node host that supports long-lived WebSocket connections and HTTPS. Run `npm ci --omit=dev` and `npm run start:proxy`, and configure:

- `ALLOWED_ORIGINS`: comma-separated exact Pages origins, for example `https://your-site.pages.dev,https://games.example.com`.
- `PORT`: the port the host assigns, default `8080`.
- `HOST`: listener address, default `127.0.0.1`; set to `0.0.0.0` only when your host requires it.

The host must forward WebSocket upgrades at `/wisp/`. Set `WISP_URL` on Pages or enter the public URL, for example `wss://proxy.example.com/wisp/`, on the Web Search page. Use HTTPS for the Pages site and WSS for the backend. `GET /health` returns `ok` for health checks. Local development may use `http://localhost` or `http://127.0.0.1` origins and `ws://` backends on those hosts.

Alternatively, build the included Dockerfile and run it behind a secured TLS reverse proxy:

```sh
docker build -t waterfall-wisp .
docker run --rm -p 127.0.0.1:8081:8080 -e ALLOWED_ORIGINS=https://your-site.pages.dev waterfall-wisp
```

The container listens on port 8080. Forward `/wisp/` with WebSocket upgrades from your secured HTTPS endpoint to `127.0.0.1:8081`. The site and backend are not deployed automatically by committing this repository; they require your own hosting accounts and configuration.

**Security:** A browser Origin check is not authentication: non-browser clients can forge it. Do not expose this backend publicly without separately configured authentication, rate limiting, egress filtering, and resource limits at the host or reverse proxy. The server blocks direct IPs, loopback and private addresses, UDP, and ports other than 80 and 443, but these controls are defense in depth, not a guarantee. A proxy can expose users to untrusted sites; do not use it to enter sensitive credentials. The PIN is not access control.

Scramjet, UltraViolet, Libcurl, Epoxy and Wisp are third-party projects; their package licenses and source references are in `package-lock.json`. The bundled transports and Wisp are AGPL-licensed; review their license terms before deployment.

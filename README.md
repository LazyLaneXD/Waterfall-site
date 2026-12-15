# Waterfall

A static arcade for Cloudflare Pages, with ten original browser games. No games are embedded or loaded from other websites.

## Run locally

Serve this directory with any static file server, for example:

```sh
python3 -m http.server 8080
```

Open `http://localhost:8080` and enter PIN `5121`. The PIN and favorites are remembered in browser local storage. The PIN is a convenience screen, **not authentication**: anyone can inspect the client-side code or clear storage. Use **Lock site** to show the PIN screen again.

## Deploy to Cloudflare Pages

Connect this repository to Cloudflare Pages. Use **None** as the framework preset, leave the build command empty, and set the build output directory to `/` (the repository root). No environment variables or build dependencies are required.

## Web search and proxies

The web search opens a search result or HTTP(S) URL directly in a new tab; it is **not a proxy**. Scramjet, UltraViolet and other web proxies are not included. They require a separately deployed and properly secured transport/backend and additional integration; static Pages hosting alone does not provide a complete browser proxy. No proxy provider selection is shown because choosing a nonfunctional provider would be misleading.

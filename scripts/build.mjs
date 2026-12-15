import { cp, mkdir, rm } from 'node:fs/promises';
import { baremuxPath } from '@mercuryworkshop/bare-mux/node';
import { epoxyPath } from '@mercuryworkshop/epoxy-transport';
import { libcurlPath } from '@mercuryworkshop/libcurl-transport';
import { scramjetPath } from '@mercuryworkshop/scramjet/path';
import { uvPath } from '@titaniumnetwork-dev/ultraviolet';

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
for (const file of ['index.html', 'style.css', 'app.js', 'games.js', 'proxy-client.js', 'proxy-sw.js', 'uv.config.js']) {
  await cp(file, `dist/${file}`);
}
for (const [source, dest] of [[baremuxPath, 'baremux'], [epoxyPath, 'epoxy'], [libcurlPath, 'libcurl'], [scramjetPath, 'scram'], [uvPath, 'uv']]) {
  await cp(source, `dist/${dest}`, { recursive: true });
}
await cp('uv.config.js', 'dist/uv/uv.config.js');
console.log('Built Cloudflare Pages site in dist/');

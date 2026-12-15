import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { baremuxPath } from '@mercuryworkshop/bare-mux/node';
import { epoxyPath } from '@mercuryworkshop/epoxy-transport';
import { libcurlPath } from '@mercuryworkshop/libcurl-transport';
import { scramjetPath } from '@mercuryworkshop/scramjet/path';
import { uvPath } from '@titaniumnetwork-dev/ultraviolet';
import { validateWispUrl } from '../wisp-url.js';

const wispUrl = process.env.WISP_URL ? validateWispUrl(process.env.WISP_URL) : '';
await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
for (const file of ['index.html', 'style.css', 'app.js', 'games.js', 'embedded-games.js', 'proxy-client.js', 'proxy-sw.js', 'uv.config.js', 'wisp-url.js']) {
  await cp(file, `dist/${file}`);
}
await writeFile('dist/config.js', `export const wispUrl = ${JSON.stringify(wispUrl)};\n`);
for (const [source, dest] of [[baremuxPath, 'baremux'], [epoxyPath, 'epoxy'], [libcurlPath, 'libcurl'], [scramjetPath, 'scram'], [uvPath, 'uv']]) {
  await cp(source, `dist/${dest}`, { recursive: true });
}
await cp('uv.config.js', 'dist/uv/uv.config.js');
console.log('Built Cloudflare Pages site in dist/');

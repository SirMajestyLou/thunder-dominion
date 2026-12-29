// usage: node eval.mjs '<js expression using D>'  -> prints JSON
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
const three = fs.readFileSync('/home/user/td/node_modules/three/build/three.module.min.js');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
pg.on('console', m => { const t = m.text(); if (t.includes('GPU stall')) return; if (m.type() === 'error' || m.type() === 'warning' || m.type() === 'log') console.log('[' + m.type() + ']', t.slice(0, 1500)); });
pg.on('pageerror', e => console.log('[pageerror]', e.message, (e.stack || '').split('\n').slice(0, 5).join(' | ')));
await pg.route('**/three.module.min.js', r => r.fulfill({ body: three, contentType: 'application/javascript' }));
await pg.goto('file:///home/user/td/dist/index.html' + (process.argv[3] || ''));
await pg.waitForFunction(() => window.__TD, null, { timeout: 20000 });
const src = process.argv[2].endsWith('.js') ? fs.readFileSync(process.argv[2], 'utf8') : process.argv[2];
const r = await pg.evaluate(async (code) => { const D = window.__TD; return await (new Function('D', 'return (async()=>{' + code + '})()'))(D); }, src);
if (r && r.__img) { fs.writeFileSync(r.__img, Buffer.from(r.data.split(',')[1], 'base64')); delete r.data; }
console.log(JSON.stringify(r, null, 1));
await b.close();

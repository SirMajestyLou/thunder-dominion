// usage: [VW= VH= TOUCH=1 SHOT=/tmp/x.jpg Q='?test'] node run.mjs '<js using D>' | file.js
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
const E = process.env, three = fs.readFileSync('/home/user/td/node_modules/three/build/three.module.min.js');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const touch = !!E.TOUCH;
const ctx = await b.newContext({ viewport: { width: +(E.VW || (touch ? 844 : 1280)), height: +(E.VH || (touch ? 390 : 720)) }, hasTouch: touch, isMobile: touch, userAgent: touch ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' : undefined });
const pg = await ctx.newPage(); let errs = 0;
pg.on('console', m => { const t = m.text(); if (t.includes('GPU stall') || t.includes('GL Driver')) return; if (m.type() === 'error' || m.type() === 'warning' || m.type() === 'log') { if (m.type() !== 'log') errs++; console.log('[' + m.type() + ']', t.slice(0, 1200)); } });
pg.on('pageerror', e => { errs++; console.log('[pageerror]', e.message, (e.stack || '').split('\n').slice(0, 6).join(' | ')); });
await pg.exposeFunction('shot', async name => { await pg.screenshot({ path: `/tmp/${name}.jpg`, type: 'jpeg', quality: 72 }); return 1; });
await pg.route('**/three.module.min.js', r => r.fulfill({ body: three, contentType: 'application/javascript' }));
await pg.goto('file:///home/user/td/dist/index.html' + (E.Q == null ? '?test' : E.Q));
await pg.waitForFunction(() => window.__TD && window.__TD.G.state === 'menu', null, { timeout: 60000 });
const arg = process.argv[2] || 'return 1', src = arg.endsWith('.js') ? fs.readFileSync(arg, 'utf8') : arg;
globalThis.pg = pg;
const r = await pg.evaluate(async (code) => { const D = window.__TD; window.wait = async (f, ms = 60000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('wait timeout'); await new Promise(r => setTimeout(r, 30)); } }; return await (new Function('D', 'return (async()=>{' + code + '})()'))(D); }, src);
if (E.SHOT) { await pg.evaluate(() => { const D = window.__TD; D.frame(performance.now()); }); await pg.screenshot({ path: E.SHOT, type: 'jpeg', quality: 80 }); }
console.log(JSON.stringify(r, null, 1)); console.log('errors:', errs);
await b.close();

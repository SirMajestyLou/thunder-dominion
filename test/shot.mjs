// usage: node shot.mjs <monsterId> [out.png] [map] [time]
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
const id = process.argv[2] || 'tempestrox', out = process.argv[3] || `/tmp/${id}.png`, map = process.argv[4] || 'base', time = process.argv[5] || 'day';
const three = fs.readFileSync('/home/user/td/node_modules/three/build/three.module.min.js');
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1280, height: 960 } });
pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[' + m.type() + ']', m.text().slice(0, 600)); });
pg.on('pageerror', e => console.log('[pageerror]', e.message, (e.stack || '').split('\n').slice(0, 4).join(' | ')));
await pg.route('**/three.module.min.js', r => r.fulfill({ body: three, contentType: 'application/javascript' }));
await pg.goto('file:///home/user/td/dist/index.html');
await pg.waitForFunction(() => window.__TD, null, { timeout: 20000 });
const info = await pg.evaluate(async ({ id, map, time }) => {
  const D = window.__TD, t0 = performance.now(); D.G.autoOff = true; D.setup(map, time, 'clear'); const t1 = performance.now();
  D.G.world.cm.visible=false; const m = D.spawn(id, 0, 0, 0); const t2 = performance.now(); m.inp.mz=1; D.step(1 / 30, 30); m.inp.mz=0; D.step(1/30,12);
  const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 960; const cx = cv.getContext('2d');
  const ht = m.def.ht, d = Math.max(ht, m.def.r * 2.4) * 1.75, views = [[0, d, ht * .55], [Math.PI / 2, d, ht * .55], [Math.PI, d, ht * .55], [Math.PI + .0, d * 1.55, ht * 1.25]];
  D.G.ren.setPixelRatio(1); D.G.ren.setSize(640, 480, false); D.G.cam.aspect = 640 / 480; D.G.cam.updateProjectionMatrix();
  for (let i = 0; i < 4; i++) { D.view(m, views[i][0], views[i][1], views[i][2]); D.render(); cx.drawImage(D.G.ren.domElement, (i % 2) * 640, (i >> 1) * 480, 640, 480); }
  let tris = 0; m.root.traverse(o => { if (o.geometry) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.count || 1); });
  return { url: cv.toDataURL('image/jpeg', .9), world: t1 - t0, mon: t2 - t1, tris };
}, { id, map, time });
fs.writeFileSync(out.replace('.png', '.jpg'), Buffer.from(info.url.split(',')[1], 'base64'));
console.log('world ms', info.world | 0, 'monster ms', info.mon | 0, 'tris', info.tris | 0);
await b.close();

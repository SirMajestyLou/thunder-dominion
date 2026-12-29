import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';
'use strict';
/* =====================================================================
   THUNDER DOMINION — core: math helpers, noise, save data, quality tiers
   ===================================================================== */
const T = THREE, V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const sat = x => x < 0 ? 0 : x > 1 ? 1 : x;
const sstep = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const rsign = () => Math.random() < .5 ? -1 : 1;
const pick = a => a[(Math.random() * a.length) | 0];
const easeOut = t => 1 - (1 - t) * (1 - t);
const easeIn = t => t * t;
const easeIO = t => t * t * (3 - 2 * t);
const hyp = Math.hypot;
function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hash3 = (x, y, z) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 2147483647 & 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// 3D value noise in [0,1]; per = optional lattice period (for tiling textures)
function noise3(x, y, z, per) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const w = per ? (a => ((a % per) + per) % per) : (a => a);
  const x0 = w(xi), x1 = w(xi + 1), y0 = w(yi), y1 = w(yi + 1), z0 = w(zi), z1 = w(zi + 1);
  const a = lerp(lerp(hash3(x0, y0, z0), hash3(x1, y0, z0), fx), lerp(hash3(x0, y1, z0), hash3(x1, y1, z0), fx), fy);
  const b = lerp(lerp(hash3(x0, y0, z1), hash3(x1, y0, z1), fx), lerp(hash3(x0, y1, z1), hash3(x1, y1, z1), fx), fy);
  return lerp(a, b, fz);
}
function fbm(x, y, z, oct = 4, per) { let s = 0, a = .5, n = 0; for (let i = 0; i < oct; i++) { s += a * noise3(x, y, z, per); n += a; x *= 2; y *= 2; z *= 2; if (per) per *= 2; a *= .5; } return s / n; }
const ridge = (x, y, z, oct = 4, per) => { let s = 0, a = .5, n = 0; for (let i = 0; i < oct; i++) { s += a * (1 - Math.abs(noise3(x, y, z, per) * 2 - 1)); n += a; x *= 2; y *= 2; z *= 2; if (per) per *= 2; a *= .5; } return s / n; };
// Worley: returns [f1, f2-f1] distances, period-wrapped
function worley(x, y, z, per) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let f1 = 9, f2 = 9;
  const w = per ? (a => ((a % per) + per) % per) : (a => a);
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = xi + i, cy = yi + j, cz = zi + k, wx = w(cx), wy = w(cy), wz = w(cz);
    const px = cx + hash3(wx, wy, wz), py = cy + hash3(wy + 31, wz + 17, wx + 5), pz = cz + hash3(wz + 73, wx + 11, wy + 47);
    const d = hyp(px - x, py - y, pz - z);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  return [f1, f2 - f1];
}
const _v1 = new V3(), _v2 = new V3(), _v3 = new V3(), _v4 = new V3(), _q1 = new T.Quaternion(), _q2 = new T.Quaternion(), _m1 = new T.Matrix4(), _c1 = new T.Color();
const col = (h) => new T.Color(h);
const $ = id => document.getElementById(id);
function el(tag, cls, html, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }

/* ---------- persistent save (settings + progress), always guarded ---------- */
const Save = {
  key: 'thunder-dominion-v1',
  d: { set: { quality: 'auto', vol: .8, music: .7, sens: 1, shake: 1, diff: 1, btn: 1, invY: 0, hints: 1 }, best: {}, camp: null, wins: 0 },
  load() { try { const s = localStorage.getItem(this.key); if (s) { const o = JSON.parse(s); Object.assign(this.d.set, o.set || {}); this.d.best = o.best || {}; this.d.camp = o.camp || null; this.d.wins = o.wins || 0; } } catch (e) { } },
  store() { try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch (e) { } }
};
Save.load();
const SET = Save.d.set;

/* ---------- device + quality ---------- */
const IS_TOUCH = (('ontouchstart' in window) || navigator.maxTouchPoints > 1) && /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent + (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform || '') ? ' iPad' : ''));
const QT = { // pr: pixel-ratio cap, sh: shadow map, sc: sculpt resolution, pt: particles, db: debris, bump, far, flock
  low: { pr: .75, sh: 0, sc: .72, pt: 900, db: 70, bump: 0, far: 1500, flock: 900, tree: .4, rain: 1500 },
  medium: { pr: 1, sh: 1024, sc: .85, pt: 1800, db: 130, bump: 1, far: 1900, flock: 1500, tree: .7, rain: 3000 },
  high: { pr: 1.5, sh: 2048, sc: 1, pt: 3600, db: 240, bump: 1, far: 2400, flock: 2600, tree: 1, rain: 5000 },
  ultra: { pr: 2, sh: 4096, sc: 1.15, pt: 6000, db: 400, bump: 1, far: 3000, flock: 4000, tree: 1, rain: 8000 }
};
const G = { // global game state
  t: 0, rt: 0, dt: 0, ts: 1, hitPause: 0, mode: null, state: 'boot', mons: [], units: [], player: null, world: null,
  q: QT.high, qName: 'high', dyn: 1, fpsAvg: 60, shake: 0, paused: false, match: null, aud: null
};
function resolveQuality() {
  let n = SET.quality;
  if (n === 'auto') n = IS_TOUCH ? 'medium' : ((navigator.hardwareConcurrency || 4) >= 8 ? 'high' : 'medium');
  G.qName = n; G.q = QT[n]; G.auto = SET.quality === 'auto'; G.dyn = 1;
}
resolveQuality();

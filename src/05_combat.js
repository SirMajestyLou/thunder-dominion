/* =====================================================================
   COMBAT — the shared monster body: meters, attack phases, hit resolution,
   poise / stagger, knockback, projectiles, beams, area damage, stepping legs
   ===================================================================== */
const MON = {};        // monster definitions (filled by the monster files)
const ROSTER = ['tempestrox', 'cindermaul', 'vespermaw', 'prismarch', 'coilgrave', 'palestrider', 'nimbelle', 'quintarch', 'murmur', 'gloamwing', 'oldcairn', 'boghammer', 'twintusk', 'hollowchoir', 'bristlemoon', 'mycelarch', 'halberd', 'lodestar'];
const HP_SCALE = 3.3;
const BAL = {"tempestrox":[1.268,1.153],"cindermaul":[0.838,0.904],"vespermaw":[1.093,1.055],"prismarch":[0.78,0.867],"coilgrave":[0.935,0.964],"palestrider":[1.222,1.11],"nimbelle":[1.306,1.174],"quintarch":[1.043,1.027],"murmur":[1.417,1.232],"gloamwing":[1.661,1.366],"oldcairn":[0.691,0.794],"boghammer":[1.02,1.014],"twintusk":[0.653,0.767],"hollowchoir":[1.297,1.169],"bristlemoon":[0.985,0.994],"mycelarch":[0.71,0.824],"halberd":[1.232,1.135],"lodestar":[1.241,1.139]}; // per-monster [health, damage] balance multipliers from simulated round robins // global health scale: tunes battles to two or three minutes
const ATK_KEYS = ['light', 'heavy', 'close', 'ranged', 'special', 'ult'];
const DIFF = [{ n: 'Easy', out: .75, inn: 1.25, react: .55, aim: 26, aggr: .6 }, { n: 'Normal', out: 1, inn: 1, react: .32, aim: 13, aggr: 1 }, { n: 'Hard', out: 1.15, inn: .88, react: .2, aim: 7, aggr: 1.25 }, { n: 'Brutal', out: 1.3, inn: .78, react: .12, aim: 3, aggr: 1.5 }];

/* ---------- stepping legs with 2-bone IK: real ground contact for every walker ---------- */
class Legs {
  constructor(m, defs, o = {}) {
    this.m = m; this.o = Object.assign({ stepH: m.def.ht * .12, stepT: .34, thresh: m.def.r * .55, lead: .16, snd: 'step', vol: 1 }, o); this.active = -1; this.lift = 0;
    this.legs = defs.map(d => ({ hip: m.bones[d.hip], knee: m.bones[d.knee], tip: new V3(...d.tip), grp: d.grp || 0, pole: new V3(...(d.pole || [0, 0, 1])), cur: new V3(), from: new V3(), to: new V3(), t: -1, home: new V3(), init: false, up: 0, broken: false }));
    this.ng = 1 + Math.max(...this.legs.map(l => l.grp));
  }
  update(dt) {
    const m = this.m, o = this.o, c = Math.cos(m.yaw), s = Math.sin(m.yaw), sp = hyp(m.vel.x, m.vel.z), spf = sat(sp / (m.def.speed + 1)), air = m.alt > 4 || m.dead;
    let busy = false, lift = 0; for (const L of this.legs) if (L.t >= 0 && L.grp === this.active) busy = true; if (!busy) this.active = -1;
    for (const L of this.legs) {
      const hx = L.tip.x * c + L.tip.z * s, hz = -L.tip.x * s + L.tip.z * c;
      L.home.set(m.pos.x + hx + m.vel.x * o.lead, 0, m.pos.z + hz + m.vel.z * o.lead); L.home.y = groundH(L.home.x, L.home.z) + L.tip.y;
      if (!L.init) { L.cur.copy(L.home); L.init = true; }
      if (air) { L.cur.lerp(_v1.set(m.pos.x + hx * .8, m.pos.y + m.alt + L.tip.y - m.def.ht * .1, m.pos.z + hz * .8), sat(dt * 10)); L.t = -1; L.wasAir = true; }
      else if (L.wasAir) { L.wasAir = false; L.cur.copy(L.home); }
      else if (L.t < 0) {
        const d = hyp(L.cur.x - L.home.x, L.cur.z - L.home.z);
        if (d > o.thresh * (1.15 - .5 * spf) && (this.active < 0 || this.active === L.grp) || d > o.thresh * 2.6) { this.active = L.grp; L.t = 0; L.from.copy(L.cur); const k = Math.min(1, o.thresh * .85 / (sp + .001)); L.to.set(L.home.x + m.vel.x * k * (sp > 1 ? 1 : 0), 0, L.home.z + m.vel.z * k * (sp > 1 ? 1 : 0)); L.to.y = groundH(L.to.x, L.to.z) + L.tip.y; }
      } else {
        L.t += dt / (o.stepT * (1.25 - .55 * spf)); const f = Math.min(L.t, 1), e = easeIO(f); L.cur.lerpVectors(L.from, L.to, e); L.up = Math.sin(f * PI) * o.stepH; L.cur.y += L.up; lift += L.up;
        if (L.t >= 1) { L.t = -1; L.up = 0; L.cur.copy(L.to); if (!m.silent) m.footfall(L.cur, o); }
      }
      if (L.broken) continue;
      _v2.set(L.pole.x * c + L.pole.z * s, L.pole.y, -L.pole.x * s + L.pole.z * c);
      ik2(L.hip, L.knee, L.tip, L.ovOn ? L.ov : L.cur, _v2); L.ovOn = false;
    }
    this.lift = lift / this.legs.length;
  }
}

/* ---------- projectiles (pooled per visual type) ---------- */
const Proj = {
  list: [], pools: {}, geos: null,
  init() {
    this.geos = { orb: new T.IcosahedronGeometry(1, 2), rock: new T.DodecahedronGeometry(1, 0), spine: new T.ConeGeometry(.35, 3.4, 6).rotateX(PI / 2), shard: new T.OctahedronGeometry(1, 0).scale(.5, .5, 1.8), wave: new T.TorusGeometry(1, .14, 6, 20), car: new T.BoxGeometry(1.2, .9, 2.4), bolt: new T.IcosahedronGeometry(1, 1).scale(.45, .45, 2.2), shell: new T.CylinderGeometry(.3, .3, 1.6, 6).rotateX(PI / 2) };
    this.grp = new T.Group(); G.scene.add(this.grp);
  },
  mesh(vis, color) {
    const pool = this.pools[vis] || (this.pools[vis] = []); let m = pool.pop();
    if (!m) { const solid = vis === 'rock' || vis === 'car' || vis === 'spine' || vis === 'shell'; m = new T.Mesh(this.geos[vis === 'magma' || vis === 'spore' ? 'orb' : vis] || this.geos.orb, solid ? new T.MeshStandardMaterial({ roughness: .8, flatShading: true }) : new T.MeshBasicMaterial({ transparent: true, opacity: .92, blending: vis === 'wave' ? T.AdditiveBlending : T.NormalBlending, depthWrite: vis !== 'wave', fog: false })); m.userData.vis = vis; this.grp.add(m); }
    m.material.color.set(color); m.visible = true; return m;
  },
  // o: {p, v, g, r, life, dmg, pd, kb, el, ex, vis, col, src, team, pierce, heavy, onHit, grow, trail}
  spawn(o) { const p = Object.assign({ g: 0, r: 4, life: 5, pd: 10, kb: 20, el: 'phys', ex: 0, vis: 'orb', col: 0xffffff, t: 0, hitSet: null }, o); p.p = o.p.clone(); p.v = o.v.clone(); p.m = this.mesh(p.vis, p.col); p.m.scale.setScalar(p.r * (p.vs || 1)); p.m.position.copy(p.p); this.list.push(p); return p; },
  kill(p, i) { p.m.visible = false; this.pools[p.m.userData.vis].push(p.m); this.list.splice(i, 1); },
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i]; p.t += dt; p.v.y -= p.g * dt;
      const steps = Math.max(1, Math.ceil(p.v.length() * dt / Math.max(p.r * 1.5, 6))), sdt = dt / steps; let dead = false;
      for (let s = 0; s < steps && !dead; s++) {
        p.p.addScaledVector(p.v, sdt);
        if (p.grow) p.r += p.grow * sdt;
        // monsters
        for (const m of G.mons) { if (m.dead || m.team === p.team || m === p.src || m.invuln > 0 || (p.hitSet && p.hitSet.has(m))) continue; const h = m.hitTest(p.p, p.r); if (h) { const res = m.takeHit({ dmg: p.dmg, pd: p.pd, kb: p.kb, dir: _v1.copy(p.v).setY(0).normalize(), el: p.el, src: p.src, point: p.p, mul: h.mul, tag: h.tag, proj: p, heavy: p.heavy, aoe: p.ex > 0 }); if (res === 'reflect') { p.v.multiplyScalar(-1); p.team = m.team; p.src = m; p.t = 0; break; } if (res === 'pass') { (p.hitSet = p.hitSet || new Set()).add(m); continue; } if (p.onHit) p.onHit(p, m); if (p.pierce) (p.hitSet = p.hitSet || new Set()).add(m); else { dead = true; break; } } }
        if (dead) break;
        // military units
        if (p.team !== 2) for (const u of G.units) { if (u.dead) continue; if (u.pos.distanceTo(p.p) < u.r + p.r) { u.hurt(p.dmg, p.src); if (!p.pierce) { dead = true; break; } } }
        if (dead) break;
        const gh = groundH(p.p.x, p.p.z), wl = G.world.water;
        if (p.p.y < gh + (p.vis === 'wave' ? -30 : 0) || (!p.noStruct && G.world.pointIn(p.p))) { dead = true; if (wl != null && gh < wl && p.p.y < wl + 2) { _v2.copy(p.p); _v2.y = wl; FX.puff(_v2, 0xcfe6f0, 8, p.r * 1.5, 30, 1, false); Aud.play('splash', .5, p.p); } break; }
        if (p.vis === 'wave' && p.p.y < gh + p.r * .5) p.p.y = gh + p.r * .5;
      }
      const m = p.m; m.position.copy(p.p); if (p.vis === 'rock' || p.vis === 'car') { m.rotation.x += dt * 5; m.rotation.z += dt * 3; } else { _v1.copy(p.p).add(p.v); m.lookAt(_v1); } m.scale.setScalar(p.r * (p.vs || 1));
      if (p.vis === 'wave') m.material.opacity = sat(1.2 - p.t / p.life) * .8;
      if (p.trail && Math.random() < .8) { const c = _c1.set(p.tc || p.col); (p.trail === 2 ? FX.smoke : FX.glow).spawn(p.p.x + rnd(-1, 1) * p.r * .4, p.p.y + rnd(-1, 1) * p.r * .4, p.p.z + rnd(-1, 1) * p.r * .4, 0, 2, 0, p.r * (p.trail === 2 ? 1.6 : 1.3), .45, c.r, c.g, c.b, p.trail === 2 ? .4 : .7, p.trail === 2 ? p.r : -p.r, 0, 0); }
      if (dead || p.t > p.life || hyp(p.p.x, p.p.z) > 1500) {
        if (dead || p.exEnd) { if (p.ex) { FX.blast(p.p, p.ex, p.col); areaDamage(p.p, p.ex, p.dmg * .7, p.el, p.src, { kb: p.kb, pd: p.pd, team: p.team }); G.world.hit(p.p, p.ex * .8, p.dmg * 1.3, p.src); G.world.crush(p.p.x, p.p.z, p.ex * .8, p.p.y); } else { FX.impact(p.p, clamp(p.dmg / 60, .2, 1.4), p.col); G.world.hit(p.p, Math.max(p.r * 2.2, 10), p.dmg, p.src); if (p.dmg > 20) Aud.play('hit', clamp(p.dmg / 80, .2, .8), p.p); } if (p.onEnd) p.onEnd(p); }
        this.kill(p, i);
      }
    }
  },
  clear() { for (let i = this.list.length - 1; i >= 0; i--) this.kill(this.list[i], i); }
};
// area damage to every enemy of src (or to all if src is null)
function areaDamage(p, r, dmg, el, src, o = {}) {
  let n = 0; const team = o.team != null ? o.team : src ? src.team : -1;
  for (const m of G.mons) { if (m.dead || m === src || m.team === team || m.invuln > 0) continue; const d = hyp(m.pos.x - p.x, m.pos.z - p.z) - m.def.r * .7; if (d > r) continue; const my = m.pos.y + m.alt; if (p.y > my + m.def.ht + r * .6 || p.y < my - r) continue; const dir = o.dir ? _v1.copy(o.dir) : _v1.set(m.pos.x - p.x, 0, m.pos.z - p.z).normalize(); const f = o.flat ? 1 : 1 - .45 * sat(d / r); if (m.takeHit({ dmg: dmg * f, pd: (o.pd == null ? dmg * .5 : o.pd) * f, kb: (o.kb || 0) * f, dir, el, src, point: _v2.set(m.pos.x, my + m.def.ht * .5, m.pos.z), aoe: true, heavy: o.heavy, up: o.up })) { n++; if (o.slow) m.slow(o.slow, .5); if (o.each) o.each(m); } }
  if (team !== 2) for (const u of G.units) { if (u.dead) continue; if (hyp(u.pos.x - p.x, u.pos.z - p.z) < r + u.r && Math.abs(u.pos.y - p.y) < r + 30) { u.hurt(dmg, src); n++; } }
  return n;
}
// ray march for beams: returns distance to first blocker along dir (monsters by hit-spheres, structures, ground)
function rayHit(o, d, max, src, out) {
  let best = max, hitM = null, hitInfo = null, hitU = null;
  for (const m of G.mons) { if (m === src || m.dead || (src && m.team === src.team) || m.invuln > 0) continue; for (const h of m.hsW) { _v1.subVectors(h.p, o); const t = _v1.dot(d); if (t < 0 || t > best) continue; const d2 = _v1.lengthSq() - t * t; if (d2 < h.r * h.r) { best = t - Math.sqrt(h.r * h.r - d2) * .6; hitM = m; hitInfo = h; } } }
  if (!src || src.team !== 2) for (const u of G.units) { if (u.dead) continue; _v1.subVectors(u.pos, o); const t = _v1.dot(d); if (t < 0 || t > best) continue; if (_v1.lengthSq() - t * t < (u.r + 4) * (u.r + 4)) { best = t; hitU = u; hitM = null; } }
  let hs = false; for (let t = 10; t < best; t += 14) { _v2.copy(o).addScaledVector(d, t); if (_v2.y < groundH(_v2.x, _v2.z) || G.world.pointIn(_v2)) { best = t; hitM = null; hitU = null; hs = true; break; } }
  if (out) { out.m = hitM; out.h = hitInfo; out.u = hitU; out.solid = hs; } return best;
}

/* ---------- the monster body ---------- */
class Mon {
  constructor(id, team, x, z, yaw) {
    const d = this.def = MON[id]; this.id = id; this.team = team; this.pos = new V3(x, groundH(x, z), z); this.yaw = yaw || 0; this.vel = new V3(); this.kv = new V3(); this.alt = d.hover || 0; this.vy = 0;
    const B = BAL[id] || [1, 1]; this.hpMax = d.hp * HP_SCALE * B[0]; this.hp = this.hpMax; this.stam = 100; this.en = 20; this.poiseMax = d.poise; this.poise = d.poise; this.out = B[1]; this.inn = 1;
    this.st = 'idle'; this.stT = 0; this.atk = null; this.ak = ''; this.at = 0; this.ph = 0; this.fired = 0; this.cd = {}; this.buf = null; this.bufT = 0;
    this.inp = { mx: 0, mz: 0, yaw: this.yaw, light: 0, heavy: 0, close: 0, ranged: 0, special: 0, ult: 0, dodge: 0, move: 0, defend: 0 };
    this.aim = new V3(x, 0, z + 100); this.invuln = 0; this.weakT = 0; this.slowT = 0; this.slowF = 1; this.burnT = 0; this.pinT = 0; this.stamDelay = 0; this.poiseDelay = 0; this.dead = false; this.defOn = 0; this.mvOn = 0; this.mvT = 0; this.flying = false; this.rooted = 0;
    this.A = { t: rnd(10), mv: 0, ph: 0, sw: 0, ak: '', ap: 0, af: 0, hit: 0, hx: 0, hz: 0, stag: 0, dead: 0, def: 0, lean: 0, turn: 0, acc: 0, dod: 0, mvk: 0, glow: 1, land: 0, weak: 0, fwd: 0, side: 0 };
    this.hs = []; this.hsW = []; this.parts = []; this.wounds = []; this.fx = {}; this.S = {}; // S = per-monster custom state
    this.root = new T.Group(); this.bones = {}; this.U = null; this.legs = null; this.plowT = 0; this.stepT = 0; this.lastYaw = this.yaw; this.speedMul = 1; this.silent = false;
    d.build(this); G.scene.add(this.root);
    this.root.position.copy(this.pos); this.root.rotation.y = this.yaw; this.root.updateMatrixWorld(true);
    for (const h of this.hs) this.hsW.push({ p: new V3(), r: h.r, mul: h.mul || 1, tag: h.tag || '' });
    this.syncHS();
  }
  get fwd() { return _fw.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  get center() { return _ce.set(this.pos.x, this.pos.y + this.alt + this.def.ht * .55, this.pos.z); }
  get busy() { return this.st !== 'idle'; }
  get core() { let b = null; for (const w of this.hsW) if (!w.off && (!b || w.r > b.r)) b = w; return b ? b.p : this.center; } // centre of the biggest hit volume: what the AI and the military aim at
  gain(x) { this.en = Math.min(100, this.en + x); }
  slow(t, f) { this.slowT = Math.max(this.slowT, t); this.slowF = Math.min(this.slowF, f); }
  syncHS() { for (let i = 0; i < this.hs.length; i++) { const h = this.hs[i], w = this.hsW[i]; if (h.w) w.p.copy(h.w); else if (h.b) { w.p.copy(h.o || _z0).applyMatrix4(h.b.matrixWorld); } else w.p.set(this.pos.x, this.pos.y + this.alt + (h.y || this.def.ht * .5), this.pos.z); w.r = h.r; w.mul = h.mul || 1; w.off = !!h.off; } }
  hitTest(p, r) { let best = null, bd = 1e9; for (const w of this.hsW) { if (w.off) continue; const d = w.p.distanceTo(p) - w.r - r; if (d < 0 && d < bd) { bd = d; best = w; } } return best; }
  nearestHS(p) { let best = this.hsW[0], bd = 1e9; for (const w of this.hsW) { if (w.off) continue; const d = w.p.distanceTo(p) - w.r; if (d < bd) { bd = d; best = w; } } return best; }
  muzzle(a, out) { const mz = a && a.muz != null ? a.muz : this.def.muz; if (typeof mz === 'string' && this.bones[mz]) return out.setFromMatrixPosition(this.bones[mz].matrixWorld); if (typeof mz === 'function') return mz(this, out); const o = mz || [0, this.def.ht * .7, this.def.r]; return out.set(o[0], o[1], o[2]).applyAxisAngle(_up, this.yaw).add(this.pos).setY(this.pos.y + this.alt + o[1]); }
  // aim direction from a point, clamped to a cone around facing unless the body is omnidirectional
  aimDir(from, out, a) {
    out.subVectors(this.aim, from); if (out.lengthSq() < 1) out.copy(this.fwd); out.normalize();
    if (!this.def.omni && !(a && a.free)) { const ay = Math.atan2(out.x, out.z), d = angDiff(this.yaw, ay), lim = (a && a.cone) || 1.15; if (Math.abs(d) > lim) { const ny = this.yaw + Math.sign(d) * lim, h = hyp(out.x, out.z); out.x = Math.sin(ny) * h; out.z = Math.cos(ny) * h; out.normalize(); } out.y = clamp(out.y, -.75, .8); out.normalize(); }
    if (G.wxMul && G.wxMul.drift && !this.isPlayer) { out.x += rnd(-.04, .04); out.z += rnd(-.04, .04); out.normalize(); }
    return out;
  }
  footfall(p, o) { const mass = this.def.mass; Aud.play(mass < .7 ? 'stepLight' : 'step', clamp(mass * .55, .15, 1) * (o.vol || 1), p); if (mass >= .7) FX.shake(.035 * mass, p); const wl = G.world.water; if (wl != null && groundH(p.x, p.z) < wl - 1) { _v3.set(p.x, wl + 1, p.z); FX.puff(_v3, 0xd8eef5, 5, this.def.r * .3, 22, .9, false); if (Math.random() < .4) Aud.play('splash', .3, p); } else FX.dust(p, this.def.r * .32 * Math.sqrt(mass), 3); G.world.crush(p.x, p.z, this.def.r * .4); }
  /* ---- actions ---- */
  canStart(key) { const a = this.def.atk[key]; if (!a || this.dead) return false; if (this.st !== 'idle' && !(this.st === 'atk' && this.ph === 2 && this.at > this.atk.r * .55)) return false; if ((this.cd[key] || 0) > 0) return false; if (this.stam < Math.min(a.st || 0, 12)) return false; if ((a.en || 0) > this.en) return false; if (a.can && !a.can(this)) return false; if (this.alt > (this.def.hover || 0) + 6 && !a.air && !this.flying) return false; return true; }
  start(key) {
    if (!this.canStart(key)) return false; const a = this.def.atk[key]; this.st = 'atk'; this.atk = a; this.ak = key; this.at = 0; this.ph = 0; this.fired = 0; this.stam = Math.max(0, this.stam - (a.st || 0)); this.en -= a.en || 0; this.stamDelay = .8; this.hitSet = new Set(); this.S.tick = 0;
    if (a.cd) this.cd[key] = a.cd; if (a.start) a.start(this, a); if (a.k === 'leap') { const p = this.aimGround(a.rng, _v4), dx = p.x - this.pos.x, dz = p.z - this.pos.z, dist = hyp(dx, dz) || 1; this.S.lx = dx / a.a; this.S.lz = dz / a.a; this.teleP = p.clone(); FX.tele(p, a.rad, a.w + a.a, a.col || 0xff3b2e); }
    if (a.tele) { const p = a.at === 'aim' ? this.aimGround(a.rng || 400, _v4) : this.pos; this.teleP = p.clone(); FX.tele(p, a.rad, a.w + (a.delay || 0), a.col || 0xff3b2e); }
    if (a.roar || key === 'ult') { Aud.roar(this.id, 1, this.pos); if (key === 'ult' && typeof UI !== 'undefined') UI.ultFlash(this, a.n); }
    if (a.sw0) Aud.play(a.sw0, .8, this.pos); else if (a.w > .5) Aud.play(key === 'ult' || key === 'special' ? 'charge' : 'whoosh', .5, this.pos);
    this.A.glow = key === 'ult' ? 3 : a.w > .6 ? 2 : 1.3; if (this.isPlayer && typeof UI !== 'undefined') UI.moveCall(key); return true;
  }
  aimGround(maxR, out) { out.copy(this.aim); const dx = out.x - this.pos.x, dz = out.z - this.pos.z, d = hyp(dx, dz); if (d > maxR) { out.x = this.pos.x + dx / d * maxR; out.z = this.pos.z + dz / d * maxR; } out.y = groundH(out.x, out.z); return out; }
  endAttack() { const a = this.atk; if (a) { if (a.end) a.end(this, a); if (a.weakAfter) this.weakT = Math.max(this.weakT, a.weakAfter); } this.st = 'idle'; this.atk = null; this.ak = ''; }
  // melee sweep: hits enemies, units and structures inside an arc in front
  melee(a, scale = 1) {
    const f = this.fwd, rng = a.rng, hy = this.pos.y + this.alt + (a.h != null ? a.h : this.def.ht * .5); let any = false;
    const strike = _st.set(this.pos.x + f.x * rng * .75, hy, this.pos.z + f.z * rng * .75);
    for (const m of G.mons) {
      if (m === this || m.dead || m.team === this.team || m.invuln > 0 || this.hitSet.has(m)) continue;
      const dx = m.pos.x - this.pos.x, dz = m.pos.z - this.pos.z, d = hyp(dx, dz); if (d - m.def.r > rng) continue;
      if (d > this.def.r * .8 && !a.all) { const ang = Math.abs(angDiff(this.yaw, Math.atan2(dx, dz))), ext = Math.asin(Math.min(1, m.def.r * .8 / d)); if (ang - ext > (a.arc || 1)) continue; }
      const my = m.pos.y + m.alt; if (my > this.pos.y + this.alt + (a.reach || this.def.reach || this.def.ht * 1.15) || (!a.sky && my + m.def.ht < this.pos.y + this.alt - 10)) continue;
      const h = m.nearestHS(_v4.set(this.pos.x + dx / (d || 1) * Math.max(0, d - m.def.r), hy, this.pos.z + dz / (d || 1) * Math.max(0, d - m.def.r)));
      const dir = _v1.set(a.pull ? -dx : dx, 0, a.pull ? -dz : dz).normalize(); if (a.kbDir === 'fwd') dir.copy(f);
      this.hitSet.add(m); const res = m.takeHit({ dmg: a.dmg * scale, pd: (a.pd == null ? a.dmg * .6 : a.pd) * scale, kb: a.kb || 0, dir, el: a.el || 'phys', src: this, point: h.p, mul: h.mul, tag: h.tag, heavy: a.heavy, up: a.up, melee: true });
      if (res) { any = true; if (a.onHit) a.onHit(this, m, a); }
    }
    for (const u of G.units) { if (u.dead || this.hitSet.has(u)) continue; const dx = u.pos.x - this.pos.x, dz = u.pos.z - this.pos.z, d = hyp(dx, dz); if (d - u.r > rng || u.pos.y > this.pos.y + this.alt + (a.reach || this.def.ht * 1.25)) continue; if (d > this.def.r && !a.all && Math.abs(angDiff(this.yaw, Math.atan2(dx, dz))) > (a.arc || 1) + .25) continue; this.hitSet.add(u); u.hurt(a.dmg * scale * 2, this); any = true; }
    if (!a.noStruct) { strike.y = this.pos.y + this.alt + Math.min(this.def.ht * .5, 40); const k = G.world.hit(strike, rng * .42 + 6, a.dmg * 1.25 * scale, this); if (k && !any) { FX.impact(strike, .6); Aud.play('hit', .5, strike); FX.shake(.08, strike); } G.world.crush(strike.x, strike.z, rng * .4); }
    return any;
  }
  // fire the ranged part of an attack
  shoot(a, o = {}) {
    const from = this.muzzle(a, new V3()), dir = this.aimDir(from, new V3(), a), n = o.n || a.cnt || 1, spr = o.spr != null ? o.spr : a.spr || 0; let sp = a.sp || 300;
    if (a.g && !a.flat) { // lob: solve a pleasant arc to the aim point
      const tgt = this.aim, dx = tgt.x - from.x, dz = tgt.z - from.z, dist = clamp(hyp(dx, dz), 30, a.rng || 700), t = dist / sp, vy = (tgt.y - from.y) / t + .5 * a.g * t; const ya = Math.atan2(dir.x, dir.z); dir.set(Math.sin(ya) * sp, clamp(vy, -sp, sp * 1.4), Math.cos(ya) * sp); sp = dir.length(); dir.normalize();
    }
    if (a.ground) { dir.y = 0; dir.normalize(); from.y = groundH(from.x, from.z) + (a.pr || 4); }
    for (let i = 0; i < n; i++) {
      const d = dir.clone(); if (spr) { const ya = (n > 1 ? (i / (n - 1) - .5) : 0) * spr * (a.fan ? 1 : 0) + (a.fan ? 0 : rnd(-spr, spr) * .5); d.applyAxisAngle(_up, ya); if (!a.fan) d.y += rnd(-spr, spr) * .3; d.normalize(); }
      Proj.spawn({ p: from, v: d.multiplyScalar(sp * (o.spm || 1)), g: a.g || 0, r: a.pr || 4, life: a.life || 4, dmg: a.dmg * this.out * (o.dm || 1), pd: a.pd == null ? a.dmg * .5 : a.pd, kb: a.kb || 15, el: a.el || 'phys', ex: a.ex || 0, vis: a.vis || 'orb', col: a.col || 0xffffff, src: this, team: this.team, pierce: a.pierce, heavy: a.heavy, trail: a.trail, tc: a.tc, grow: a.grow, onHit: a.pHit, onEnd: a.pEnd, vs: a.vs, noStruct: a.noStruct, exEnd: a.exEnd });
    }
    if (a.snd) Aud.play(a.snd, .9, from); return from;
  }
  // instant beam towards the aim; returns end point
  beam(a, o = {}) {
    const from = o.from || this.muzzle(a, new V3()), dir = o.dir || this.aimDir(from, new V3(), a), out = {}, t = rayHit(from, dir, a.rng || 600, this, out), end = from.clone().addScaledVector(dir, t);
    FX.beam(from, end, a.col || 0xffffff, a.wd || 6, o.dur || .1);
    const dmg = a.dmg * this.out * (o.dm || 1);
    if (out.m) out.m.takeHit({ dmg, pd: a.pd == null ? dmg * .5 : a.pd, kb: a.kb || 5, dir: _v1.copy(dir).setY(0).normalize(), el: a.el || 'light', src: this, point: end, mul: out.h.mul, tag: out.h.tag, beam: true, heavy: a.heavy });
    else if (out.u) out.u.hurt(dmg * 2, this);
    else if (out.solid) { G.world.hit(end, a.br || 14, dmg * 1.5, this); if (Math.random() < .5) FX.sparks(end, a.col || 0xffffff, 3, 40); G.world.crush(end.x, end.z, 12, end.y); }
    return end;
  }
  aoe(a, p, scale = 1) { const n = areaDamage(p, a.rad, a.dmg * this.out * scale, a.el || 'area', this, { kb: a.kb, pd: a.pd, heavy: a.heavy, up: a.up, slow: a.slow, each: a.each ? (m => a.each(this, m, a)) : null }); if (!a.noStruct) { G.world.hit(_v4.set(p.x, p.y + 12, p.z), a.rad * .8, a.dmg * (a.sd || 1.2), this); G.world.crush(p.x, p.z, a.rad * .8); } return n; }
  /* ---- taking damage ---- */
  takeHit(h) {
    if (this.dead || this.invuln > 0) return false; const d = this.def, A = this.A, src = h.src && h.src.def ? h.src : null; if (h.dir) h.dir = h.dir.clone();
    let dmg = h.dmg * (src && !h.proj && !h.aoe && !h.beam ? src.out : 1) * this.inn * d.armor, pd = h.pd || 0, mul = h.mul || 1, weak = false;
    if (d.onHit) { const r = d.onHit(this, h); if (r === false) return false; if (r === 'reflect' || r === 'pass') return r; if (typeof r === 'number') { mul *= r; } }
    const el = h.el || 'phys'; if (d.weak && d.weak[el]) mul *= d.weak[el]; if (h.aoe && d.weak && d.weak.area) mul *= d.weak.area; if (d.res && d.res[el]) mul *= d.res[el];
    if (el === 'lightning') mul *= G.wxMul.lightning; if (el === 'fire') mul *= G.wxMul.fire;
    if (this.weakT > 0) mul *= d.weakMul || 1.45; if (this.st === 'stag' || this.st === 'down') mul *= d.stagMul || 1.2;
    // defending
    if (this.defOn > .5) { const df = d.def, front = df.all || !h.dir || (h.dir.x * Math.sin(this.yaw) + h.dir.z * Math.cos(this.yaw)) < .25; if (front) { if (df.reflect && h.proj && (df.reflect === 'all' || (df.reflect === 'energy') === ENERGY.has(el))) { Aud.play('block', .8, this.pos); FX.sparks(h.point || this.center, d.col, 10, 60); this.stam -= 8; return 'reflect'; } if (df.parry && this.defT < df.parry && src && h.melee) { src.stagger(1.3); FX.sparks(h.point || this.center, 0xffffff, 16, 80); Aud.play('block', 1, this.pos); this.gain(10); return false; } mul *= df.dr; pd *= .15; this.stam -= Math.min(22, dmg * .22); this.stamDelay = 1; if (df.thorns && src && h.melee) src.takeHit({ dmg: df.thorns, pd: df.thorns * .5, kb: 10, dir: _v3.copy(h.dir).negate(), el: 'phys', point: src.center }); h.blocked = true; } }
    if (this.st === 'atk' && this.atk && (this.atk.armor || this.ph === 1)) pd *= this.atk.armor ? .15 : .6;
    weak = mul >= 1.3; dmg *= mul; pd *= Math.min(mul, 1.6);
    this.hp -= dmg; this.poiseDelay = 3; if (!h.noPoise) this.poise -= pd; if (h.melee || h.proj) this.gain(dmg * .05); if (src) src.gain(dmg * .085);
    if (G.match) G.match.onDamage && G.match.onDamage(this, dmg, src);
    // feedback
    const big = sat(dmg / 110), pt = h.point || this.center;
    A.hit = Math.min(1.4, A.hit + .35 + big); if (h.dir) { A.hx = h.dir.x; A.hz = h.dir.z; }
    if (this.U) this.U.uFlash.value = Math.min(.9, .25 + big * .7);
    if (h.blocked) { FX.sparks(pt, 0xcfe0ff, 6, 50, 1.6); Aud.play('block', .5 + big * .4, pt); }
    else if (!h.silent) { FX.impact(pt, .3 + big, weak ? 0xffe14a : d.spark || 0xffd9a0); Aud.play(dmg > 55 ? 'hitHeavy' : 'hit', .35 + big * .65, pt); if (weak) Aud.play('weak', .7, pt); if (dmg > 25) { G.hitPause = Math.max(G.hitPause, .05 + big * .11); FX.shake((.1 + big * .45) * (this.isPlayer || (src && src.isPlayer) ? 1 : .5), pt); } if (dmg > 60 && this.alt < 12) FX.crack(this.pos, d.r * 1.1); }
    if (weak && typeof UI !== 'undefined') UI.weakPop(this);
    // knockback
    if (h.kb && h.dir && !(this.defOn > .5 && d.def.immov) && this.rooted <= 0) { const k = h.kb / d.mass * (h.blocked ? .3 : 1); this.kv.x += h.dir.x * k; this.kv.z += h.dir.z * k; if (h.up && !h.blocked && d.mass < 2.2) this.vy = Math.max(this.vy, h.up / d.mass); }
    this.woundCheck();
    if (this.hp <= 0) { this.die(src); return true; }
    if (this.poise <= 0) this.stagger(d.stagT || 1.5, true);
    else if (pd > this.poiseMax * .34 && this.st === 'atk' && this.ph === 0 && !this.atk.armor && this.ak !== 'ult') { this.endAttack(); this.st = 'stag'; this.stT = .45; }
    return true;
  }
  stagger(t, broke) { if (this.dead) return; if (this.st === 'atk') this.endAttack(); if (this.def.onStagger) this.def.onStagger(this, broke); this.st = 'stag'; this.stT = t; this.poise = this.poiseMax; this.defOn = 0; this.mvOn = 0; this.flying = false; if (broke) { Aud.play('crack', .8, this.pos); FX.sparks(this.center, 0xffffff, 14, 70, 2.5); if (typeof UI !== 'undefined') UI.pop(this, 'STAGGERED'); } }
  woundCheck() {
    const f = this.hp / this.hpMax; if (this.U) this.U.uDmg.value = Math.max(this.U.uDmg.value, sat(1 - f) * .95);
    for (const p of this.parts) if (!p.gone && f < p.at) { p.gone = true; const w = p.mesh.getWorldPosition(new V3()); p.mesh.visible = false; FX.debris(w, p.size || this.def.r * .2, 7, p.color || this.def.col, 50); FX.sparks(w, this.def.glow || 0xffb060, 14, 60); FX.smokeAt(w, 10, 3); Aud.play(p.snd || 'crack', .9, w); if (p.wound !== false) this.wounds.push({ b: p.mesh.parent, o: p.mesh.position.clone() }); if (p.on) p.on(this, p); }
    const nw = f < .2 ? 3 : f < .42 ? 2 : f < .66 ? 1 : 0; while (this.wounds.length < nw + this.parts.filter(p => p.gone && p.wound !== false).length && this.hs.length) { const h = pick(this.hs); this.wounds.push({ b: h.b || null, o: h.o ? h.o.clone() : new V3(0, 0, 0), y: h.y }); }
  }
  die(src) { this.dead = true; this.hp = 0; if (this.st === 'atk') this.endAttack(); this.st = 'dead'; this.defOn = 0; this.flying = false; this.vel.set(0, 0, 0); Aud.roar(this.id, .8, this.pos); G.hitPause = .35; FX.shake(.8); if (this.def.onDeath) this.def.onDeath(this); if (G.match) G.match.onDeath && G.match.onDeath(this, src); }
  /* ---- per-frame ---- */
  update(dt) {
    const d = this.def, A = this.A, I = this.inp; A.t += dt;
    if (this.U) { this.U.uTime.value = A.t; this.U.uFlash.value = Math.max(0, this.U.uFlash.value - dt * 5); this.U.uGlow.value = damp(this.U.uGlow.value, A.glow * (this.weakT > 0 ? .25 : 1), 6, dt); }
    if (this.dead) { A.dead = Math.min(1, A.dead + dt / 2.8); this.alt = Math.max(d.deadAlt || 0, this.alt - dt * 40); this.physics(dt, 0, 0, 0); this.finish(dt); return; }
    // timers / regen
    for (const k in this.cd) if (this.cd[k] > 0) this.cd[k] -= dt;
    this.invuln -= dt; this.weakT -= dt; this.pinT -= dt; this.rooted -= dt; if (this.slowT > 0) { this.slowT -= dt; if (this.slowT <= 0) this.slowF = 1; }
    if (this.burnT > 0) { this.burnT -= dt; this.hp -= this.burnD * dt; if (Math.random() < .3) FX.fire(this.center, d.r * .4, 1); if (this.hp <= 0) { this.die(null); return; } }
    this.stamDelay -= dt; if (this.stamDelay <= 0) this.stam = Math.min(100, this.stam + (d.stamRegen || 24) * dt * (this.defOn > .5 ? .25 : 1));
    this.poiseDelay -= dt; if (this.poiseDelay <= 0) this.poise = Math.min(this.poiseMax, this.poise + this.poiseMax * .3 * dt);
    this.gain(dt * .9);
    if (this.bufT > 0) this.bufT -= dt; else this.buf = null;
    for (const k of ATK_KEYS) if (I[k]) { this.buf = k; this.bufT = .32; I[k] = 0; }
    if (I.dodge) { this.buf = 'dodge'; this.bufT = .25; I.dodge = 0; } if (I.move) { this.buf = 'move'; this.bufT = .3; I.move = 0; }
    let mvx = I.mx, mvz = I.mz, spd = d.speed * this.speedMul * this.slowF, turnMul = 1, mvScale = 1; A.glow = damp(A.glow, 1, 2, dt);
    if (this.pinT > 0) { mvScale = 0; turnMul = .2; }
    // --- state machine
    if (this.st === 'atk') {
      const a = this.atk; this.at += dt; turnMul = a.turn != null ? a.turn : .4; mvScale = a.mv != null ? a.mv : .25;
      if (this.ph === 0) { A.af = sat(this.at / a.w); A.sw = -easeOut(A.af); if (a.windup) a.windup(this, a, dt); if (this.at >= a.w) { this.ph = 1; this.at = 0; this.fire(a); } }
      else if (this.ph === 1) { A.af = sat(this.at / (a.a || .01)); A.sw = lerp(-1, 1, easeOut(A.af)); if (a.lunge) { const f = this.fwd, k = a.lunge * (1 - A.af * .7); this.kv.x = f.x * k; this.kv.z = f.z * k; } if (a.tick) a.tick(this, a, dt); if (a.k === 'beam' && a.ticks) { this.S.tick -= dt; if (this.S.tick <= 0) { this.S.tick += a.a / a.ticks; this.beam(a, { dur: a.a / a.ticks + .06 }); } } if (a.k === 'leap') { this.kv.set(this.S.lx, 0, this.S.lz); this.alt = (this.def.hover || 0) + Math.sin(A.af * PI) * a.h; this.vy = 0; this.S.air = true; if (this.at >= a.a) { this.S.air = false; this.alt = Math.max(this.def.hover || 0, 0); this.kv.set(0, 0, 0); A.land = 1; const p = this.pos.clone(); FX.ring(p, 8, a.rad, .6, a.col || 0xffffff); FX.dust(p, a.rad * .6, 14); FX.crack(p, a.rad * .7); FX.shake(.6, p); Aud.play('hitHeavy', 1, p); this.aoe(a, p); if (a.land) a.land(this, a, p); } } if (a.hits > 1) { const n = Math.floor(A.af * a.hits); if (n > this.fired - 1 && n < a.hits) { this.fired = n + 1; this.hitSet.clear(); this.strike(a); } } if (this.at >= (a.a || 0)) { this.ph = 2; this.at = 0; } }
      else { A.af = sat(this.at / a.r); A.sw = 1 - easeIO(A.af); if (this.at >= a.r) this.endAttack(); else if (this.buf && this.at > a.r * .55 && this.tryBuf()) { } }
      A.ak = this.ak; A.ap = this.ph;
    } else { A.sw = damp(A.sw, 0, 12, dt); if (Math.abs(A.sw) < .02) A.ak = ''; }
    if (this.st === 'stag' || this.st === 'down') { this.stT -= dt; mvScale = 0; turnMul = 0; if (this.stT <= 0) { this.st = 'idle'; this.invuln = Math.max(this.invuln, .25); } }
    else if (this.st === 'dodge') { this.stT -= dt; turnMul = .3; mvScale = 0; const dd = d.dodge, f = sat(this.stT / dd.dur); this.kv.x = this.S.dx * dd.sp * (.4 + f); this.kv.z = this.S.dz * dd.sp * (.4 + f); if (this.stT <= 0) { this.st = 'idle'; if (dd.end) dd.end(this); } }
    else if (this.st === 'mv') { const r = this.moveTick(dt); if (r) { mvScale = r.mv; turnMul = r.turn; } }
    else if (this.st === 'idle') {
      // defend (hold)
      const wantDef = I.defend && this.stam > 4 && !this.flying; if (wantDef && this.defOn < .5) { this.defT = 0; if (d.def.on) d.def.on(this); Aud.play('whoosh', .3, this.pos); } if (!wantDef && this.defOn > .5 && d.def.off) d.def.off(this);
      if (wantDef && !this.defOn && this.isPlayer && typeof UI !== 'undefined') UI.moveCall('defend'); this.defOn = wantDef ? 1 : 0; if (wantDef) { this.defT += dt; mvScale = d.def.mv != null ? d.def.mv : .3; turnMul = .6; this.stam -= (d.def.cost || 5) * dt; this.stamDelay = .4; if (d.def.tick) d.def.tick(this, dt); if (d.def.heal) this.hp = Math.min(this.hpMax, this.hp + d.def.heal * dt); }
      if (this.buf && this.pinT <= 0) this.tryBuf();
    }
    if (this.st !== 'idle') this.defOn = 0;
    if (this.flying) { this.stam -= (d.mv.drain || 6) * dt; this.stamDelay = .5; if (this.stam <= 0) { this.flying = false; this.weakT = Math.max(this.weakT, 1.5); } }
    if (d.up) d.up(this, dt);
    // --- facing
    const tr = d.turn * turnMul * (this.flying ? 1.2 : 1); const dy = angDiff(this.yaw, I.yaw); this.yaw += clamp(dy, -tr * dt, tr * dt);
    A.turn = damp(A.turn, clamp(angDiff(this.lastYaw, this.yaw) / Math.max(dt, .001), -3, 3), 6, dt); this.lastYaw = this.yaw;
    // --- movement
    const ml = hyp(mvx, mvz); if (ml > 1) { mvx /= ml; mvz /= ml; }
    const f = this.fwd, fdot = ml > .01 ? (mvx * f.x + mvz * f.z) / ml : 1; if (!d.omni && !this.flying) spd *= fdot < -.3 ? .68 : fdot < .5 ? .86 : 1;
    this.physics(dt, mvx * spd * mvScale, mvz * spd * mvScale, d.accel || 5);
    A.mv = damp(A.mv, sat(hyp(this.vel.x, this.vel.z) / (d.speed * .9)), 8, dt); A.fwd = damp(A.fwd, (this.vel.x * f.x + this.vel.z * f.z) / d.speed, 8, dt); A.side = damp(A.side, (this.vel.x * f.z - this.vel.z * f.x) / d.speed, 8, dt);
    A.ph += hyp(this.vel.x, this.vel.z) * dt / (d.stride || d.r * 1.6);
    this.finish(dt);
  }
  tryBuf() {
    const b = this.buf, d = this.def;
    if (b === 'dodge') { const dd = d.dodge; if (this.st === 'idle' && this.stam >= dd.st * .6 && !this.flying && (this.cd.dodge || 0) <= 0) { this.buf = null; this.stam = Math.max(0, this.stam - dd.st); this.stamDelay = .7; this.st = 'dodge'; this.stT = dd.dur; this.cd.dodge = dd.cd || .25; this.invuln = dd.inv; let x = this.inp.mx, z = this.inp.mz; const l = hyp(x, z); if (l < .2) { const f = this.fwd; x = -f.x; z = -f.z; } else { x /= l; z /= l; } this.S.dx = x; this.S.dz = z; this.A.dod = 1; Aud.play(dd.snd || 'whoosh', .6, this.pos); if (dd.start) dd.start(this); return true; } return false; }
    if (b === 'move') { const mv = d.mv; if (this.st === 'idle' && (this.cd.move || 0) <= 0 && (this.stam >= (mv.st || 0) * .6 || this.flying)) { this.buf = null; return this.moveStart(); } return false; }
    if (this.start(b)) { this.buf = null; return true; } return false;
  }
  strike(a) { // one hit of a melee / aoe attack
    const out = this.out; let any = false;
    if (a.k === 'melee') { any = this.melee(a, 1); const f = this.fwd; _v2.set(this.pos.x + f.x * a.rng * .7, groundH(this.pos.x + f.x * a.rng * .7, this.pos.z + f.z * a.rng * .7), this.pos.z + f.z * a.rng * .7); if (a.heavy || a.slam) { FX.dust(_v2, a.rng * .35, 8); FX.crack(_v2, a.rng * .4); FX.shake(.22, _v2); Aud.play('hitHeavy', any ? .3 : .7, _v2); if (a.ring) FX.ring(_v2, 5, a.rng * .8, .5, a.col || 0xffffff, .6); } else if (!any) Aud.play('whoosh', .5, this.pos); }
    else if (a.k === 'aoe') { const p = a.at === 'aim' ? (this.teleP || this.aimGround(a.rng || 400, new V3())) : _v2.copy(this.pos).setY(this.pos.y + this.alt); if (!a.quiet) { FX.ring(p, a.rad * .15, a.rad, .55, a.col || 0xffffff, .9); FX.dust(p, a.rad * .5, 8); FX.shake(.3, p); if (p.y < groundH(p.x, p.z) + 10) FX.crack(p, a.rad * .6); Aud.play(a.snd || 'hitHeavy', 1, p); } this.aoe(a, p.clone()); }
    return any;
  }
  fire(a) { // start of active phase
    this.fired = 1; if (a.k === 'melee' || a.k === 'aoe') this.strike(a); else if (a.k === 'proj') this.shoot(a); else if (a.k === 'beam' && !a.tick) { this.beam(a); if (a.snd) Aud.play(a.snd, .9, this.pos); }
    if (a.fire) a.fire(this, a); if ((a.k === 'aoe' || a.k === 'melee') && a.snd && a.k !== 'aoe') Aud.play(a.snd, .8, this.pos);
  }
  moveStart() {
    const mv = this.def.mv; this.stam = Math.max(0, this.stam - (mv.st || 0)); this.stamDelay = .8; this.cd.move = mv.cd || 1; if (this.isPlayer && typeof UI !== 'undefined') UI.moveCall('move');
    if (mv.k === 'fly') { this.flying = !this.flying; Aud.play('whooshBig', .7, this.pos); if (mv.on) mv.on(this); return true; }
    if (mv.k === 'blink') { const f = this.inp, l = hyp(f.mx, f.mz); let x = l > .2 ? f.mx / l : this.fwd.x, z = l > .2 ? f.mz / l : this.fwd.z; FX.puff(this.center, this.def.glow, 16, this.def.r * .6, 30, .6); this.pos.x += x * mv.rng; this.pos.z += z * mv.rng; this.clampArena(); FX.puff(this.center, this.def.glow, 16, this.def.r * .6, 30, .6); this.invuln = .25; Aud.play(mv.snd || 'crystal', .7, this.pos); if (mv.on) mv.on(this); return true; }
    if (mv.k === 'fn') { return mv.on(this) !== false; }
    this.st = 'mv'; this.mvT = 0; this.hitSet = new Set(); this.S.mvLand = false;
    if (mv.k === 'leap') { const p = this.aimGround(mv.rng, _v4), dx = p.x - this.pos.x, dz = p.z - this.pos.z, dist = Math.max(hyp(dx, dz), mv.min || 40); this.S.lx = dx / hyp(dx, dz) * dist / mv.dur; this.S.lz = dz / hyp(dx, dz) * dist / mv.dur; if (!isFinite(this.S.lx)) { this.S.lx = this.fwd.x * 80; this.S.lz = this.fwd.z * 80; } this.S.tp = new V3(this.pos.x + this.S.lx * mv.dur, 0, this.pos.z + this.S.lz * mv.dur); this.S.tp.y = groundH(this.S.tp.x, this.S.tp.z); if (mv.land) FX.tele(this.S.tp, mv.land.rad, mv.dur + (mv.w || 0), 0xff7a2e); }
    else if (mv.k === 'dash') { const f = this.inp, l = hyp(f.mx, f.mz), fw = this.fwd; this.S.dx = mv.fwd || l < .2 ? fw.x : f.mx / l; this.S.dz = mv.fwd || l < .2 ? fw.z : f.mz / l; }
    Aud.play(mv.snd || 'whooshBig', .7, this.pos); if (mv.on) mv.on(this); return true;
  }
  moveTick(dt) {
    const mv = this.def.mv, A = this.A; this.mvT += dt; const t = this.mvT; A.mvk = damp(A.mvk, 1, 10, dt);
    if (mv.k === 'leap') { const w = mv.w || 0; if (t < w) return { mv: 0, turn: .5 }; const f = (t - w) / mv.dur; if (f < 1) { this.kv.set(this.S.lx, 0, this.S.lz); this.alt = (this.def.hover || 0) + Math.sin(f * PI) * mv.h; this.vy = 0; this.S.air = true; return { mv: 0, turn: .2 }; } if (!this.S.mvLand) { this.S.mvLand = true; this.S.air = false; this.alt = this.def.hover || 0; this.kv.set(0, 0, 0); A.land = 1; if (mv.land) { const p = _v2.copy(this.pos); FX.ring(p, 8, mv.land.rad, .6, mv.land.col || 0xffffff); FX.dust(p, mv.land.rad * .6, 14); FX.crack(p, mv.land.rad * .7); FX.shake(.5 * this.def.mass, p); Aud.play('hitHeavy', 1, p); this.aoe(mv.land, p.clone()); } } if (t > w + mv.dur + (mv.rec || .3)) { this.st = 'idle'; if (mv.weakAfter) this.weakT = mv.weakAfter; } return { mv: 0, turn: .1 }; }
    if (mv.k === 'dash') { if (t < (mv.w || 0)) return { mv: 0, turn: mv.fwd ? 1 : .3 }; if (mv.fwd && mv.steer) { const fw = this.fwd; this.S.dx = fw.x; this.S.dz = fw.z; } const sp = mv.sp * this.slowF; this.kv.x = this.S.dx * sp; this.kv.z = this.S.dz * sp; if (mv.dmg) { const hit = this.melee({ rng: this.def.r * 1.25, all: true, dmg: mv.dmg * this.out, pd: mv.pd || mv.dmg, kb: mv.kb || 60, heavy: mv.heavy, kbDir: 'fwd', up: mv.up, el: mv.el, reach: this.def.ht * 1.3 }); if (hit && mv.stopOnHit) { this.mvT = 99; FX.shake(.4); } } if (mv.tick) mv.tick(this, dt); if (this.mvT > (mv.w || 0) + mv.dur || (mv.cancel && this.inp.defend)) { this.st = 'idle'; this.kv.multiplyScalar(.3); if (mv.end) mv.end(this); if (mv.rec) { this.st = 'stag'; this.stT = mv.rec; this.S.softStag = true; } } return { mv: 0, turn: mv.steer || 0 }; }
    this.st = 'idle'; return null;
  }
  clampArena() { const r = hyp(this.pos.x, this.pos.z); if (r > ARENA_R) { this.pos.x *= ARENA_R / r; this.pos.z *= ARENA_R / r; } }
  physics(dt, tx, tz, acc) {
    const d = this.def, W = G.world;
    this.vel.x = damp(this.vel.x, tx, acc, dt); this.vel.z = damp(this.vel.z, tz, acc, dt);
    let vx = this.vel.x + this.kv.x, vz = this.vel.z + this.kv.z; const kf = Math.exp(-(this.alt > (d.hover || 0) + 3 ? .8 : 3.2) * dt); this.kv.x *= kf; this.kv.z *= kf;
    // plow through structures: slows the monster, wrecks the structure
    const top = this.pos.y + this.alt + d.ht, bottom = this.pos.y + this.alt; let slow = 1, hitS = null;
    if (!d.ghost && !this.dead && !(this.st === 'mv' && d.mv.over)) W.overlap(this.pos.x + vx * dt, this.pos.z + vz * dt, d.r * .8, top, s => { if (bottom > s.y0 + s.top - 4) return; hitS = s; });
    if (hitS) { const kvl = hyp(this.kv.x, this.kv.z); this.plowT -= dt; if (this.plowT <= 0) { this.plowT = .14; _v2.set(this.pos.x + vx * .12, bottom + Math.min(d.ht * .45, 45), this.pos.z + vz * .12); const moving = hyp(vx, vz) > 4; if (moving || kvl > 20) { W.hit(_v2, d.r * .95, (10 + 16 * d.mass) * (kvl > 40 ? 2.2 : 1), this); FX.shake(.04 * d.mass, _v2); } if (kvl > 55 && !this.S.slamCd) { this.S.slamCd = .8; this.takeHit({ dmg: 8 + kvl * .2, pd: 25, el: 'phys', point: _v2, silent: false, noPoise: false }); } } slow = d.mass > 1.3 ? .62 : d.mass < .7 ? .34 : .48; if (this.kv.lengthSq() > 400) { this.kv.x *= Math.exp(-5 * dt); this.kv.z *= Math.exp(-5 * dt); } }
    if (this.S.slamCd) this.S.slamCd = Math.max(0, this.S.slamCd - dt);
    const wl = W.water, gh0 = groundH(this.pos.x, this.pos.z); this.inWater = wl != null && gh0 < wl - 3 && this.alt < 8; if (this.inWater && !d.aquatic && !d.hover) slow *= .78;
    if (d.aquatic && this.inWater) slow *= 1.2;
    this.pos.x += vx * dt * slow; this.pos.z += vz * dt * slow;
    const r = hyp(this.pos.x, this.pos.z); if (r > ARENA_R) { this.pos.x *= ARENA_R / r; this.pos.z *= ARENA_R / r; const nx = this.pos.x / ARENA_R, nz = this.pos.z / ARENA_R, vn = this.kv.x * nx + this.kv.z * nz; if (vn > 0) { this.kv.x -= nx * vn * 1.4; this.kv.z -= nz * vn * 1.4; } }
    // separate from other monsters
    for (const m of G.mons) { if (m === this || m.dead || this.dead || d.ghost || m.def.ghost) continue; if (Math.abs((this.pos.y + this.alt) - (m.pos.y + m.alt)) > Math.max(d.ht, m.def.ht) * .8) continue; const dx = this.pos.x - m.pos.x, dz = this.pos.z - m.pos.z, dd = hyp(dx, dz), min = (d.r + m.def.r) * .78; if (dd < min && dd > .01) { const push = (min - dd) * m.def.mass / (d.mass + m.def.mass); this.pos.x += dx / dd * push; this.pos.z += dz / dd * push; } }
    // vertical
    const gh = groundH(this.pos.x, this.pos.z), floor = d.hover || 0; this.pos.y = damp(this.pos.y, wl != null && gh < wl - (d.wade || d.ht * .32) ? wl - (d.wade || d.ht * .32) : gh, 10, dt);
    if (this.flying) { this.alt = damp(this.alt, d.mv.alt, 2.2, dt); this.vy = 0; }
    else if (this.st === 'mv' && this.S.air) { }
    else if (this.alt > floor || this.vy > 0) { this.vy -= (d.grav || 130) * dt; this.alt += this.vy * dt; if (this.alt <= floor) { if (this.vy < -50 && !this.dead) { this.A.land = 1; FX.dust(this.pos, d.r, 8); FX.shake(.2 * d.mass, this.pos); Aud.play('hitHeavy', .6, this.pos); } this.alt = floor; this.vy = 0; } }
    else this.alt = damp(this.alt, floor, 4, dt);
    // hazards
    if (!this.dead) { if (W.lava.length && this.alt < 10 && W.inLava(this.pos.x, this.pos.z)) { this.S.lavaT = (this.S.lavaT || 0) - dt; if (this.S.lavaT <= 0) { this.S.lavaT = .5; if (d.lavaHeal) { this.hp = Math.min(this.hpMax, this.hp + 6); FX.fire(this.pos, d.r * .5, 3); } else this.takeHit({ dmg: 15, pd: 4, el: 'fire', point: _v2.copy(this.pos), silent: true }), FX.fire(this.pos, d.r * .5, 4); } }
      this.stepT -= dt; if (this.stepT <= 0) { this.stepT = .2; if (this.alt < 8) W.crush(this.pos.x, this.pos.z, d.r * .7, this.pos.y); if (this.inWater && hyp(vx, vz) > 8) { _v2.set(this.pos.x + rnd(-1, 1) * d.r * .6, wl + 1, this.pos.z + rnd(-1, 1) * d.r * .6); FX.puff(_v2, 0xd8eef5, 3, d.r * .25, 16, .9, false); } } }
  }
  finish(dt) {
    const A = this.A, d = this.def; A.hit = Math.max(0, A.hit - dt * 3.2); A.land = Math.max(0, A.land - dt * 2.5); A.dod = Math.max(0, A.dod - dt * 3); if (this.st !== 'mv') A.mvk = damp(A.mvk, this.flying ? 1 : 0, 6, dt);
    A.stag = damp(A.stag, this.st === 'stag' || this.st === 'down' ? 1 : 0, 9, dt); A.def = damp(A.def, this.defOn, 12, dt); A.weak = damp(A.weak, this.weakT > 0 ? 1 : 0, 5, dt);
    A.lean = damp(A.lean, clamp(A.side, -1, 1), 5, dt); A.br = Math.sin(A.t * (d.breath || 1.4));
    this.root.position.set(this.pos.x, this.pos.y + this.alt, this.pos.z); this.root.rotation.set(0, this.yaw, 0);
    d.anim(this, dt, A);
    this.root.updateMatrixWorld(true); if (this.legs) { this.legs.update(dt); this.root.updateMatrixWorld(true); }
    if (d.post) d.post(this, dt, A);
    this.syncHS();
    // smoking / glowing wounds
    if (this.wounds.length && Math.random() < .5 * this.wounds.length) { const w = pick(this.wounds); if (w.b) _v2.copy(w.o).applyMatrix4(w.b.matrixWorld); else _v2.set(this.pos.x + rnd(-.4, .4) * d.r, this.pos.y + this.alt + (w.y || d.ht * .5), this.pos.z + rnd(-.4, .4) * d.r); FX.smokeAt(_v2, d.r * .18, 1, .1); if (Math.random() < .35) FX.sparks(_v2, d.glow || 0xff8a3a, 2, 25, 1.4, 30); }
  }
  dispose() { if (this.def.dispose) this.def.dispose(this); disposeTree(this.root); }
}
const _fw = new V3(), _ce = new V3(), _z0 = new V3(), _up = new V3(0, 1, 0), _st = new V3();

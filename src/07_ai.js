/* =====================================================================
   AI — monster brains (one controller, tuned per monster by def.ai)
   and the remote-operated military hardware used by Survival
   ===================================================================== */
function atkReach(m, a, key) { // how far (edge distance) this attack is worth starting from
  if (a.ai) return a.ai;
  switch (a.k) {
    case 'melee': return a.rng * .82 + (a.lunge || 0) * (a.a || .1) * .5;
    case 'aoe': return a.at === 'aim' ? (a.rng || 400) * .95 : a.rad * .78;
    case 'proj': return a.rng || Math.min((a.sp || 300) * (a.life || 4) * .7, 520);
    case 'beam': return (a.rng || 600) * .85;
    case 'leap': return a.rng * .95;
    default: return a.rad ? a.rad * .8 : 240;
  }
}
class AI {
  constructor(m, diff) {
    this.m = m; this.d = DIFF[diff]; this.p = m.def.ai || { near: 50, far: 200, aggr: .7, block: .3, dodge: .3, ranged: .4, mv: .3 };
    this.think = rnd(.6, 1.2); this.mode = 'close'; this.modeT = 0; this.strafe = Math.random() < .5 ? 1 : -1; this.strT = rnd(2, 4); this.defT = 0; this.err = new V3(); this.errT = 0; this.seen = null; this.coverCd = 6; this.cover = null; this.avoidT = 0; this.mvT = rnd(2, 5); this.lavaT = 0; this.turnA = 0;
    this.skill = clamp(1.15 - this.d.react * 1.5, .25, 1);
  }
  target() { const m = this.m; let best = null, bd = 1e9; for (const o of G.mons) { if (o === m || o.dead || o.team === m.team) continue; const d = hyp(o.pos.x - m.pos.x, o.pos.z - m.pos.z); if (d < bd) { bd = d; best = o; } } return best; }
  update(dt) {
    const m = this.m, I = m.inp, p = this.p, D = this.d, def = m.def; if (m.dead) return;
    const t = this.target(); if (!t) { I.mx = I.mz = 0; I.defend = 0; return; }
    const dx = t.pos.x - m.pos.x, dz = t.pos.z - m.pos.z, dist = hyp(dx, dz) || 1, nx = dx / dist, nz = dz / dist, e = dist - t.def.r;
    // ---- aim: target centre, a little lead, a difficulty-sized error
    this.errT -= dt; if (this.errT <= 0) { this.errT = rnd(.4, .9); const k = D.aim * (.4 + dist / 300); this.err.set(rnd(-k, k), rnd(-k, k) * .4, rnd(-k, k)); }
    const lead = dist / 380 * this.skill * .8; m.aim.copy(t.core).add(this.err); m.aim.x += (t.vel.x + t.kv.x * .3) * lead; m.aim.z += (t.vel.z + t.kv.z * .3) * lead;
    I.yaw = Math.atan2(dx, dz);
    // ---- pick a stance
    this.modeT -= dt; this.coverCd -= dt;
    const hpF = m.hp / m.hpMax, canRange = !!def.atk.ranged && p.ranged > .15;
    if (this.modeT <= 0) {
      if (hpF < .34 && this.coverCd <= 0 && t.hp / t.hpMax > hpF && Math.random() < .7) { this.cover = this.findCover(t); this.mode = 'evade'; this.modeT = rnd(3, 4.5); this.coverCd = 16; }
      else if (m.stam < 22) { this.mode = 'range'; this.modeT = rnd(1, 1.8); }
      else if (Math.random() < p.aggr * D.aggr * (canRange ? 1 : 1.5)) { this.mode = 'close'; this.modeT = rnd(2.5, 5); }
      else { this.mode = canRange ? 'range' : 'circle'; this.modeT = rnd(2, 4); }
    }
    this.strT -= dt; if (this.strT <= 0) { this.strT = rnd(1.6, 4); this.strafe = -this.strafe; }
    // ---- movement
    let mx = 0, mz = 0; const meleeR = def.atk.light.k === 'melee' ? def.atk.light.rng * .7 : p.near;
    if (this.mode === 'evade') { const c = this.cover; if (c) { mx = c.x - m.pos.x; mz = c.z - m.pos.z; const l = hyp(mx, mz); if (l < 18) { mx = mz = 0; } else { mx /= l; mz /= l; } } else { mx = -nx + -nz * this.strafe * .6; mz = -nz + nx * this.strafe * .6; } }
    else {
      const want = this.mode === 'close' ? meleeR : this.mode === 'range' ? p.far * .72 : p.near * 1.6, band = this.mode === 'close' ? 6 : 26;
      let f = e > want + band ? 1 : e < want - band - (this.mode === 'close' ? 14 : 10) ? -1 : 0; const s = this.strafe * (this.mode === 'close' ? (f === 0 ? .35 : .15) : .7);
      mx = nx * f - nz * s; mz = nz * f + nx * s;
    }
    // keep out of lava and away from the arena edge
    this.lavaT -= dt; if (this.lavaT <= 0) { this.lavaT = .25; const W = G.world; this.turnA = 0; if (W.lava.length && !def.lavaHeal && !def.hover && (mx || mz) && W.inLava(m.pos.x + mx * 45, m.pos.z + mz * 45)) this.turnA = this.strafe * 1.5; }
    if (this.turnA) { const c = Math.cos(this.turnA), s = Math.sin(this.turnA), ox = mx; mx = ox * c - mz * s; mz = ox * s + mz * c; }
    const rr = hyp(m.pos.x, m.pos.z); if (rr > ARENA_R - 50) { mx -= m.pos.x / rr * .9; mz -= m.pos.z / rr * .9; }
    const ml = hyp(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; } I.mx = mx; I.mz = mz;
    // ---- read the opponent: dodge or block telegraphed attacks
    this.defT -= dt;
    if (t.st === 'atk' && t.ph === 0 && t.atk !== this.seen) {
      const a = t.atk, left = a.w - t.at, reach = atkReach(t, a) + 30;
      if (left < D.react + .28 && dist - def.r < reach + (a.k === 'melee' ? 0 : 20)) { this.seen = a; this.react(a, left, nx, nz); }
    } else if (t.st !== 'atk') this.seen = null;
    for (const pr of Proj.list) { if (pr.team === m.team || pr.aiSeen === m) continue; const px = m.pos.x - pr.p.x, pz = m.pos.z - pr.p.z, pd = hyp(px, pz); if (pd > 170 || px * pr.v.x + pz * pr.v.z < 0) continue; pr.aiSeen = m; if (Math.random() < this.skill * .75) { if (Math.random() < p.dodge / (p.dodge + p.block + .01) && m.stam > 30) { I.mx = -nz * this.strafe; I.mz = nx * this.strafe; I.dodge = 1; } else this.defT = Math.max(this.defT, pd / (pr.v.length() + 1) + .25); } }
    I.defend = this.defT > 0 && m.stam > 12 ? 1 : 0; if (this.mode === 'evade' && def.def.heal && m.stam > 20 && e > 70) I.defend = 1;
    // ---- unique movement
    this.mvT -= dt;
    if (def.mv.k === 'fly') { if (!m.flying && this.mvT <= 0 && m.stam > 80 && m.st === 'idle') { this.mvT = rnd(7, 12); if (Math.random() < p.mv + .2) I.move = 1; } else if (m.flying && (m.stam < 26 || (this.mode === 'close' && e < meleeR + 30 && Math.random() < dt * .8)) && (m.cd.move || 0) <= 0) I.move = 1; }
    else if (this.mvT <= 0 && m.st === 'idle') { this.mvT = rnd(1.5, 3.5); const far = e > Math.max(150, p.near * 2.4); if (m.stam > 45 && Math.random() < p.mv * (far ? 1.6 : this.mode === 'evade' ? 1.2 : .25)) { if (this.mode === 'evade') { m.aim.set(m.pos.x - nx * 300, 0, m.pos.z - nz * 300); I.mx = -nx; I.mz = -nz; } else if (def.mv.k === 'blink' || def.mv.k === 'dash') { I.mx = nx; I.mz = nz; } I.move = 1; } }
    // ---- attack
    this.think -= dt;
    if (this.think <= 0 && I.defend === 0 && this.mode !== 'evade' && (m.st === 'idle' || (m.st === 'atk' && m.ph === 2)) && m.pinT <= 0) {
      this.think = D.react * rnd(.7, 1.6) / Math.max(.5, D.aggr) + (m.stam < 25 ? .5 : 0);
      if (t.invuln > .15) return;
      const facing = Math.abs(angDiff(m.yaw, I.yaw)), open = t.st === 'stag' || t.pinT > 0 || t.weakT > 0; let tot = 0; const C = [];
      for (const k of ATK_KEYS) {
        const a = def.atk[k]; if (!a || !m.canStart(k)) continue; const reach = atkReach(m, a, k); if (e > reach) continue;
        const mel = a.k === 'melee' || (a.k === 'aoe' && a.at !== 'aim'); if (mel && !def.omni && facing > (a.arc || 1) * .8 && !a.all && a.k === 'melee') continue;
        if (a.k === 'leap' && dist < (a.rad || 60) * .25) continue; if (m.flying && !a.air && mel && t.pos.y + t.alt + t.def.ht < m.pos.y + m.alt - 10) continue;
        if (k === 'special' && this.saveUlt && m.en < 100) continue; let w = k === 'ult' ? 12 : k === 'special' ? 3 : k === 'heavy' ? (open ? 5 : 1.6) : k === 'close' ? 2 : k === 'ranged' ? p.ranged * (e > 90 ? 5 : 1.2) : 3;
        if (!mel && a.k !== 'leap' && e < 40 && k !== 'ult') w *= .35; if (mel && this.mode === 'range') w *= .6; if ((a.st || 0) > m.stam) w *= .3;
        if (k === 'special' && def.atk.special.weakAfter && hpF < .3) w *= .3;
        C.push(k, w); tot += w;
      }
      if (tot > 0) { let r = Math.random() * tot; for (let i = 0; i < C.length; i += 2) { r -= C[i + 1]; if (r <= 0) { I[C[i]] = 1; if (C[i] === 'special') this.saveUlt = Math.random() < .6; else if (C[i] === 'ult') this.saveUlt = false; break; } } }
    }
  }
  react(a, left, nx, nz) {
    const m = this.m, I = m.inp, p = this.p; if (m.st !== 'idle' && !(m.st === 'atk' && m.ph === 2)) return; if (Math.random() > this.skill) return;
    const r = Math.random(), big = a.k !== 'melee' || a.heavy;
    if (r < p.dodge * (big ? 1.2 : .8) && m.stam > 28) { const s = this.strafe; if (a.k === 'melee' && Math.random() < .5) { I.mx = -nx; I.mz = -nz; } else { I.mx = -nz * s; I.mz = nx * s; } later(Math.max(0, left - .12), () => { if (!m.dead) m.inp.dodge = 1; }); }
    else if (r < p.dodge + p.block * 1.2) this.defT = left + (a.a || .1) + .25;
  }
  findCover(t) { const m = this.m, W = G.world; let best = null, bd = 320; for (const s of W.structs) { if (s.state >= 2 || s.H < m.def.ht * .4) continue; const d = hyp(s.x - m.pos.x, s.z - m.pos.z); if (d < bd) { bd = d; best = s; } } if (!best) return null; const ax = best.x - t.pos.x, az = best.z - t.pos.z, l = hyp(ax, az) || 1, off = Math.max(best.w || 30, best.d || 30) * .6 + m.def.r + 14; return new V3(best.x + ax / l * off, 0, best.z + az / l * off); }
}

/* ---------------- military hardware (Survival) ---------------- */
const UNITS = {
  tank: { n: 'Tank', hp: 80, r: 9, pts: 100, cd: 3.2 }, art: { n: 'Artillery', hp: 70, r: 9, pts: 150, cd: 6 }, heli: { n: 'Helicopter', hp: 90, r: 11, pts: 200, cd: 3.4 },
  jet: { n: 'Jet', hp: 60, r: 13, pts: 300, cd: 0 }, ship: { n: 'Warship', hp: 520, r: 40, pts: 500, cd: 5 }, sub: { n: 'Submarine', hp: 300, r: 30, pts: 400, cd: 2.4 }
};
const Units = {
  geo: {}, mat: null, grp: null,
  init() { this.grp = new T.Group(); G.scene.add(this.grp); this.geo = {}; this.mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .35, flatShading: true }); },
  g(type) {
    if (this.geo[type]) return this.geo[type];
    const B = (w, h, d, x, y, z, c, ry, rx) => { const g = new T.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z); return [g, c]; }, C = (r0, r1, l, x, y, z, c, rx, rz) => { const g = new T.CylinderGeometry(r0, r1, l, 8); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); return [g, c]; };
    const ol = 0x4b5638, ol2 = 0x39422c, gy = 0x6f7a80, gy2 = 0x4a5258, dk = 0x1c1f22; let L;
    switch (type) {
      case 'tank': L = [B(8, 2.6, 13, 0, 2.6, 0, ol), B(2, 2.4, 14, -4.4, 1.2, 0, dk), B(2, 2.4, 14, 4.4, 1.2, 0, dk), B(5.4, 2.2, 6, 0, 5, -.6, ol2), C(.5, .5, 9, 0, 5.2, 6.5, dk, PI / 2), B(1.2, .8, 1.2, 1.4, 6.4, -1.5, dk)]; break;
      case 'art': L = [B(7, 2.4, 11, 0, 2.6, 0, ol2), B(1.8, 2.2, 12, -3.8, 1.1, 0, dk), B(1.8, 2.2, 12, 3.8, 1.1, 0, dk), B(5, 3, 5, 0, 5, -2, ol), C(.75, .6, 13, 0, 8.6, 4.6, dk, PI / 2 - .6), B(8, .6, 2, 0, 1, -6.4, dk)]; break;
      case 'heli': L = [B(4.4, 4.4, 10, 0, 0, 1, ol), B(3.4, 3, 3.4, 0, -.4, 6.6, 0x2a3540), B(1.3, 1.5, 10, 0, .8, -8.6, ol2), B(.5, 4, 2.2, 0, 2.6, -12.6, ol2), B(9, .5, 2, 0, -.6, 1, ol2), C(.7, .7, 3.4, -4.6, -1.2, 1.6, dk, PI / 2), C(.7, .7, 3.4, 4.6, -1.2, 1.6, dk, PI / 2), B(.5, .4, 8, -2, -3.2, 1, dk), B(.5, .4, 8, 2, -3.2, 1, dk), C(.5, .5, 1.6, 0, 2.8, 1, dk)]; break;
      case 'rotor': L = [B(23, .2, 1.1, 0, 0, 0, dk), B(1.1, .2, 23, 0, 0, 0, dk)]; break;
      case 'jet': L = [B(2.6, 2.4, 20, 0, 0, 0, gy), B(1.6, 1.4, 6, 0, 0, 12, gy2), B(1.7, 1.2, 4, 0, 1.4, 4, 0x26323c), B(22, .5, 7, 0, -.2, -3, gy2, 0), B(9, .5, 4, 0, 0, -9.4, gy2), B(.5, 4.4, 4, -1.8, 2.2, -8.6, gy, 0, 0), B(.5, 4.4, 4, 1.8, 2.2, -8.6, gy), C(.4, .4, 5, -8, -.9, -2, dk, PI / 2), C(.4, .4, 5, 8, -.9, -2, dk, PI / 2)]; break;
      case 'ship': L = [B(17, 7, 78, 0, 1, 0, gy2), B(11, 7, 14, 0, 1, 45, gy2, .0), B(7, 6, 10, 0, 1.4, 55, gy2), B(15, 1, 80, 0, 4.8, 0, 0x545b5e), B(10, 9, 22, 0, 9.5, -6, gy), B(7, 6, 10, 0, 16.5, -5, gy), C(.5, .3, 16, 0, 26, -5, dk), B(8, 1.5, 3, 0, 22, -3.6, 0x8a9296), C(2.4, 2.8, 8, 0, 13, -22, dk), B(5.4, 3.2, 6.4, 0, 6.8, 24, gy), C(.55, .55, 11, -1.1, 7.6, 31.5, dk, PI / 2 - .2), C(.55, .55, 11, 1.1, 7.6, 31.5, dk, PI / 2 - .2), B(5, 2.8, 5.6, 0, 6.6, -30, gy), C(.5, .5, 9, 0, 7.4, -36, dk, PI / 2 + .2)]; break;
      case 'sub': L = [C(5.4, 5.4, 56, 0, 0, 0, dk, PI / 2), C(5.4, 1.6, 12, 0, 0, 34, dk, -PI / 2), C(5.4, 2.4, 10, 0, 0, -33, dk, PI / 2), B(3.6, 8.5, 12, 0, 8, 6, 0x24282c), B(12, .6, 3.4, 0, 9.4, 6, 0x24282c), C(.3, .3, 7, 0, 15, 8, gy), B(.6, 7, 4, 0, 4, -34, 0x24282c), B(9, .6, 4, 0, 0, -34, 0x24282c), B(3, .5, 26, 0, 5.3, -14, 0x7a2a22)]; break;
    }
    return this.geo[type] = mergeGeos(L);
  },
  spawn(type, x, z, lvl) { const u = new Unit(type, x, z, lvl); G.units.push(u); return u; },
  update(dt) { for (let i = G.units.length - 1; i >= 0; i--) { const u = G.units[i]; if (u.dead) { u.dt -= dt; u.mesh.position.y -= dt * 9; u.mesh.rotation.z += dt * .15; if (Math.random() < .3) FX.smokeAt(u.pos, 12, 1); if (u.dt <= 0) { this.grp.remove(u.mesh); G.units.splice(i, 1); } continue; } u.update(dt); } },
  clear() { G.units.length = 0; if (this.grp) { disposeTree(this.grp); G.scene.remove(this.grp); this.grp = null; } if (this.mat) this.mat.dispose(); this.geo = {}; },
  waterSpot(rMin, rMax) { const W = G.world; if (W.water == null) return null; for (let i = 0; i < 80; i++) { const a = rnd(TAU), r = rnd(rMin, rMax), x = Math.cos(a) * r, z = Math.sin(a) * r; if (W.h(x, z) < W.water - 7 && W.h(x + 25, z) < W.water - 5 && W.h(x - 25, z) < W.water - 5 && W.h(x, z + 25) < W.water - 5 && W.h(x, z - 25) < W.water - 5) return [x, z]; } return null; },
  landSpot(rMin, rMax) { const W = G.world, p = new V3(); for (let i = 0; i < 60; i++) { const a = rnd(TAU), r = rnd(rMin, rMax), x = Math.cos(a) * r, z = Math.sin(a) * r, h = W.h(x, z); if ((W.water != null && h < W.water + 1.5) || h > 60) continue; if (W.pointIn(p.set(x, h + 3, z)) || (W.lava.length && W.inLava(x, z))) continue; return [x, z]; } return [rnd(-200, 200), rnd(-200, 200)]; }
};
class Unit {
  constructor(type, x, z, lvl = 1) {
    const d = this.d = UNITS[type]; this.type = type; this.team = 2; this.lvl = lvl; this.hp = d.hp * (1 + (lvl - 1) * .08); this.r = d.r; this.dead = false; this.dt = 0; this.pos = new V3(x, 0, z); this.yaw = rnd(TAU); this.t = rnd(5); this.cd = rnd(1.2, 2.5 + d.cd); this.dm = 2.3 * (1 + (lvl - 1) * .07); this.st = 0; this.stT = 0; this.flash = 0;
    this.mesh = new T.Mesh(Units.g(type), Units.mat); this.mesh.castShadow = true; Units.grp.add(this.mesh);
    if (type === 'heli') { this.rot = new T.Mesh(Units.g('rotor'), Units.mat); this.rot.position.set(0, 3.8, 1); this.mesh.add(this.rot); this.orb = rnd(TAU); this.od = Math.random() < .5 ? 1 : -1; this.alt = rnd(92, 128); this.pos.y = G.world.h(x, z) + this.alt; }
    else if (type === 'jet') { this.alt = rnd(118, 150); this.newRun(true); }
    else if (type === 'ship') { this.pos.y = G.world.water; }
    else if (type === 'sub') { this.pos.y = G.world.water - 45; this.stT = rnd(1, 4); }
    else this.pos.y = G.world.h(x, z);
    this.sync();
  }
  sync() { this.mesh.position.copy(this.pos); this.mesh.rotation.set(this.pitch || 0, this.yaw, this.roll || 0, 'YXZ'); }
  hurt(dmg, src) { if (this.dead || !(dmg > 0)) return; this.hp -= dmg; if (Math.random() < .5) FX.sparks(this.pos, 0xffc070, 4, 40); if (this.hp <= 0) this.die(src); }
  die(src) { this.dead = true; this.dt = this.type === 'ship' || this.type === 'sub' ? 2.5 : .05; const p = this.pos.clone(); p.y += 3; FX.blast(p, this.r * 1.6, 0xff8a2a); FX.debris(p, this.r * .22, 6, 0x4a5258, 60, 1.5); Aud.play('explode', .9, p); if (this.type !== 'ship' && this.type !== 'sub') this.mesh.visible = false; if (G.match && G.match.onUnitKill) G.match.onUnitKill(this, src); }
  shell(to, o) { // telegraphed plunging shell
    const W = G.world; to.y = W.h(to.x, to.z); if (W.water != null && to.y < W.water) to.y = W.water; FX.tele(to, o.rad, 2.1, 0xff5a2e); Aud.play('shot', .7, this.pos); const from = this.pos.clone(); from.y += 8; FX.puff(from, 0xffd9a0, 6, 5, 30, .4); FX.smokeAt(from, 6, 2);
    const src = this; later(1.55, () => { if (!G.world) return; const a = rnd(TAU); Proj.spawn({ p: new V3(to.x + Math.cos(a) * 60, to.y + 300, to.z + Math.sin(a) * 60), v: new V3(-Math.cos(a) * 110, -550, -Math.sin(a) * 110), r: 3, vs: 1.4, life: 1.2, dmg: o.dmg * this.dm, pd: o.dmg * .4, kb: 22, el: 'explosive', ex: o.rad, vis: 'shell', col: 0xffb060, src, team: 2, trail: 2, noStruct: true, exEnd: true }); });
  }
  rocket(tgt, o) { const from = this.pos.clone(); from.y += o.y || 0; const d = new V3().subVectors(tgt, from); d.x += rnd(-1, 1) * o.spr; d.y += rnd(-1, 1) * o.spr * .5; d.z += rnd(-1, 1) * o.spr; d.normalize(); Proj.spawn({ p: from, v: d.multiplyScalar(o.sp), g: o.g || 0, r: 2.2, vs: 1.2, life: o.life || 3.5, dmg: o.dmg * this.dm, pd: o.dmg * .3, kb: 6, el: 'explosive', ex: o.ex, vis: 'shell', col: 0xffc070, src: this, team: 2, trail: 2 }); Aud.play('shot', .45, from); }
  newRun(first) { const P = G.player, a = rnd(TAU), c = P ? P.pos : _v1.set(0, 0, 0); this.pos.set(c.x + Math.cos(a) * (first ? rnd(900, 1500) : 1000), 0, c.z + Math.sin(a) * (first ? rnd(900, 1500) : 1000)); this.yaw = Math.atan2(c.x - this.pos.x, c.z - this.pos.z) + rnd(-.06, .06); this.pos.y = this.alt + 20; this.fired = 0; this.snd = false; }
  update(dt) {
    const P = G.player, W = G.world, d = this.d; this.t += dt; if (!P) return; const tp = P.core, dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z, dist = hyp(dx, dz) || 1, alive = !P.dead; this.cd -= dt;
    switch (this.type) {
      case 'tank': case 'art': {
        const want = this.type === 'tank' ? 230 : 400, sp = this.type === 'tank' ? 17 : 9; let f = dist > want + 50 ? 1 : dist < want - 70 ? -1 : 0;
        if (f) { let a = Math.atan2(dx * f, dz * f) + (this.steer || 0); const nx = this.pos.x + Math.sin(a) * 14, nz = this.pos.z + Math.cos(a) * 14, h = W.h(nx, nz); if ((W.water != null && h < W.water + 1) || W.pointIn(_v2.set(nx, h + 3, nz)) || hyp(nx, nz) > ARENA_R + 10 || (W.lava.length && W.inLava(nx, nz))) { this.steer = (this.steer || 0) + (this.sd || (this.sd = Math.random() < .5 ? .7 : -.7)); if (Math.abs(this.steer) > 3.2) this.steer = 0; } else { this.pos.x += Math.sin(a) * sp * dt; this.pos.z += Math.cos(a) * sp * dt; this.yaw += clamp(angDiff(this.yaw, a), -dt * 2, dt * 2); if (Math.random() < dt * .5) this.steer = 0; } }
        else this.yaw += clamp(angDiff(this.yaw, Math.atan2(dx, dz)), -dt * 1.5, dt * 1.5);
        this.pos.y = damp(this.pos.y, W.h(this.pos.x, this.pos.z), 8, dt);
        if (this.cd <= 0 && alive && dist < 620) { this.cd = d.cd * rnd(.85, 1.25); if (this.type === 'tank') { if (Math.abs(angDiff(this.yaw, Math.atan2(dx, dz))) < .5) this.rocket(tp, { sp: 250, dmg: 7, ex: 11, spr: 10, y: 5 }); else this.cd = .4; } else this.shell(new V3(P.pos.x + P.vel.x * 1.6 + rnd(-22, 22), 0, P.pos.z + P.vel.z * 1.6 + rnd(-22, 22)), { rad: 44, dmg: 15 }); }
        for (const m of G.mons) if (!m.dead && m.alt < 12 && hyp(m.pos.x - this.pos.x, m.pos.z - this.pos.z) < m.def.r * .62 + this.r * .5) { this.hurt(999, m); break; }
        break; }
      case 'heli': {
        this.orb += this.od * dt * .32; const R = 205 + Math.sin(this.t * .4) * 40, tx = P.pos.x + Math.cos(this.orb) * R, tz = P.pos.z + Math.sin(this.orb) * R, ox = tx - this.pos.x, oz = tz - this.pos.z, ol = hyp(ox, oz) || 1, sp = Math.min(52, ol * 1.2);
        this.pos.x += ox / ol * sp * dt; this.pos.z += oz / ol * sp * dt; this.pos.y = damp(this.pos.y, Math.max(W.h(this.pos.x, this.pos.z), W.water || 0) + this.alt + Math.sin(this.t * .8) * 7, 1.5, dt);
        this.yaw += clamp(angDiff(this.yaw, Math.atan2(dx, dz)), -dt * 2.4, dt * 2.4); this.pitch = .16; this.roll = Math.sin(this.t * .9) * .08; this.rot.rotation.y += dt * 26;
        if (Math.random() < dt * .7) Aud.play('heli', .22, this.pos);
        if (this.cd <= 0 && alive && dist < 420) { this.cd = d.cd * rnd(.8, 1.3); this.rocket(tp, { sp: 270, dmg: 5, ex: 9, spr: 12, y: -3 }); later(.22, () => { if (!this.dead && G.player === P) this.rocket(P.core, { sp: 270, dmg: 5, ex: 9, spr: 12, y: -3 }); }); }
        break; }
      case 'jet': {
        const sp = 290; this.pos.x += Math.sin(this.yaw) * sp * dt; this.pos.z += Math.cos(this.yaw) * sp * dt; this.pos.y = damp(this.pos.y, Math.max(W.h(this.pos.x, this.pos.z) + 60, P.pos.y + this.alt), 1.2, dt); this.roll = Math.sin(this.t * 1.3) * .22;
        const ahead = dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw);
        if (ahead > 0 && dist < 760 && !this.snd) { this.snd = true; Aud.play('jet', .8, this.pos); }
        if (alive && ahead > 0 && dist < 470 && this.fired < 2 && this.cd <= 0) { this.fired++; this.cd = .2; this.rocket(tp, { sp: 430, dmg: 8, ex: 13, spr: 14, y: -3 }); }
        if (ahead < -950 || hyp(this.pos.x, this.pos.z) > 2300) this.newRun(false);
        break; }
      case 'ship': {
        this.yaw += dt * .03; this.pos.y = W.water + Math.sin(this.t * .8) * .5 - 1.5; this.roll = Math.sin(this.t * .7) * .03;
        if (this.cd <= 0 && alive && dist < 900) { this.cd = d.cd * rnd(.85, 1.2); this.shell(new V3(P.pos.x + P.vel.x * 1.7 + rnd(-26, 26), 0, P.pos.z + P.vel.z * 1.7 + rnd(-26, 26)), { rad: 52, dmg: 18 }); if (dist < 420) this.rocket(tp, { sp: 280, dmg: 6, ex: 10, spr: 14, y: 12 }); }
        break; }
      case 'sub': {
        this.stT -= dt; const wl = W.water;
        if (this.st === 0) { this.pos.y = damp(this.pos.y, wl - 45, 2, dt); if (this.stT <= 0 && alive) { this.st = 1; this.stT = 8.5; _v2.set(this.pos.x, wl, this.pos.z); FX.puff(_v2, 0xd8eef5, 16, 26, 26, 1.4, false); Aud.play('splash', .9, _v2); this.cd = 1.6; } }
        else { this.pos.y = damp(this.pos.y, wl - 1.2 + Math.sin(this.t) * .4, 1.6, dt); if (this.cd <= 0 && alive && this.pos.y > wl - 5) { this.cd = d.cd; const from = this.pos.clone(); from.y += 8; const tx = P.pos.x + P.vel.x + rnd(-20, 20), tz = P.pos.z + P.vel.z + rnd(-20, 20), T2 = clamp(dist / 170, 1.6, 4.2), g = 90; Proj.spawn({ p: from, v: new V3((tx - from.x) / T2, (tp.y - from.y) / T2 + .5 * g * T2, (tz - from.z) / T2), g, r: 2.8, vs: 1.3, life: T2 + 1, dmg: 9 * this.dm, pd: 4, kb: 10, el: 'explosive', ex: 16, vis: 'shell', col: 0xffc070, src: this, team: 2, trail: 2 }); Aud.play('shot', .6, from); FX.smokeAt(from, 8, 3); } if (this.stT <= 0) { this.st = 0; this.stT = rnd(5, 8); } }
        break; }
    }
    if (this.dead) { return; } this.sync();
  }
}

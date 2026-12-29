/* ============ 8. QUINTARCH — five-armed radial watcher ============ */
MON.quintarch = {
  name: 'QUINTARCH', title: 'The Wheel That Watches', desc: 'Five-armed radial creature with a single central eye. Cartwheels across the field and pins its prey.', weakTxt: 'Vulnerable eye when it opens to attack', stat: [7, 7, 6, 6],
  hp: 1060, speed: 38, turn: 3, mass: 1.1, r: 34, ht: 96, armor: 1, poise: 100, col: 0xb8401a, glow: 0xffd84a, stride: 40, breath: 1.2, omni: false, muz: [0, 46, 14], spark: 0xffd84a,
  ai: { near: 48, far: 240, aggr: .8, block: .3, dodge: .35, ranged: .4, mv: .35 },
  build(m) {
    const top = P3(0xa8361a), mot = P3(0x4a1a4a), back = P3(0xd9b98a), S0 = m.S; S0.dir = [];
    sculptMon(m, 1.6, S => {
      S.band = 1.5; S.disp = (x, y, z) => 1.3 * sat(1 - worley(x * .13, y * .13, z * .13)[0] * 1.6) - .3;
      S.bone('hub', null, [0, 46, 0]); S.ell('hub', [0, 46, 0], [18, 18, 10.5], 6); S.ell('hub', [0, 46, 9], [8.6, 8.6, 4.5], 2, null, true);
      for (let i = 0; i < 5; i++) { const a = PI / 2 + i * TAU / 5, cx = Math.cos(a), sy = Math.sin(a); S0.dir.push([cx, sy]); const pt = r => [cx * r, 46 + sy * r, 0]; S.limb('a' + i + '_', 'hub', [pt(13), pt(28), pt(43), pt(56)], [9.5, 7.4, 5.2, 2.2], 6); for (let j = 0; j < 5; j++) { const r = 20 + j * 7.4, w = 8.6 - j * 1.3; for (const s of [-1, 1]) S.cap('a' + i + '_' + Math.min(2, (j / 1.9) | 0), [cx * r - sy * s * w * .8, 46 + sy * r + cx * s * w * .8, 1], [cx * (r + 2) - sy * s * (w + 3.5), 46 + sy * (r + 2) + cx * s * (w + 3.5), 2.5], 1.5, .3, 1.5); } }
      S.group('eye', 'hub'); S.ell('hub', [0, 46, 6.6], [7.6, 7.6, 4.2], 0); S.group();
      S.paint = (x, y, z, nx, ny, nz, o, g) => {
        if (g === 'eye') { const r = hyp(x, y - 46); setc(o, P3(0xffd84a), P3(0xff7a1a), r / 7.5); o.glow = 1.5; if (Math.abs(x) < 1.5 - Math.abs(y - 46) * .18) { o.r = o.g = o.b = .01; o.glow = 0; } o.rough = .1; return; }
        setc(o, back, top, sstep(-.4, .3, nz)); mixc(o, mot, sstep(.5, .7, fbm(x * .07, y * .07, z * .07, 3)) * .8 * sstep(-.2, .4, nz)); o.rough = nz < 0 ? .3 : .6; const r = hyp(x, y - 46); if (nz < -.5 && r > 14) { const k = Math.sin(r * .85); if (k > .7) { mixc(o, P3(0xffe0c0), .8); o.glow = .25; } }
      };
    }, { tex: 'skin', tri: .08, bump: 1, glow: 0xffd84a, crack: 0xffb040, rim: 0x3a1408, rough: .6, mats: { eye: { rough: .08, env: 2, bump: 0 } } });
    hsB(m, 'hub', 20, 1, '', [0, 0, 0]); hsB(m, 'hub', 9, 1.8, 'eye', [0, 0, 9]); m.hs[1].off = true; for (const i of [0, 1, 4]) hsB(m, 'a' + i + '_1', 9, .9, '', [0, 0, 0]);
    m.S.roll = 0; m.S.bq = [0, 1, 2, 3, 4].map(() => 0);
  },
  up(m, dt) { const k = m.ak, open = m.st === 'stag' || ((k === 'ranged' || k === 'ult' || k === 'special') && m.st === 'atk'); m.hs[1].off = !open || m.defOn > .5; },
  anim(m, dt, A) {
    const b = m.bones, S = m.S, sw = A.sw, k = A.ak, neg = Math.min(sw, 0), posi = Math.max(sw, 0), t = A.t;
    bodyFx(m, A, { bob: .8, lean: 0, flinch: .08, death: 'fwd', dsink: .42 });
    const dash = m.st === 'mv' ? 1 : 0, spin = k === 'special' && A.ap === 1 ? 1 : 0;
    S.roll += (-A.side * m.def.speed / 46 - A.fwd * m.def.speed / 80) * dt + dash * dt * 9 + spin * dt * 16 + (k === 'ult' ? dt * .6 : 0);
    m.body.rotation.y += A.mvk * dash * PI / 2; b.hub.rotation.z = S.roll; b.hub.position.y = 46 + Math.abs(Math.sin(S.roll * 2.5)) * 2.5 - A.def * 5 + (k === 'heavy' ? -neg * 6 : 0);
    // which arms are currently "upper" for striking
    for (let i = 0; i < 5; i++) {
      const d = S.dir[i], wa = PI / 2 + i * TAU / 5 + S.roll, upness = Math.sin(wa); let bend = Math.sin(t * 1.3 + i * 1.9) * .08 + (upness < -.3 ? -.05 : .12);
      if (k === 'light') { if (i === S.la) bend = neg * .9 + posi * 1.5; }
      else if (k === 'heavy') { if (upness > 0) bend = neg * 1.0 + posi * 1.5; }
      else if (k === 'close') bend = upness > -.5 ? -neg * .3 + (sw + 1) * .6 : bend;
      else if (k === 'ranged' || k === 'ult') bend = neg * .45 + (A.ap === 1 ? -.45 : 0);
      else if (k === 'special') bend = spin ? .25 : neg * .5;
      bend = lerp(bend, 1.15, A.def) + A.stag * -.5 * Math.sin(t * 5 + i);
      S.bq[i] = damp(S.bq[i], bend, 16, dt); _v1.set(d[1], -d[0], 0);
      for (let j = 0; j < 3; j++) b['a' + i + '_' + j].quaternion.setFromAxisAngle(_v1, S.bq[i] * (j === 0 ? .5 : .42));
    }
    const e = m.pm.eye; if (e) { const open = m.hs[1].off ? 0 : 1; e.scale.set(1, lerp(.35 + Math.abs(Math.sin(t * .4)) * .65, 1.25, open) * (1 - A.def * .9), 1); }
  },
  atk: {
    light: { n: 'Arm Slap', k: 'melee', w: .24, a: .12, r: .32, st: 9, dmg: 28, rng: 66, arc: 1, kb: 30, lunge: 50, start: m => { let best = 0, bv = -9; for (let i = 0; i < 5; i++) { const u = Math.sin(PI / 2 + i * TAU / 5 + m.S.roll) + (i === m.S.la ? -.6 : 0); if (u > bv) { bv = u; best = i; } } m.S.la = best; } },
    heavy: { n: 'Triple Hammer', k: 'melee', w: .78, a: .15, r: .64, st: 24, dmg: 84, rng: 70, arc: .9, kb: 80, heavy: true, slam: true, lunge: 30 },
    close: { n: 'Star Pin', k: 'melee', w: .32, a: .14, r: .6, st: 18, dmg: 40, rng: 58, arc: .9, kb: 0, pull: true, onHit: (m, t) => { pin(t, 1.7); t.slow(2.2, .5); } },
    ranged: { n: 'Gaze Lance', k: 'beam', w: .42, a: .4, r: .4, st: 13, ticks: 3, dmg: 14, pd: 7, wd: 5, rng: 620, col: 0xffd84a, el: 'light', sw0: 'beam', mv: .4 },
    special: { n: 'Spin Slash', k: 'aoe', w: .5, a: .9, r: .5, st: 20, en: 35, hits: 3, rad: 80, dmg: 35, kb: 60, col: 0xffd84a, snd: 'whooshBig', mv: .8, tele: true },
    ult: { n: 'PENTAGAZE', k: 'beam', w: 1.2, a: 2.3, r: .9, st: 20, en: 100, ticks: 17, dmg: 15, pd: 5, wd: 15, rng: 700, col: 0xffe89a, el: 'light', br: 22, turn: .6, mv: .15, armor: true, sw0: 'charge', tick: (m, a, dt) => FX.shake(dt * .3), end: m => { const p = m.pos.clone(); FX.ring(p, 8, 85, .5, 0xffd84a); FX.dust(p, 50, 10); Aud.play('hitHeavy', 1, p); m.aoe({ rad: 85, dmg: 70, kb: 100, heavy: true }, p); } }
  },
  def: { dr: .35, mv: .25, cost: 5 },
  dodge: { sp: 118, dur: .3, inv: .22, st: 20 },
  mv: { n: 'Cartwheel', k: 'dash', fwd: true, steer: 1.3, sp: 108, dur: 1.2, st: 22, cd: 2.2, dmg: 40, pd: 35, kb: 70 }
};

/* ============ 9. MURMUR — a flock of thousands of shards ============ */
MON.murmur = {
  name: 'MURMUR', title: 'The Thousandfold', desc: 'A flock of thousands of dark shards that forms whatever shape the moment needs. Splits around attacks.', weakTxt: 'Weak to area damage', stat: [6, 8, 5, 6],
  hp: 900, speed: 50, turn: 4, mass: .7, r: 30, ht: 84, armor: 1, poise: 80, col: 0x1a1426, glow: 0x9a5aff, stride: 30, omni: false, ghost: true, muz: [0, 50, 20], weak: { area: 1.55 }, spark: 0xb890ff,
  ai: { near: 50, far: 220, aggr: .85, block: .25, dodge: .5, ranged: .4, mv: .4 },
  onHit(m, h) { const p = h.point || m.center, S = m.S; for (let i = 0; i < S.n; i++) { const dx = S.p[i * 3] - p.x, dy = S.p[i * 3 + 1] - p.y, dz = S.p[i * 3 + 2] - p.z, d = hyp(dx, dy, dz); if (d < 30) { const k = (1 - d / 30) * 130 / (d + 1); S.v[i * 3] += dx * k; S.v[i * 3 + 1] += dy * k; S.v[i * 3 + 2] += dz * k; } } if (!h.aoe) return .62; },
  build(m) {
    const S = m.S, n = S.n = G.q.flock; S.g = new T.Group(); G.scene.add(S.g); m.body = new T.Group(); m.root.add(m.body);
    const geo = new T.OctahedronGeometry(1, 0); geo.scale(.8, .8, 3.6);
    S.mat = new T.MeshStandardMaterial({ color: 0x15121c, metalness: .75, roughness: .22, emissive: 0x3a1a7a, emissiveIntensity: .35, flatShading: true, envMapIntensity: 1.6 });
    S.im = new T.InstancedMesh(geo, S.mat, n); S.im.instanceMatrix.setUsage(T.DynamicDrawUsage); S.im.frustumCulled = false; S.im.castShadow = true; S.g.add(S.im);
    S.p = new Float32Array(n * 3); S.v = new Float32Array(n * 3); S.s = new Float32Array(n * 3); const r = mulberry(4);
    for (let i = 0; i < n; i++) { S.s[i * 3] = r(); S.s[i * 3 + 1] = r(); S.s[i * 3 + 2] = r(); S.p[i * 3] = m.pos.x + (r() - .5) * 60; S.p[i * 3 + 1] = m.pos.y + r() * 80; S.p[i * 3 + 2] = m.pos.z + (r() - .5) * 60; }
    S.c = new V3(); S.h2 = new V3(); m.hs.push({ w: S.c, r: 27 }, { w: S.h2, r: 14, mul: 1.1 }); S.eye = new T.PointLight(0x9a5aff, 0, 300, 1.5);
  },
  dispose(m) { disposeTree(m.S.g); },
  anim(m, dt, A) {
    const S = m.S, n = S.n, P = S.p, V = S.v, R = S.s, t = A.t, sw = A.sw, k = A.ak, neg = Math.min(sw, 0), posi = Math.max(sw, 0), c = Math.cos(m.yaw), s = Math.sin(m.yaw), bx = m.pos.x, by = m.pos.y + m.alt, bz = m.pos.z;
    const alive = Math.floor(n * (.3 + .7 * m.hp / m.hpMax)), mvk = sat(A.mv * 1.2 + (m.st === 'mv' || m.st === 'dodge' ? 1 : 0)), dead = m.dead, stiff = dead ? 0 : (m.st === 'stag' ? 4 : 16), dampK = Math.exp(-5.5 * dt), def = A.def, ult = k === 'ult' && A.ap === 1;
    let tx, ty, tz; const strike = sat((sw + 1) / 2);
    for (let i = 0; i < n; i++) {
      const i3 = i * 3, a = R[i3], b = R[i3 + 1], d = R[i3 + 2];
      if (i >= alive) { _m1.makeScale(0, 0, 0); S.im.setMatrixAt(i, _m1); continue; }
      if (dead) { V[i3 + 1] -= 90 * dt; const gh = groundH(P[i3], P[i3 + 2]) + .6; P[i3] += V[i3] * dt; P[i3 + 1] += V[i3 + 1] * dt; P[i3 + 2] += V[i3 + 2] * dt; if (P[i3 + 1] < gh) { P[i3 + 1] = gh; V[i3] = V[i3 + 1] = V[i3 + 2] = 0; } }
      else {
        // base shape: a hooded, winged figure that dissolves into a comet when it moves
        const ang = d * TAU + t * (1.1 + a) + a * 5;
        if (d < .3) { const sgn = d < .15 ? -1 : 1, u = b; tx = sgn * (10 + u * 46); ty = 62 - u * u * 44 + Math.sin(t * 2.2 + u * 4) * 5; tz = -8 - u * 12 + (a - .5) * 8; }
        else if (a > .86) { const rr = 10 * Math.cbrt(b); tx = Math.cos(ang) * rr; ty = 78 + (d - .65) * 14; tz = Math.sin(ang) * rr + 5; }
        else { const rr = (5 + 17 * Math.pow(Math.sin(a / .86 * PI), .7)) * Math.sqrt(b); tx = Math.cos(ang) * rr; ty = 6 + a / .86 * 66; tz = Math.sin(ang) * rr; }
        if (mvk > .02) { const u = a, rr = (11 * (1 - u) + 2) * Math.sqrt(b); tx = lerp(tx, Math.cos(ang * 2) * rr, mvk); ty = lerp(ty, 34 + Math.sin(ang * 2) * rr, mvk); tz = lerp(tz, 26 - u * 100, mvk); }
        if (k === 'light') { const th = (a - .5) * 2.2 + (strike - .5) * 2.6 * (S.alt ? 1 : -1), rr = 44 + b * 18; tx = Math.sin(th) * rr; ty = 36 + (d - .5) * 7 + strike * 6; tz = Math.cos(th) * rr; }
        else if (k === 'heavy') { if (a < .72) { const rr = 17 * Math.cbrt(b), ph = d * TAU, th = Math.acos(2 * a / .72 - 1); tx = Math.sin(th) * Math.cos(ph) * rr; ty = lerp(96, 16, posi) + neg * -6 + Math.cos(th) * rr; tz = lerp(14, 52, posi) + Math.sin(th) * Math.sin(ph) * rr; } else { tx = (d - .5) * 8; ty = 20 + b * lerp(70, 10, posi); tz = b * lerp(10, 44, posi); } }
        else if (k === 'close') { const up = d < .5 ? 1 : -1, th = a * PI, ph = b * PI - PI / 2, open = (1 - strike) * .9 + .05; tx = Math.sin(ph) * 30; ty = 40 + up * (Math.cos(ph) * Math.sin(th) * 26 * open + 3); tz = 30 + Math.cos(th) * 26; }
        else if (k === 'ranged') { if (a < .5) { tx = (b - .5) * 6; ty = 50 + (d - .5) * 6; tz = a * 2 * 60 * (1 + neg) + 10; } }
        else if (k === 'special') { const rr = lerp(20, 78, strike) + (b - .5) * 12, th = a * TAU + t * 9; tx = Math.cos(th) * rr; ty = 14 + d * 46; tz = Math.sin(th) * rr; }
        else if (k === 'ult') { tx = (a - .5) * 190; const arch = Math.sin(b * PI * .5); ty = b * (70 + 40 * -neg) ; tz = 10 + arch * 34 * (ult ? 1 : -neg) + (d - .5) * 10; }
        if (def > .02) { const th = Math.acos(2 * a - 1), ph = b * TAU + t * .6; tx = lerp(tx, Math.sin(th) * Math.cos(ph) * 44, def); ty = lerp(ty, 42 + Math.cos(th) * 42, def); tz = lerp(tz, Math.sin(th) * Math.sin(ph) * 44, def); }
        const wx = bx + tx * c + tz * s, wz = bz - tx * s + tz * c, wy = by + ty, jit = 22 + A.stag * 90;
        V[i3] = (V[i3] + ((wx - P[i3]) * stiff + (hash3(i, (t * 3) | 0, 1) - .5) * jit) * dt) * dampK; V[i3 + 1] = (V[i3 + 1] + ((wy - P[i3 + 1]) * stiff + (hash3(i, (t * 3) | 0, 2) - .5) * jit) * dt) * dampK; V[i3 + 2] = (V[i3 + 2] + ((wz - P[i3 + 2]) * stiff + (hash3(i, (t * 3) | 0, 3) - .5) * jit) * dt) * dampK;
        P[i3] += (V[i3] + m.vel.x + m.kv.x) * dt; P[i3 + 1] += V[i3 + 1] * dt; P[i3 + 2] += (V[i3 + 2] + m.vel.z + m.kv.z) * dt;
      }
      _v1.set(P[i3], P[i3 + 1], P[i3 + 2]); _v2.set(V[i3] + c * .4 + Math.sin(i + t), V[i3 + 1] + Math.cos(i * 1.3 + t) * .6, V[i3 + 2] + s * .4); const l = _v2.length(); if (l > .001) _q1.setFromUnitVectors(_v3.set(0, 0, 1), _v2.divideScalar(l)); const sc = .8 + a * .9;
      S.im.setMatrixAt(i, _m1.compose(_v1, _q1, _v4.set(sc, sc, sc * (1 + Math.min(l * .012, 1.2)))));
    }
    S.im.instanceMatrix.needsUpdate = true; S.c.set(bx, by + 40, bz); S.h2.set(bx, by + 76, bz); S.mat.emissiveIntensity = .35 + (A.glow - 1) * .9 + A.hit * .8;
  },
  atk: {
    light: { n: 'Razor Crescent', k: 'melee', w: .2, a: .16, r: .26, st: 8, dmg: 14, hits: 2, rng: 70, arc: 1.3, kb: 20, start: m => m.S.alt = !m.S.alt },
    heavy: { n: 'Black Hammer', k: 'melee', w: .72, a: .14, r: .6, st: 24, dmg: 82, rng: 72, arc: .8, kb: 85, heavy: true, slam: true },
    close: { n: 'Engulf', k: 'melee', w: .3, a: .5, r: .4, st: 18, dmg: 13, hits: 4, rng: 62, arc: .9, kb: 5, onHit: (m, t) => t.slow(1.5, .55) },
    ranged: { n: 'Shard Volley', k: 'proj', w: .36, a: .1, r: .36, st: 13, dmg: 9.5, cnt: 7, spr: .12, sp: 400, pr: 2.6, life: 2.2, vis: 'shard', col: 0x8a5aff, kb: 6, pd: 4, snd: 'whoosh', trail: 1 },
    special: { n: 'Cyclone', k: 'aoe', w: .5, a: 1, r: .45, st: 20, en: 35, hits: 3, rad: 90, dmg: 31, kb: 0, col: 0x9a5aff, snd: 'wind', el: 'wind', tele: true, each: (m, t) => { t.kv.x += (m.pos.x - t.pos.x) * .9; t.kv.z += (m.pos.z - t.pos.z) * .9; } },
    ult: { n: 'ECLIPSE WAVE', k: 'fn', w: 1.1, a: 1.25, r: .8, st: 20, en: 100, turn: .25, mv: 0, armor: true, sw0: 'wind', tick: (m, a, dt) => { const f = m.fwd; m.kv.x = f.x * 175; m.kv.z = f.z * 175; m.invuln = .1; if (m.melee({ rng: 95, arc: 1.5, dmg: 150, pd: 110, kb: 150, heavy: true, kbDir: 'fwd', up: 50, reach: 130 })) FX.shake(.6); m.S.wt = (m.S.wt || 0) - dt; if (m.S.wt <= 0) { m.S.wt = .1; const p = _v2.copy(m.pos).addScaledVector(f, 40); p.y += 25; G.world.hit(p, 80, 60, m); } }, end: m => m.kv.multiplyScalar(.15) }
  },
  def: { dr: .2, all: true, mv: .5, cost: 12 },
  dodge: { sp: 155, dur: .28, inv: .34, st: 18 },
  mv: { n: 'Stream', k: 'dash', fwd: true, steer: 2.2, sp: 135, dur: .9, st: 20, cd: 1.8 }
};

/* ============ 10. GLOAMWING — vast dusk glider ============ */
MON.gloamwing = {
  name: 'GLOAMWING', title: 'The Dusk Tide', desc: 'A vast ray-shaped glider with a whip tail. Dives out of the sky and batters the ground with wind.', weakTxt: 'Weak when grounded', stat: [7, 9, 4, 7],
  hp: 1000, speed: 27, turn: 2, mass: 1.1, r: 38, ht: 30, reach: 60, armor: 1, poise: 95, col: 0x3a2a5a, glow: 0x7ac8ff, stride: 30, breath: 1.1, muz: [0, 14, 40], grav: 90, spark: 0xa8d8ff,
  ai: { near: 60, far: 260, aggr: .7, block: .2, dodge: .4, ranged: .55, mv: .5, flyer: true },
  onHit(m, h) { if (!m.flying && m.alt < 12) return 1.32; },
  up(m, dt) { m.speedMul = damp(m.speedMul, m.flying ? 2.45 : 1, 3, dt); },
  build(m) {
    const top = P3(0x2a1f4a), top2 = P3(0x5a3a6a), belly = P3(0xcfc4d8);
    sculptMon(m, 1.55, S => {
      S.band = .8; S.disp = (x, y, z) => .5 * fbm(x * .1, y * .3, z * .1, 2) - .25;
      S.bone('body', null, [0, 16, 0]); S.bone('head', 'body', [0, 16, 24]);
      S.ell('body', [0, 17, 0], [14, 7.5, 30], 6); S.ell('body', [0, 20, -4], [8, 6, 20], 5); S.ell('head', [0, 16, 28], [11, 6, 12], 5);
      for (const s of [-1, 1]) { const n = s < 0 ? 'L' : 'R';
        S.bone('w' + n + '0', 'body', [s * 9, 17, 2]); S.bone('w' + n + '1', 'w' + n + '0', [s * 33, 17, -2]); S.bone('w' + n + '2', 'w' + n + '1', [s * 55, 16.5, -8]);
        S.ell('w' + n + '0', [s * 22, 16.5, 1], [17, 3, 27], 6); S.ell('w' + n + '1', [s * 45, 16.5, -5], [15, 2.7, 20], 6); S.ell('w' + n + '2', [s * 64, 16, -12], [13, 2.5, 11], 5); S.cap('w' + n + '2', [s * 70, 16, -14], [s * 82, 15.5, -22], 3, 1.4, 4);
        S.cap('head', [s * 7, 15.5, 34], [s * 10.5, 13, 50], 3.8, 1.6, 3); S.ell('head', [s * 11, 18.5, 30], [2.4, 2.2, 3], 1.5);
        for (let i = 0; i < 4; i++) S.ell('body', [s * (4 + i * .5), 9.6, 10 - i * 5], [2.6, 1, .9], .6, [0, s * .5, 0], true);
      }
      S.limb('tl', 'body', [[0, 17, -26], [0, 17, -42], [0, 16, -58], [0, 15, -74], [0, 14, -90], [0, 13, -106], [0, 12, -120], [0, 11.5, -132]], [5.5, 4.2, 3.3, 2.6, 2.1, 1.8, 1.6, 1.5], 4);
      S.ell('tl6', [0, 11.5, -134], [2.4, 2.4, 5], 1.5); S.cap('tl6', [0, 11.5, -137], [0, 11, -148], 1.8, .3, 1); for (const s of [-1, 1]) S.cap('tl6', [s * 1.5, 11.5, -134], [s * 6, 11.5, -128], 1.4, .3, 1);
      for (let i = 0; i < 5; i++) S.cap('body', [0, 24, 8 - i * 7], [0, 28.5 - i * .5, 3 - i * 7], 2, .4, 2);
      S.paint = (x, y, z, nx, ny, nz, o) => { const n = fbm(x * .05, 3, z * .05, 3); setc(o, belly, top, sstep(-.25, .2, ny)); if (ny > 0) mixc(o, top2, n); o.rough = ny > 0 ? .45 : .3; const sp = worley(x * .09, 0, z * .09)[0]; if (ny > .4 && sp < .16 && Math.abs(x) > 12) { o.glow = 1.3; mixc(o, P3(0x7ac8ff), .8); } if (hyp(Math.abs(x) - 11, y - 18.5, z - 31) < 2.6) { o.glow = 2; o.r = .6; o.g = .9; o.b = 1; } if (z < -128) mixc(o, P3(0xe8e0c8), .7); };
    }, { tex: 'skin', tri: .07, bump: .7, glow: 0x7ac8ff, crack: 0x9ad8ff, rim: 0x2a2850, rough: .5 });
    hsB(m, 'body', 19, 1, '', [0, 1, 0]); hsB(m, 'head', 12, 1.2, 'head', [0, 0, 6]); hsB(m, 'wL1', 13, .9, '', [-8, 0, 0]); hsB(m, 'wR1', 13, .9, '', [8, 0, 0]);
    m.S.fl = 0;
  },
  anim(m, dt, A) {
    const b = m.bones, S = m.S, sw = A.sw, k = A.ak, neg = Math.min(sw, 0), posi = Math.max(sw, 0), t = A.t, fly = sat((m.alt - 4) / 30);
    bodyFx(m, A, { bob: .6 + fly * 2, lean: .05 + fly * .4, pitch: fly * .12, flinch: .1, death: 'sink', dsink: .25 });
    S.fl += dt * (fly > .2 ? 3.2 + A.mv * 1.5 : 1.2 + A.mv * 3); const fp = Math.sin(S.fl), fp2 = Math.sin(S.fl - .7), fp3 = Math.sin(S.fl - 1.4), amp = fly > .2 ? .42 : .1 + A.mv * .12;
    let w0 = fp * amp + (1 - fly) * .1, w1 = fp2 * amp * 1.1 - (1 - fly) * .3, w2 = fp3 * amp * 1.2 - (1 - fly) * .2, wy = 0, bx = 0, by = 0, tb = 0;
    if (k === 'light') { wy = neg * .5 + posi * .9; w0 += .3; } else if (k === 'heavy') { by = neg * 1.2 + posi * 2.6; tb = sw * 1.4; }
    else if (k === 'close') { tb = 0; bx = -neg * .25; } else if (k === 'ranged' || k === 'ult') { w0 = neg * -.7 + posi * -.5; w1 = neg * -.5 + posi * -.6; w2 = posi * -.5; bx = neg * .25; }
    else if (k === 'special') { bx = (A.ap === 1 ? .6 : neg * -.3); w0 = .5; w1 = .3; }
    if (A.def > .01) { w0 = lerp(w0, -1.1, A.def); w1 = lerp(w1, -1.2, A.def); w2 = lerp(w2, -.9, A.def); }
    if (A.dod > .01) m.body.rotation.z += A.dod * TAU; m.body.rotation.y += by; m.body.rotation.x += bx;
    for (const s of [-1, 1]) { const n = s < 0 ? 'L' : 'R'; b['w' + n + '0'].rotation.set(0, s * wy * (k === 'light' && (S.alt ? s > 0 : s < 0) ? 1 : .2), s * w0); b['w' + n + '1'].rotation.z = s * w1; b['w' + n + '2'].rotation.z = s * w2; }
    b.head.rotation.set(-bx * .4 + Math.sin(t * .9) * .04, A.turn * .15, 0);
    sway(m, names('tl', 7), t, { amp: .07 + A.mv * .05, f: 1.8, lag: .55, turn: .25, ax: 'y', ax2: 'x', amp2: .6, base: tb * .35, base2: k === 'close' ? neg * -.3 + posi * .42 : fly * -.03 });
  },
  atk: {
    light: { n: 'Wing Buffet', k: 'melee', w: .24, a: .12, r: .32, st: 9, dmg: 28, rng: 74, arc: 1.4, kb: 45, sky: true, air: true, lunge: 30, start: m => m.S.alt = !m.S.alt },
    heavy: { n: 'Tail Whip', k: 'aoe', w: .7, a: .2, r: .6, st: 24, rad: 112, dmg: 80, kb: 95, heavy: true, snd: 'whooshBig', air: true, sd: .8 },
    close: { n: 'Barb Sting', k: 'melee', w: .3, a: .12, r: .45, st: 16, dmg: 32, rng: 70, arc: .8, kb: 15, sky: true, air: true, onHit: (m, t) => { t.burnT = 4; t.burnD = 11 * m.out; t.slow(2, .7); } },
    ranged: { n: 'Wind Blast', k: 'proj', w: .42, a: .1, r: .4, st: 13, dmg: 42, sp: 250, pr: 11, grow: 10, life: 2.3, el: 'wind', kb: 100, vis: 'wave', col: 0xd8ecff, snd: 'wind', air: true },
    special: { n: 'Plunge', k: 'leap', w: .45, a: .7, r: .7, st: 20, en: 35, rng: 360, rad: 62, h: 0, dmg: 112, kb: 100, up: 50, heavy: true, col: 0x7ac8ff, air: true, el: 'wind', sw0: 'jet', start: m => { m.S.wasFly = m.flying; m.flying = false; }, tick: (m, a, dt) => { m.alt = lerp(m.S.wasFly ? 85 : 40 * Math.sin(m.A.af * PI), 0, m.S.wasFly ? easeIn(m.A.af) : 0); }, end: m => { m.weakT = Math.max(m.weakT, .8); } },
    ult: { n: 'DUSK HURRICANE', k: 'aoe', w: 1.1, a: 3, r: .7, st: 20, en: 100, at: 'aim', rng: 420, hits: 13, rad: 115, dmg: 15.5, pd: 5, el: 'wind', kb: 0, tele: true, col: 0xa8d8ff, quiet: true, armor: true, air: true, each: (m, t) => { const p = m.teleP; t.kv.x += (p.x - t.pos.x) * .7 - (p.z - t.pos.z) * .5; t.kv.z += (p.z - t.pos.z) * .7 + (p.x - t.pos.x) * .5; }, tick: (m, a, dt) => { const p = m.teleP; for (let i = 0; i < 4; i++) { const an = rnd(TAU), r = rnd(20, 115), h = rnd(140); FX.smoke.spawn(p.x + Math.sin(an) * r, p.y + h, p.z + Math.cos(an) * r, Math.cos(an) * 110, 14, -Math.sin(an) * 110, rnd(14, 30), .9, .72, .78, .9, .4, 6, 0, .4); } if (Math.random() < .08) Aud.play('wind', .8, p); FX.shake(dt * .2, p); } }
  },
  def: { dr: .4, mv: .15, cost: 5 },
  dodge: { sp: 128, dur: .3, inv: .3, st: 18 },
  mv: { n: 'Take Wing', k: 'fly', alt: 85, drain: 5.5, st: 8, cd: .8 }
};

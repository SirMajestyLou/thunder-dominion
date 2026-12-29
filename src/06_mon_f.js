/* ============ 14. HOLLOW CHOIR — drifting ring of ribs and singing fog ============ */
MON.hollowchoir = {
  name: 'HOLLOW CHOIR', title: 'The Singing Cage', desc: 'A drifting ring of enormous ribs filled with singing fog. Closes around enemies and traps them inside.', weakTxt: 'Weak to wind and explosions', stat: [7, 5, 6, 7],
  hp: 1020, speed: 31, turn: 2.2, mass: 1, r: 40, ht: 88, hover: 9, armor: 1, poise: 100, col: 0xd8d0b8, glow: 0x7ae8d8, stride: 30, omni: true, noPush: true, muz: [0, 44, 0], weak: { wind: 1.6, explosive: 1.6 }, grav: 50, spark: 0xbff8f0,
  ai: { near: 44, far: 230, aggr: .8, block: .3, dodge: .3, ranged: .45, mv: .4 },
  onHit(m, h) { if (m.defOn > .5 && h.proj && Math.random() < .5) return 'pass'; },
  build(m) {
    const S = m.S, bone = P3(0xd8d0b8), bone2 = P3(0x8a8068); m.U = monUniforms({ tex: 'bone', tri: .11, bump: 1, glow: 0x7ae8d8, crack: 0x7ae8d8, rim: 0x1a3a3a });
    const body = m.body = new T.Group(); m.root.add(body); const mat = monMat(m.U, { rough: .5 });
    const paint = (x, y, z, nx, ny, nz, o) => { setc(o, bone, bone2, fbm(x * .2, y * .06, z * .2, 3) * 1.3 - .1 + sstep(12, 0, y) * .5); o.rough = .5; o.glow = sstep(70, 88, y) * .6 + (nx < -.5 ? sat(1 - Math.abs(Math.sin(y * .22)) * 5) * .35 : 0); };
    const rg = sculptGeo(1.3, s => { s.chain('r', [[0, 0, 0], [7, 18, 0], [10, 38, 0], [7, 58, 0], [-4, 75, 0], [-17, 85, 0], [-25, 86, 0]], [4.8, 4.3, 3.6, 3, 2.2, 1.3, .4], 2); s.ell('r', [0, 0, 0], [6.5, 5, 6], 3); for (let i = 1; i < 4; i++) s.cap('r', [7 + i, 14 + i * 14, 0], [12 + i, 16 + i * 14, 0], 2, .5, 2); }, paint);
    S.ribs = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, me = new T.Mesh(rg, mat); me.castShadow = true; me.frustumCulled = false; me.rotation.order = 'YZX'; me.position.set(Math.sin(a) * 34, 0, Math.cos(a) * 34); me.rotation.y = a - PI / 2; me.scale.setScalar(.92 + hash3(i, 2, 2) * .2); body.add(me); S.ribs.push({ me, a, o: 0 }); }
    [2, 7, 10, 5].forEach((i, k) => m.parts.push({ mesh: S.ribs[i].me, at: [.75, .55, .35, .18][k], color: 0xd8d0b8, size: 9, wound: false }));
    const tg = paintGeo(new T.TorusGeometry(34, 4, 7, 36).rotateX(PI / 2), (x, y, z, nx, ny, nz, o) => { const k = Math.abs(Math.sin(Math.atan2(x, z) * 18)); setc(o, bone2, bone, k); o.rough = .6; }); const ring = new T.Mesh(tg, mat); ring.castShadow = true; body.add(ring);
    m.hs.push({ b: body, o: new V3(0, 40, 0), r: 32 }); S.trapT = 0; S.sing = 0;
  },
  up(m, dt) { const S = m.S; if (S.trapT > 0) { S.trapT -= dt; const t = S.tgt; if (t && !t.dead) { m.pos.x = damp(m.pos.x, t.pos.x, 5, dt); m.pos.z = damp(m.pos.z, t.pos.z, 5, dt); } } S.sing -= dt; if (S.sing <= 0 && !m.dead) { S.sing = rnd(5, 9); Aud.v({ w: 'sine', f: [pick([146.8, 174.6, 220, 196]), 146.8], d: 3, g: .1 * Aud.dist(m.pos), a: 1, am: 5, amd: .3 }, 1); } },
  anim(m, dt, A) {
    const S = m.S, t = A.t, sw = A.sw, k = A.ak, neg = Math.min(sw, 0), posi = Math.max(sw, 0);
    bodyFx(m, A, { bob: 2, lean: .12, pitch: .06, flinch: .12, death: 'sink', dsink: .12 }); m.body.rotation.y += t * .12 * (1 - A.dead) + (k === 'special' ? A.t * 1.5 : 0) * 0;
    for (const R of S.ribs) {
      if (!R.me.visible) continue; const wa = R.a + m.body.rotation.y, front = Math.cos(wa); let o = Math.sin(t * .9 + R.a * 2) * .05;
      if (k === 'light') o += front > .3 ? neg * -.25 + posi * -.9 : 0; else if (k === 'heavy') o += neg * .55 + posi * .42 - (A.ap === 2 ? 0 : 0); else if (k === 'close' || k === 'ult') o += posi * .3 - neg * -.3;
      else if (k === 'ranged') o += front > 0 ? neg * .3 : 0; else if (k === 'special') o += neg * .4 + Math.sin(t * 9 + R.a * 3) * .08;
      o += A.def * .26 + (S.trapT > 0 ? .3 : 0) - A.stag * .4 * Math.sin(t * 7 + R.a) - easeIn(A.dead) * 1.2;
      R.o = damp(R.o, o, 14, dt); R.me.rotation.z = R.o;
    }
    if (!m.dead && Math.random() < .9) { const a = rnd(TAU), r = rnd(30), fog = k === 'special' && A.ap > 0 ? 3 : 1; for (let i = 0; i < fog; i++) FX.smoke.spawn(m.pos.x + Math.sin(a) * r * fog, m.pos.y + m.alt + rnd(8, 60), m.pos.z + Math.cos(a) * r * fog, rnd(-4, 4) + m.vel.x * .7, rnd(1, 7), rnd(-4, 4) + m.vel.z * .7, rnd(18, 34), rnd(1.2, 2.2), .55, .82, .8, .3 + A.def * .25, 5, 0, .3); if (Math.random() < .35) FX.glow.spawn(m.pos.x + Math.sin(a) * r, m.pos.y + m.alt + rnd(10, 66), m.pos.z + Math.cos(a) * r, 0, rnd(6, 14), 0, rnd(2, 4.5), 1.1, .5, 1, .9, .8, 0, 0, 0); }
  },
  atk: {
    light: { n: 'Rib Rake', k: 'melee', w: .24, a: .12, r: .32, st: 9, dmg: 28, rng: 72, arc: 1.3, kb: 30, lunge: 30 },
    heavy: { n: 'Cage Slam', k: 'aoe', w: .74, a: .16, r: .62, st: 24, rad: 72, dmg: 82, kb: 60, heavy: true, col: 0x7ae8d8 },
    close: { n: 'Enclose', k: 'melee', w: .34, a: .14, r: .8, st: 18, dmg: 18, rng: 62, all: true, kb: 0, onHit: (m, t) => { pin(t, 2); m.S.trapT = 2; m.S.tgt = t; for (let i = 1; i <= 5; i++) later(i * .36, () => { if (!t.dead && !m.dead && m.S.trapT > 0) { t.takeHit({ dmg: 8 * m.out, pd: 7, el: 'sonic', src: m, point: t.center.clone(), silent: true }); if (i % 2) Aud.play('sonic', .4, t.pos); } }); } },
    ranged: { n: 'Dirge', k: 'proj', w: .46, a: .1, r: .4, st: 13, dmg: 44, sp: 215, pr: 10, grow: 9, life: 2.4, el: 'sonic', kb: 40, vis: 'wave', col: 0x7ae8d8, pierce: true, snd: 'sonic', fire: m => Aud.roar('hollowchoir', .35, m.pos) },
    special: { n: 'Fog Hymn', k: 'aoe', w: .7, a: 2.4, r: .4, st: 20, en: 35, hits: 4, rad: 112, dmg: 23, pd: 10, el: 'sonic', kb: 0, tele: true, col: 0x7ae8d8, quiet: true, mv: .7, sd: .3, each: (m, t) => t.slow(1.2, .5), roar: true },
    ult: { n: 'OSSUARY', k: 'aoe', w: 1.2, a: .3, r: .9, st: 20, en: 100, at: 'aim', rng: 420, rad: 92, dmg: 60, kb: 0, tele: true, col: 0xd8d0b8, armor: true, snd: 'crack', fire: m => { const c = m.teleP.clone(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, p = new V3(c.x + Math.sin(a) * 80, c.y, c.z + Math.cos(a) * 80); FX.debris(p, 9, 3, 0xd8d0b8, 70, 1.6); FX.dust(p, 20, 3); } }, each: (m, t) => { pin(t, 3); for (let i = 1; i <= 8; i++) later(i * .35, () => { if (!t.dead && !m.dead) { t.takeHit({ dmg: 21 * m.out, pd: 8, el: 'sonic', src: m, point: t.center.clone(), silent: i % 2 > 0 }); FX.ring(t.pos, 6, 40, .3, 0x7ae8d8, .5); } }); } }
  },
  def: { dr: .35, all: true, mv: .4, cost: 6 },
  dodge: { sp: 104, dur: .34, inv: .3, st: 20, snd: 'wind' },
  mv: { n: 'Shroud Glide', k: 'dash', sp: 98, dur: 1, st: 20, cd: 2, over: true, steer: 0, snd: 'wind' }
};

/* ============ 15. BRISTLEMOON — the urchin that walks on its spines ============ */
MON.bristlemoon = {
  name: 'BRISTLEMOON', title: 'The Needle Tide', desc: 'A spherical urchin that moves on its shifting spines and fires them in volleys.', weakTxt: 'Defenseless after a full volley', stat: [7, 6, 7, 8],
  hp: 1100, speed: 35, turn: 3, mass: 1.2, r: 38, ht: 86, armor: .95, poise: 110, col: 0x2a1a3a, glow: 0xff5a9a, stride: 30, omni: true, muz: [0, 44, 0], spark: 0xffa0c8, weakMul: 1.6,
  ai: { near: 50, far: 280, aggr: .65, block: .4, dodge: .25, ranged: .65, mv: .3 },
  build(m) {
    const S = m.S, N = S.N = 230; m.U = monUniforms({ tex: 'chitin', tri: .08, bump: 1, glow: 0xff5a9a, crack: 0xff8ab8, rim: 0x2a1030 });
    const body = m.body = new T.Group(); m.root.add(body); const core = S.core = new T.Group(); core.position.y = 43; body.add(core);
    const cg = sculptGeo(1.4, s => { s.ell('r', [0, 0, 0], [20, 19, 20], 0); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; s.cap('r', [0, 19, 0], [Math.sin(a) * 19, -6, Math.cos(a) * 19], 0, 0, 0); } s.ell('r', [0, -18, 0], [6, 4, 6], 2, null, true); }, (x, y, z, nx, ny, nz, o) => { const a = Math.atan2(x, z), k = Math.abs(((a / (TAU / 5)) % 1 + 1) % 1 - .5), seam = sat(1 - Math.abs(k - .5) * 22 * (1.2 - y / 40)); setc(o, P3(0x1a1026), P3(0x4a2a5a), fbm(x * .15, y * .15, z * .15, 3)); o.glow = seam * 1.4 * sstep(-16, 0, y); if (seam > .3) mixc(o, P3(0xff5a9a), .7); o.rough = .35; }, (x, y, z) => .9 * sat(1 - worley(x * .2, y * .2, z * .2)[0] * 1.8) - .2, 1.2);
    const cm = new T.Mesh(cg, monMat(m.U, { rough: .4, metal: .2 })); cm.castShadow = true; cm.frustumCulled = false; core.add(cm);
    const sg = paintGeo(tr(new T.ConeGeometry(1.25, 1, 5), 0, .5, 0), (x, y, z, nx, ny, nz, o) => { setc(o, P3(0x1a1026), P3(0xe8c8e8), y * y); o.glow = sstep(.8, 1, y) * .8; o.rough = .3; });
    S.sp = new T.InstancedMesh(sg, monMat(m.U, { rough: .3, metal: .3, noBump: true }), N); S.sp.instanceMatrix.setUsage(T.DynamicDrawUsage); S.sp.frustumCulled = false; S.sp.castShadow = true; body.add(S.sp); S.sp.position.y = 43;
    S.dir = []; S.L = new Float32Array(N); S.cur = new Float32Array(N).fill(1); for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; S.dir.push(new V3(Math.cos(a) * r, y, Math.sin(a) * r)); S.L[i] = 17 + hash3(i, 1, 1) * 9; }
    S.q = new T.Quaternion(); S.grow = 1; m.hs.push({ b: core, o: new V3(), r: 26, mul: 1 });
  },
  up(m, dt) { const S = m.S; if (m.weakT <= 0) S.grow = Math.min(1, S.grow + dt * .5); },
  anim(m, dt, A) {
    const S = m.S, t = A.t, sw = A.sw, k = A.ak, neg = Math.min(sw, 0), posi = Math.max(sw, 0), N = S.N;
    bodyFx(m, A, { bob: .8, lean: 0, flinch: .06, death: 'sink', dsink: .3 });
    const vx = m.vel.x + m.kv.x, vz = m.vel.z + m.kv.z, sp = hyp(vx, vz); if (sp > .5) { _v1.set(vz, 0, -vx).normalize(); _q1.setFromAxisAngle(_v1, sp * dt / 42 * (m.st === 'mv' ? 2.4 : 1)); _q2.setFromAxisAngle(_up, -m.yaw); _q1.premultiply(_q2); _q2.invert(); _q1.multiply(_q2); S.q.premultiply(_q1); }
    S.core.quaternion.copy(S.q); S.core.position.y = 43 + (k === 'heavy' ? -neg * 8 - posi * 6 : 0) + (k === 'ult' ? 0 : 0) - A.def * 5 - A.stag * 8 - easeIn(A.dead) * 22; S.sp.position.y = S.core.position.y;
    const all = (k === 'close' ? posi * .7 - neg * -.25 : 0) + A.def * .45 + (k === 'special' ? neg * .4 : 0) - A.stag * .25 - easeIn(A.dead) * .5, gy = -S.core.position.y;
    for (let i = 0; i < N; i++) {
      _v1.copy(S.dir[i]).applyQuaternion(S.q); let e = 1 + all + Math.sin(t * 2 + i * 1.7) * .04;
      if (_v1.y < -.25) { const need = gy / (_v1.y * S.L[i]); e = Math.min(need, 1.9) * (1 + Math.sin(A.ph * TAU + i) * .06 * A.mv) + (1 - sat(A.stag + A.dead)) * 0; }
      if (k === 'light' || k === 'ranged') { if (_v1.z > .72) e += posi * .9 + neg * .3; }
      const tgt = e * S.grow * (i % 7 === 0 && m.hp / m.hpMax < .5 ? .25 : 1); S.cur[i] = damp(S.cur[i], tgt, 18, dt);
      _q1.setFromUnitVectors(_up, _v1); _v2.copy(_v1).multiplyScalar(17); S.sp.setMatrixAt(i, _m1.compose(_v2, _q1, _v3.set(1, Math.max(.01, S.L[i] * S.cur[i]), 1)));
    }
    S.sp.instanceMatrix.needsUpdate = true;
  },
  atk: {
    light: { n: 'Spine Jab', k: 'melee', w: .24, a: .12, r: .32, st: 9, dmg: 30, rng: 70, arc: .9, kb: 30, lunge: 40 },
    heavy: { n: 'Rolling Crush', k: 'melee', w: .7, a: .22, r: .6, st: 24, dmg: 86, rng: 62, arc: 1.2, kb: 90, heavy: true, slam: true, lunge: 150 },
    close: { n: 'Bristle Burst', k: 'aoe', w: .36, a: .15, r: .5, st: 18, rad: 68, dmg: 48, kb: 75, col: 0xff5a9a, snd: 'crack' },
    ranged: { n: 'Spine Shot', k: 'proj', w: .34, a: .1, r: .34, st: 12, dmg: 17, cnt: 3, spr: .05, sp: 400, pr: 2.6, vs: 2.2, life: 2.4, vis: 'spine', col: 0xe8c8e8, kb: 10, pd: 9, snd: 'whoosh' },
    special: { n: 'Full Volley', k: 'fn', w: .7, a: .5, r: .7, st: 20, en: 35, weakAfter: 4, tele: true, rad: 120, col: 0xff5a9a, fire: (m, a) => { const from = m.muzzle(a, new V3()), d0 = m.aimDir(from, new V3(), a); Aud.play('crack', 1, m.pos); Aud.play('whooshBig', 1, m.pos); for (let i = 0; i < 44; i++) { const d = i < 14 ? d0.clone().applyAxisAngle(_up, rnd(-.22, .22)).setY(d0.y + rnd(-.08, .08)) : new V3(Math.sin(i * .21), rnd(-.04, .1), Math.cos(i * .21)); Proj.spawn({ p: from, v: d.normalize().multiplyScalar(rnd(330, 420)), r: 2.6, vs: 2.2, life: 1.6, dmg: 15 * m.out, pd: 7, kb: 12, vis: 'spine', col: 0xe8c8e8, src: m, team: m.team }); } m.S.grow = 0; m.S.cur.fill(.02); } },
    ult: { n: 'MOONFALL', k: 'leap', w: .8, a: 1.3, r: 1, st: 20, en: 100, rng: 480, rad: 105, h: 190, dmg: 205, kb: 140, up: 70, heavy: true, col: 0xff5a9a, armor: true, mv: 0, fire: m => { m.invuln = 1; Aud.play('whooshBig', 1, m.pos); }, land: (m, a, p) => { FX.blast(p, 70, 0xff8ab8, true); for (let i = 0; i < 26; i++) { const an = i / 26 * TAU; Proj.spawn({ p: m.center, v: new V3(Math.sin(an) * 330, 20, Math.cos(an) * 330), r: 2.6, vs: 2.2, life: 1.2, dmg: 14 * m.out, pd: 6, kb: 10, vis: 'spine', col: 0xe8c8e8, src: m, team: m.team }); } } }
  },
  def: { dr: .4, all: true, thorns: 14, mv: .15, cost: 5 },
  dodge: { sp: 118, dur: .3, inv: .22, st: 20 },
  mv: { n: 'Needle Roll', k: 'dash', fwd: true, steer: 1.3, sp: 102, dur: 1.4, st: 22, cd: 2.4, dmg: 36, pd: 30, kb: 60 }
};

/* ============ 16. MYCELARCH — towering fungal cap on walking roots ============ */
MON.mycelarch = {
  name: 'MYCELARCH', title: 'The Patient Rot', desc: 'A towering fungal cap on a skirt of walking roots. Plants spore towers and travels between them.', weakTxt: 'Weak to fire', stat: [7, 3, 7, 8],
  hp: 1320, speed: 25, turn: 1.7, mass: 1.6, r: 34, ht: 122, armor: .95, poise: 130, col: 0x7a2a4a, glow: 0x6affc8, stride: 30, breath: .7, muz: [0, 100, 30], weak: { fire: 1.6 }, res: { spore: .2, water: .8 }, spark: 0xa8ffd8, accel: 3.5,
  ai: { near: 56, far: 300, aggr: .55, block: .4, dodge: .12, ranged: .7, mv: .3 },
  build(m) {
    const S0 = m.S, capC = P3(0x6a1a3a), capC2 = P3(0x3a1a4a), stem = P3(0xd8ccb0), root = P3(0x3a2a1c);
    sculptMon(m, 1.9, S => {
      S.band = 1.6; S.disp = (x, y, z) => y > 84 ? 1.6 * sat(1 - worley(x * .07, y * .07, z * .07)[0] * 1.7) - .3 : .8 * ridge(x * .25, y * .03, z * .25, 2) - .4;
      S.bone('base', null, [0, 12, 0]); S.bone('st0', 'base', [0, 26, 0]); S.bone('st1', 'st0', [0, 52, 0]); S.bone('cap', 'st1', [0, 84, 0]);
      S.cap('base', [0, 9, 0], [0, 26, 0], 16, 12.5, 6); S.cap('st0', [0, 26, 0], [0, 52, 0], 12.5, 9.5, 5); S.cap('st1', [0, 52, 0], [0, 88, 0], 9.5, 12, 5);
      S.ell('cap', [0, 99, 0], [47, 17, 47], 6); S.ell('cap', [0, 108, 0], [30, 14, 30], 6); S.ell('cap', [0, 92, 0], [38, 6, 38], 4);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; S.cap('st1', [Math.sin(a) * 11, 70, Math.cos(a) * 11], [Math.sin(a) * 19, 62, Math.cos(a) * 19], 2.6, .8, 3); S.cap('cap', [Math.sin(a + .2) * 44, 95, Math.cos(a + .2) * 44], [Math.sin(a + .2) * 47, 86 - (i % 3) * 3, Math.cos(a + .2) * 47], 2.6, .7, 2); }
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .3, sa = Math.sin(a), ca = Math.cos(a); S.limb('rt' + i + '_', 'base', [[sa * 10, 12, ca * 10], [sa * 25, 20, ca * 25], [sa * 39, 1, ca * 39]], [6, 4.2, 1.5], 4); }
      S.paint = (x, y, z, nx, ny, nz, o) => {
        const r = hyp(x, z);
        if (y > 84 && r > 9) { if (ny < -.15) { const a = Math.atan2(x, z); setc(o, P3(0x1a2a2a), P3(0x6affc8), sat(Math.sin(a * 46) * .5 + .5)); o.glow = sat(Math.sin(a * 46)) * .9; o.rough = .6; } else { setc(o, capC, capC2, fbm(x * .04, y * .04, z * .04, 3) * 1.4 - .2); const w = worley(x * .07, y * .07, z * .07)[0]; if (w < .3) { mixc(o, P3(0xe8ffd8), .85); o.glow = 1.1 * sstep(.3, .1, w); } o.rough = .35; } }
        else if (y > 22 || r < 14) { setc(o, stem, P3(0x9a8a6a), ridge(x * .25, y * .03, z * .25, 2)); o.rough = .7; o.glow = sstep(60, 84, y) * .15; }
        else { setc(o, root, P3(0x1a120c), sstep(14, 0, y)); o.rough = .9; }
      };
    }, { tex: 'fungus', tri: .08, bump: 1, glow: 0x6affc8, crack: 0xffa040, rim: 0x1a2a2a, rough: .6 });
    hsB(m, 'cap', 36, 1, 'cap', [0, 14, 0]); hsB(m, 'st0', 15, 1.15, 'stem', [0, 12, 0]); hsB(m, 'base', 20, 1, '', [0, 2, 0]);
    const L = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .3; L.push({ hip: 'rt' + i + '_0', knee: 'rt' + i + '_1', tip: [Math.sin(a) * 39, 0, Math.cos(a) * 39], grp: i % 2, pole: [Math.sin(a) * .3, 1, Math.cos(a) * .3] }); }
    m.legs = new Legs(m, L, { stepH: 9, stepT: .4, thresh: 13, vol: .45 });
    S0.g = new T.Group(); G.scene.add(S0.g); S0.tw = []; const pr = [[0, 0], [5, 0], [4, 10], [3.4, 26], [4.5, 30], [17, 31], [15, 37], [8, 42], [0, 44]].map(p => new T.Vector2(p[0], p[1]));
    S0.tg = paintGeo(new T.LatheGeometry(pr, 12), (x, y, z, nx, ny, nz, o) => { if (y > 29) { setc(o, capC, P3(0xe8ffd8), hash3(Math.floor(x * .4), Math.floor(y * .4), Math.floor(z * .4)) > .7 ? 1 : 0); o.glow = .5; } else { setc(o, stem, stem, 0); o.glow = .1; } o.rough = .5; }); S0.tmat = monMat(m.U, { rough: .5, noBump: true });
  },
  dispose(m) { disposeTree(m.S.g); },
  plant(m, p) { const S = m.S; if (S.tw.length >= 3) { const o = S.tw.shift(); S.g.remove(o.me); FX.puff(o.p, 0x6affc8, 10, 12, 20, 1); } const me = new T.Mesh(S.tg, S.tmat); me.castShadow = true; me.position.copy(p); me.scale.setScalar(.01); S.g.add(me); S.tw.push({ me, p: p.clone(), t: 0, life: 45 }); FX.dust(p, 20, 6); Aud.play('spore', .8, p); },
  up(m, dt) {
    const S = m.S; S.tk = (S.tk || 0) - dt; const tick = S.tk <= 0; if (tick) S.tk = .5;
    for (let i = S.tw.length - 1; i >= 0; i--) { const o = S.tw[i]; o.t += dt; o.me.scale.setScalar(Math.min(1, o.t * 2.2) * (1 + Math.sin(o.t * 3) * .04)); if (o.t > o.life || m.dead) { S.g.remove(o.me); S.tw.splice(i, 1); continue; } if (Math.random() < .3) FX.glow.spawn(o.p.x + rnd(-20, 20), o.p.y + rnd(20, 50), o.p.z + rnd(-20, 20), rnd(-5, 5), rnd(2, 9), rnd(-5, 5), rnd(2, 5), 1.6, .4, 1, .78, .7, 0, 0, .2); if (tick) areaDamage(_v1.set(o.p.x, o.p.y + 15, o.p.z), 48, 4.5 * m.out, 'spore', m, { kb: 0, pd: 0, flat: true, slow: .7 }); }
  },
  anim(m, dt, A) {
    const b = m.bones, sw = A.sw, k = A.ak, neg = Math.min(sw, 0), posi = Math.max(sw, 0), t = A.t;
    bodyFx(m, A, { bob: .8, lean: .03, flinch: .05, death: 'side', dsink: .1, liftK: .4 });
    let s0 = Math.sin(t * .8) * .02 + A.fwd * .05, s1 = Math.sin(t * .8 - .6) * .025, cx = Math.sin(t * .8 - 1.2) * .03, cz = Math.cos(t * .7) * .03, y = 12;
    if (k === 'light') { s0 += posi * .1; y += posi * 2; } else if (k === 'heavy') { s0 += neg * .16 + posi * .3; s1 += neg * .2 + posi * .36; cx += neg * .2 + posi * .5; }
    else if (k === 'close' || k === 'ranged') { s1 += neg * .15; cx += neg * .3 + posi * .15; } else if (k === 'special' || k === 'ult') { y += neg * 5; cx += neg * -.1; b.cap.scale.setScalar(1 + -neg * .05 + posi * .1); }
    if (k !== 'special' && k !== 'ult') b.cap.scale.setScalar(1 + A.br * .012);
    s0 += A.stag * .15; cx += A.stag * .3 + A.def * .12; y -= A.def * 6;
    b.base.position.y = y; b.st0.rotation.set(s0, 0, -A.lean * .1); b.st1.rotation.set(s1, 0, cz * .5); b.cap.rotation.set(cx, 0, cz);
    if (k === 'light') { const L = m.legs.legs, f = m.fwd; let best = 0, bd = -9; L.forEach((g, i) => { const d = (g.home.x - m.pos.x) * f.x + (g.home.z - m.pos.z) * f.z; if (d > bd) { bd = d; best = i; } }); const g = L[best]; g.ov = g.ov || new V3(); g.ov.set(g.home.x + f.x * (posi * 34), g.home.y - neg * 26 + (1 - posi) * 4, g.home.z + f.z * (posi * 34)); g.ovOn = true; }
    if (!m.dead && Math.random() < .12) FX.glow.spawn(m.pos.x + rnd(-40, 40), m.pos.y + rnd(80, 96), m.pos.z + rnd(-40, 40), rnd(-3, 3), rnd(-9, -3), rnd(-3, 3), rnd(1.5, 3.5), 2, .4, 1, .78, .6, 0, 0, .1);
  },
  atk: {
    light: { n: 'Root Whip', k: 'melee', w: .28, a: .12, r: .34, st: 9, dmg: 28, rng: 78, arc: .9, kb: 35, h: 14 },
    heavy: { n: 'Cap Slam', k: 'melee', w: .84, a: .16, r: .7, st: 25, dmg: 92, rng: 84, arc: .9, kb: 85, heavy: true, slam: true, ring: true, col: 0x6affc8, fire: m => FX.puff(_v2, 0x6affc8, 20, 20, 30, 1.4) },
    close: { n: 'Spore Puff', k: 'melee', w: .36, a: .2, r: .45, st: 16, dmg: 34, rng: 80, arc: 1.1, kb: 20, el: 'spore', onHit: (m, t) => { t.slow(3, .6); t.burnT = 3; t.burnD = 9 * m.out; }, fire: m => { const f = m.fwd, p = _v1.copy(m.pos).addScaledVector(f, 45).setY(m.pos.y + 40); FX.puff(p, 0x6affc8, 28, 26, 34, 1.5); FX.puff(p, 0x8a9a5a, 10, 26, 20, 2, false); Aud.play('spore', 1, p); } },
    ranged: { n: 'Spore Mortar', k: 'proj', w: .5, a: .1, r: .45, st: 13, dmg: 44, sp: 200, g: 105, pr: 6, life: 7, rng: 640, el: 'spore', ex: 30, vis: 'spore', col: 0x6affc8, kb: 25, snd: 'spore', trail: 1 },
    special: { n: 'Plant Spore Tower', k: 'aoe', w: .7, a: .2, r: .5, st: 20, en: 30, at: 'aim', rng: 240, rad: 46, dmg: 50, el: 'spore', kb: 50, tele: true, col: 0x6affc8, snd: 'spore', fire: m => MON.mycelarch.plant(m, m.teleP) },
    ult: { n: 'THE GREAT BLOOM', k: 'fn', w: 1.3, a: .5, r: 1, st: 20, en: 100, tele: true, rad: 115, col: 0x6affc8, armor: true, mv: 0, fire: m => { const pts = [m.pos.clone()].concat(m.S.tw.map(o => o.p)); for (const p of pts) { FX.ring(p, 8, 115, .7, 0x6affc8); FX.puff(_v1.copy(p).setY(p.y + 30), 0x6affc8, 40, 60, 60, 2); FX.puff(_v1, 0x8a9a5a, 14, 60, 30, 2.4, false); FX.shake(.5, p); areaDamage(p, 115, 140 * m.out, 'spore', m, { kb: 80, each: t => { t.slow(4, .55); t.burnT = 4; t.burnD = 10; } }); G.world.hit(_v4.set(p.x, p.y + 20, p.z), 90, 120, m); } Aud.play('explode', .8, m.pos); Aud.play('spore', 1, m.pos); m.hp = Math.min(m.hpMax, m.hp + 130); } }
  },
  def: { dr: .35, immov: true, mv: 0, cost: 4, heal: 11 },
  dodge: { sp: 74, dur: .36, inv: .18, st: 24 },
  mv: { n: 'Mycelial Step', k: 'fn', st: 18, cd: 2.5, on: m => { const S = m.S; if (!S.tw.length) { MON.mycelarch.plant(m, m.pos.clone()); return true; } let best = null, bd = 1e9; for (const o of S.tw) { const d = o.p.distanceTo(m.aim) + (o.p.distanceTo(m.pos) < 30 ? 9999 : 0); if (d < bd) { bd = d; best = o; } } FX.puff(m.center, 0x6affc8, 26, 30, 40, 1); FX.dust(m.pos, 30, 8); const old = m.pos.clone(); m.pos.set(best.p.x, m.pos.y, best.p.z); best.p.copy(old); best.me.position.copy(old); best.t = 0; m.invuln = .4; m.legs.legs.forEach(L => L.init = false); FX.puff(m.center, 0x6affc8, 26, 30, 40, 1); FX.dust(m.pos, 30, 8); Aud.play('spore', 1, m.pos); return true; } }
};

/* ============ 17. HALBERD — axe-beaked runner ============ */
MON.halberd = {
  name: 'HALBERD', title: 'The Headsman', desc: 'A flightless runner with an axe-shaped beak and blade-like legs. The fastest attacker alive.', weakTxt: 'Fragile', stat: [6, 10, 2, 4],
  hp: 760, speed: 66, turn: 3.6, mass: .7, r: 20, ht: 78, armor: 1.12, poise: 65, col: 0x6a7480, glow: 0xff4a3a, stride: 34, breath: 2, muz: 'head', accel: 9, spark: 0xffe0d0, stamRegen: 30,
  ai: { near: 38, far: 170, aggr: 1, block: .2, dodge: .65, ranged: .2, mv: .5 },
  build(m) {
    const fe = P3(0x56606c), fe2 = P3(0x2a3038), steel = P3(0xc8d0d8), red = P3(0xc8281e);
    sculptMon(m, 1.22, S => {
      S.band = .8; S.disp = (x, y, z) => y > 24 && z < 12 ? .8 * ridge(x * .3, y * .3 + z * .2, z * .08, 2) - .4 : 0;
      S.bone('body', null, [0, 40, 0]); S.ell('body', [0, 41, -2], [10.5, 11.5, 17], 5, [-.2, 0, 0]); S.ell('body', [0, 45, 8], [8, 9, 9], 4);
      S.limb('nk', 'body', [[0, 47, 11], [0, 57, 17], [0, 65, 15], [0, 72, 18]], [5.2, 4, 3.4, 3.2], 3);
      S.bone('head', 'nk2', [0, 72, 18]); S.ell('head', [0, 73, 21], [4.3, 4.2, 5.6], 2);
      S.box('head', [0, 70, 33], [1.05, 8.5, 8], .7, 1.5); S.box('head', [0, 61.5, 37], [.9, 4.5, 3.5], .7, 1.5, [.5, 0, 0]); S.box('head', [0, 79, 36], [.9, 3, 4.5], .6, 1.5, [-.5, 0, 0]); S.box('head', [0, 79, 20], [.9, 5, 6], .6, 1.5, [.35, 0, 0]);
      for (let i = -2; i <= 2; i++) S.cap('body', [i * 3, 44, -17], [i * 8, 50 + (2 - Math.abs(i)) * 5, -42], 2.6, .9, 2);
      for (const s of [-1, 1]) { const n = s < 0 ? 'L' : 'R';
        S.ell('body', [s * 10.5, 43, 0], [2.2, 7, 11], 3, [.3, 0, 0]); S.limb('lg' + n, 'body', [[s * 7, 33, -1], [s * 8.5, 18, -10], [s * 8.5, 2, 0]], [5.4, 2.8, 2], 3);
        S.box('lg' + n + '1', [s * 8.5, 10, -8.5], [.8, 8, 3.2], .6, 1.2, [-.55, 0, 0]);
        for (let i = -1; i <= 1; i++) S.cap('lg' + n + '1', [s * 8.5, 2, 0], [s * 8.5 + i * 4.5, 1.2, 9], 1.5, .5, 1); S.cap('lg' + n + '1', [s * 8.5, 2, 0], [s * 8.5, 1.4, -5], 1.3, .4, 1);
      }
      S.paint = (x, y, z, nx, ny, nz, o) => {
        if (z > 24.5 && y > 56 && Math.abs(x) < 3) { setc(o, steel, P3(0xffffff), sstep(35, 42, z)); o.rough = .12; o.glow = sstep(38.5, 41.5, z) * .5; return; }
        if (y > 74 && z < 27 && Math.abs(x) < 2.4) { setc(o, red, red, 0); o.glow = .5; o.rough = .5; return; }
        if (y < 26) { setc(o, P3(0x2a2a2e), steel, Math.abs(x) > 6.5 && y < 19 && y > 2.5 && z < -4.5 ? 1 : 0); o.rough = .25; return; }
        setc(o, fe2, fe, ridge(x * .3, y * .3 + z * .2, z * .08, 2) + ny * .2); if (z < -30) mixc(o, red, sstep(-30, -40, z)); o.rough = .6;
        if (hyp(Math.abs(x) - 3.6, y - 74, z - 23) < 1.3) { o.glow = 2.2; o.r = 1; o.g = .3; o.b = .2; }
      };
    }, { tex: 'fur', tri: .12, bump: .8, glow: 0xff4a3a, crack: 0xff6a4a, rim: 0x202a36, rough: .55, metal: .15 });
    hsB(m, 'body', 15, 1, '', [0, 1, 0]); hsB(m, 'nk1', 7, 1.25, 'neck', [0, 3, 0]); hsB(m, 'head', 7, 1.25, 'head', [0, 0, 6]);
    m.legs = new Legs(m, [{ hip: 'lgL0', knee: 'lgL1', tip: [-8.5, 0, 0], grp: 0, pole: [0, 0, -1] }, { hip: 'lgR0', knee: 'lgR1', tip: [8.5, 0, 0], grp: 1, pole: [0, 0, -1] }], { stepH: 9, stepT: .15, thresh: 12, lead: .1, vol: .5 });
  },
  anim(m, dt, A) {
    const b = m.bones, sw = A.sw, k = A.ak, neg = Math.min(sw, 0), posi = Math.max(sw, 0), t = A.t, g = Math.sin(A.ph * PI), run = A.mv;
    bodyFx(m, A, { bob: .4, lean: .22, pitch: .1, flinch: .14, death: 'side', dsink: .3 });
    let bx = .1 * run + A.br * .01, n0 = -.1 * run + Math.sin(t * 2) * .02, n1 = .15 * run, hx = .05 * run + Math.sin(t * 3.1) * .03, y = 40 + Math.abs(g) * 2.4 * run, by = 0;
    if (k === 'light') { n0 += neg * .3 + posi * .5; hx += neg * .5 + posi * .75; } else if (k === 'heavy') { n0 += neg * .6 + posi * .7; n1 += neg * .3 + posi * .35; hx += neg * .6 + posi * .95; bx += neg * .12 + posi * .25; y += -neg * 3; }
    else if (k === 'close') { bx += -.45 * (A.ap < 2 ? 1 : 1 - A.af); y += 5; } else if (k === 'ranged') { by = sw * 1.2; bx += .1; } else if (k === 'special' || k === 'ult') { bx += .35; n0 += .4 + neg * .3; hx += -.3 + posi * .7 + (A.ap === 1 ? Math.sin(t * 40) * .5 : 0); }
    if (A.def > .01) { n0 += A.def * -.35; hx += A.def * .5; by += A.def * .5; } n0 += A.stag * .6; hx += A.stag * .4; y -= A.stag * 8;
    b.body.position.y = y; b.body.rotation.set(bx, by, Math.cos(A.ph * PI) * .05 * run); b.nk0.rotation.set(n0, A.turn * .1, 0); b.nk1.rotation.set(n1 + n0 * .5, A.turn * .1, 0); b.nk2.rotation.x = -n0 * .4; b.head.rotation.set(hx, A.turn * .15, 0);
    if (k === 'close' && A.ap < 2) { const L = m.legs.legs[(Math.floor(t * 9) % 2)], f = m.fwd; L.ov = L.ov || new V3(); L.ov.set(m.pos.x + f.x * 24, m.pos.y + 26 + Math.sin(t * 28) * 8, m.pos.z + f.z * 24); L.ovOn = true; }
  },
  atk: {
    light: { n: 'Beak Chop', k: 'melee', w: .14, a: .09, r: .2, st: 6, dmg: 23, rng: 56, arc: .8, kb: 18, lunge: 70, h: 40 },
    heavy: { n: 'Headsman Cleave', k: 'melee', w: .5, a: .12, r: .5, st: 22, dmg: 78, rng: 62, arc: .8, kb: 70, heavy: true, slam: true, lunge: 90 },
    close: { n: 'Blade Kicks', k: 'melee', w: .18, a: .45, r: .34, st: 16, dmg: 15, hits: 4, rng: 52, arc: .9, kb: 14, pd: 14 },
    ranged: { n: 'Quill Darts', k: 'proj', w: .26, a: .1, r: .3, st: 11, dmg: 13, cnt: 3, spr: .1, fan: true, sp: 440, pr: 2.4, life: 2, vis: 'shard', col: 0xc8d0d8, kb: 6, pd: 6, snd: 'whoosh', muz: [0, 44, -10] },
    special: { n: 'Reaping Dash', k: 'melee', w: .34, a: .26, r: .5, st: 20, en: 35, dmg: 84, rng: 60, arc: 1.2, kb: 60, heavy: true, lunge: 330, armor: true, sw0: 'whooshBig', hits: 1, fire: m => { m.invuln = .26; FX.ribbon([m.center.clone(), m.center.clone().addScaledVector(m.fwd, 90)], 14, 0xffe0d0, .3); }, tick: (m, a) => { m.melee(a, 1); } },
    ult: { n: 'THOUSAND CUTS', k: 'fn', w: .7, a: 2.5, r: .7, st: 20, en: 100, turn: 4, mv: 0, armor: true, tick: (m, a, dt) => { m.S.ct = (m.S.ct || 0) - dt; m.invuln = .1; if (m.S.ct <= 0) { m.S.ct = .27; m.S.cn = (m.S.cn || 0) + 1; const tgt = G.mons.find(e => e.team !== m.team && !e.dead), aim = m.aim, ax = aim.x + (m.S.cn % 2 ? 46 : -46) * Math.cos(m.S.cn * 2.1), az = aim.z + (m.S.cn % 2 ? 46 : -46) * Math.sin(m.S.cn * 2.1), d = hyp(ax - m.pos.x, az - m.pos.z) || 1; m.kv.x = (ax - m.pos.x) / d * Math.min(420, d * 4.5); m.kv.z = (az - m.pos.z) / d * Math.min(420, d * 4.5); m.hitSet.clear(); const a0 = m.center.clone(); later(.12, () => { if (m.dead) return; FX.ribbon([a0, m.center.clone()], 9, 0xffe0d0, .3); Aud.play('whoosh', .8, m.pos); m.melee({ rng: 62, all: true, dmg: 31, pd: 20, kb: 12, reach: 110 }); }); } }, end: m => { m.S.cn = 0; m.kv.multiplyScalar(.1); } }
  },
  def: { dr: .5, parry: .32, mv: .5, cost: 5 },
  dodge: { sp: 175, dur: .22, inv: .28, st: 13, cd: .15 },
  mv: { n: 'Sprint', k: 'dash', fwd: true, steer: 2.6, sp: 152, dur: 1.2, st: 18, cd: 1.6, dmg: 24, pd: 20, kb: 40 }
};

/* ============ 18. LODESTAR — magnetic core in rings of scrap ============ */
MON.lodestar = {
  name: 'LODESTAR', title: 'The Iron Orbit', desc: 'A magnetic core orbited by rings of scrap metal. Pulls in vehicles and fires them back.', weakTxt: 'Weak when its rings are stripped', stat: [7, 5, 7, 8],
  hp: 1150, speed: 31, turn: 3, mass: 1.5, r: 38, ht: 46, hover: 40, armor: .9, poise: 115, col: 0x3a3a48, glow: 0xff3a8a, stride: 30, omni: true, muz: [0, 0, 0], grav: 70, deadAlt: 12, spark: 0xffc8a0,
  ai: { near: 52, far: 300, aggr: .6, block: .4, dodge: .25, ranged: .7, mv: .3 },
  onHit(m, h) { const S = m.S, n = Math.min(S.cnt, Math.ceil(h.dmg / 9)); if (n > 0 && !h.silent) { S.cnt -= n; FX.debris(h.point || m.center, 4, Math.min(6, n), 0x8a7a6a, 60); if (Math.random() < .5) Aud.play('metal', .5, m.pos); } return 1 + .65 * (1 - S.cnt / S.N); },
  build(m) {
    const S = m.S, N = S.N = 156; m.U = monUniforms({ tex: 'metal', tri: .09, bump: 1, glow: 0xff3a8a, crack: 0x5ad0ff, rim: 0x202838 });
    const body = m.body = new T.Group(); m.root.add(body);
    const cg = sculptGeo(1.35, s => { s.ell('r', [0, 0, 0], [16, 17.5, 16], 0); s.ell('r', [0, 15, 0], [8, 6, 8], 4); s.ell('r', [0, -15, 0], [8, 6, 8], 4); }, (x, y, z, nx, ny, nz, o) => { const f = ridge(x * .11, y * .11, z * .11, 3), fis = sat((f - .78) * 9); setc(o, P3(0x1c1c24), P3(0x4a4a56), fbm(x * .2, y * .2, z * .2, 2)); o.glow = fis * 1.6; if (fis > .2) setc(o, P3(0xff3a8a), P3(0x5ad0ff), sstep(-10, 10, y)); if (y > 16) mixc(o, P3(0xd83a3a), .8); if (y < -16) mixc(o, P3(0x3a6ad8), .8); o.rough = .35; }, (x, y, z) => -2.2 * sat((ridge(x * .11, y * .11, z * .11, 3) - .74) * 6), 2.4);
    S.core = new T.Mesh(cg, monMat(m.U, { rough: .35, metal: .7, env: 1.4 })); S.core.castShadow = true; S.core.frustumCulled = false; body.add(S.core);
    S.im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: .5, metalness: .65, envMapIntensity: 1.2 }), N); S.im.instanceMatrix.setUsage(T.DynamicDrawUsage); S.im.frustumCulled = false; S.im.castShadow = true; body.add(S.im);
    const cols = [0x8a8f96, 0x6a5a4a, 0x9a4a2a, 0xc9a227, 0x4a5560, 0x8f1f1f, 0x2b3b5a], r = mulberry(21); S.pc = [];
    for (let i = 0; i < N; i++) { const ring = i % 3, kind = r(); S.pc.push({ ring, a: r() * TAU, dr: (r() - .5) * 7, dy: (r() - .5) * 5, s: kind < .3 ? [9 + r() * 6, 1.6, 2] : kind < .6 ? [5.5, 2.6, 3.2] : kind < .85 ? [5, .8, 5 + r() * 3] : [3, 3, 3], rx: r() * 6, ry: r() * 6, sp: 1 + r() * 2 }); S.im.setColorAt(i, _c1.set(cols[(r() * cols.length) | 0])); }
    S.cnt = N; S.tilt = [new T.Quaternion().setFromEuler(new T.Euler(.38, 0, .1)), new T.Quaternion().setFromEuler(new T.Euler(-.2, 0, -.55)), new T.Quaternion().setFromEuler(new T.Euler(-.3, 0, .4))]; S.rad = [35, 46, 57]; S.spd = [1.15, -.85, .62]; S.ang = [0, 0, 0];
    m.hs.push({ b: body, o: new V3(), r: 20, mul: 1.1, tag: 'core' }, { b: body, o: new V3(), r: 46, mul: .62, tag: 'ring' });
  },
  up(m, dt) { const S = m.S; if (!m.dead) S.cnt = Math.min(S.N, S.cnt + dt * 1.3); m.hs[1].off = S.cnt < 50; m.weakT = S.cnt < 12 ? Math.max(m.weakT, .2) : m.weakT; },
  anim(m, dt, A) {
    const S = m.S, t = A.t, sw = A.sw, k = A.ak, neg = Math.min(sw, 0), posi = Math.max(sw, 0), cnt = Math.floor(S.cnt);
    bodyFx(m, A, { bob: 2, lean: .15, pitch: .1, flinch: .1, death: 'sink', dsink: .3 }); S.core.rotation.y = t * .5; S.core.rotation.x = Math.sin(t * .7) * .2; S.core.scale.setScalar(1 + Math.sin(t * 3) * .02 + (A.glow - 1) * .06);
    let rs = [1, 1, 1], fwdPull = 0, flat = 0, spdK = 1 + (A.glow - 1) * 1.2 + (k === 'special' && A.ap > 0 ? 3 : 0);
    if (k === 'light') { rs[0] = 1 + posi * .55 + neg * .15; fwdPull = posi * 18; } else if (k === 'heavy') { flat = -neg; fwdPull = neg * 14 + posi * 44; rs = [1 - posi * .3, 1 - posi * .45, 1 - posi * .55]; }
    else if (k === 'close') { const e = 1 + neg * .35 + posi * .8; rs = [e, e, e]; } else if (k === 'ult') { const e = A.ap === 0 ? 1 + neg * .4 : 2; rs = [e, e, e]; } else if (k === 'ranged') fwdPull = neg * 8;
    if (A.def > .01) { const e = 1 - A.def * .25; rs = [e, e, e]; spdK += A.def * 3; }
    const dead = easeIn(A.dead);
    for (let j = 0; j < 3; j++) S.ang[j] += S.spd[j] * spdK * dt * (1 - dead);
    for (let i = 0; i < S.N; i++) {
      if (i >= cnt) { S.im.setMatrixAt(i, _m1.makeScale(0, 0, 0)); continue; } const p = S.pc[i], a = p.a + S.ang[p.ring], rr = (S.rad[p.ring] + p.dr) * rs[p.ring];
      _v1.set(Math.cos(a) * rr, p.dy, Math.sin(a) * rr); _q2.copy(S.tilt[p.ring]); if (flat > 0) _q2.slerp(_q1.setFromEuler(_e1.set(PI / 2, 0, 0)), flat * .8); _v1.applyQuaternion(_q2); _v1.z += fwdPull; _v1.y -= dead * (40 + p.dy * 3);
      if (dead > 0) _v1.multiplyScalar(1 + dead * .4); _q1.setFromEuler(_e1.set(p.rx + t * p.sp * .4, p.ry + a, 0)); S.im.setMatrixAt(i, _m1.compose(_v1, _q1, _v2.set(p.s[0], p.s[1], p.s[2])));
    }
    S.im.instanceMatrix.needsUpdate = true;
    if (Math.random() < .08 && !m.dead && cnt > 10) { const p = S.pc[(Math.random() * cnt) | 0]; _v1.set(Math.cos(p.a + S.ang[p.ring]) * S.rad[p.ring], 0, Math.sin(p.a + S.ang[p.ring]) * S.rad[p.ring]).applyQuaternion(S.tilt[p.ring]).applyMatrix4(m.body.matrixWorld); FX.bolt(m.center.clone(), _v1.clone(), 0xff7ab8, 1.6, .12, 0); }
  },
  atk: {
    light: { n: 'Ring Lash', k: 'melee', w: .26, a: .12, r: .34, st: 9, dmg: 28, rng: 76, arc: 1.2, kb: 35, sky: true },
    heavy: { n: 'Scrap Hammer', k: 'melee', w: .78, a: .16, r: .66, st: 24, dmg: 88, rng: 84, arc: .9, kb: 85, heavy: true, slam: true, sky: true, snd: 'metal' },
    close: { n: 'Polarity Pulse', k: 'aoe', w: .36, a: .15, r: .5, st: 18, rad: 72, dmg: 40, kb: 150, col: 0xff3a8a, snd: 'zap', el: 'lightning' },
    ranged: { n: 'Railshot', k: 'proj', w: .46, a: .1, r: .42, st: 14, dmg: 50, sp: 440, pr: 5, vs: 1.6, life: 3, el: 'explosive', ex: 22, vis: 'car', col: 0x8f6a3a, kb: 55, snd: 'shot', trail: 2, heavy: true, can: m => true, start: m => { m.S.shotK = m.S.cnt >= 6 ? 1 : .45; m.S.cnt = Math.max(0, m.S.cnt - 6); }, fire: (m) => { Aud.play('metal', .6, m.pos); FX.bolt(m.center.clone(), m.center.clone().addScaledVector(m.aimDir(m.center, new V3()), 60), 0xff7ab8, 3, .15, 0); } },
    special: { n: 'Salvage Storm', k: 'aoe', w: .8, a: .3, r: .5, st: 20, en: 30, rad: 135, dmg: 50, kb: 0, tele: true, col: 0xff3a8a, snd: 'metal', sd: 1.6, each: (m, t) => { const d = hyp(m.pos.x - t.pos.x, m.pos.z - t.pos.z) || 1; t.kv.x += (m.pos.x - t.pos.x) / d * 150 / t.def.mass; t.kv.z += (m.pos.z - t.pos.z) / d * 150 / t.def.mass; }, fire: m => { let got = 40; for (let i = 0; i < 8; i++) { const c = G.world.grabCar(m.pos, 260); if (!c) break; got += 9; FX.bolt(c.p, m.center.clone(), 0xff7ab8, 2, .3, 0); FX.debris(c.p, 3, 3, c.col, 40, 2); } m.S.cnt = Math.min(m.S.N, m.S.cnt + got); } },
    ult: { n: 'JUNKYARD NOVA', k: 'fn', w: 1.2, a: .5, r: 1, st: 20, en: 100, tele: true, rad: 150, col: 0xff3a8a, armor: true, mv: 0, fire: (m, a) => { const S = m.S, n = Math.max(14, Math.floor(S.cnt / 3)), from = m.center.clone(), d0 = m.aimDir(from, new V3(), a); Aud.play('explode', 1, m.pos); Aud.play('metal', 1, m.pos); FX.ring(m.pos, 10, 150, .6, 0xff3a8a); FX.shake(.8); for (let i = 0; i < n; i++) { const d = i % 3 === 0 ? d0.clone().applyAxisAngle(_up, rnd(-.25, .25)).setY(d0.y + rnd(-.1, .1)) : new V3(Math.sin(i * 1.7), rnd(-.12, .12), Math.cos(i * 1.7)); Proj.spawn({ p: from.clone().addScaledVector(d, 30), v: d.normalize().multiplyScalar(rnd(280, 400)), r: 4.5, vs: 1.5, life: 2.2, dmg: 23 * m.out, pd: 12, kb: 30, el: 'explosive', ex: 16, vis: 'car', col: [0x8a8f96, 0x9a4a2a, 0xc9a227][i % 3], src: m, team: m.team, trail: 2 }); } S.cnt = 0; } }
  },
  def: { dr: .45, all: true, reflect: 'solid', mv: .3, cost: 9 },
  dodge: { sp: 112, dur: .3, inv: .22, st: 20, snd: 'zap' },
  mv: { n: 'Polarity Sling', k: 'leap', rng: 300, min: 60, dur: .55, h: 22, st: 22, cd: 2.4, rec: .1 }
};

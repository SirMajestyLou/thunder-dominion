// give any plain geometry the colour / fx attributes the monster material expects
function paintGeo(g, fn) { const P = g.attributes.position.array, N = g.attributes.normal.array, n = P.length / 3, C = new Float32Array(n * 3), F = new Float32Array(n * 2), o = { r: 1, g: 1, b: 1, glow: 0, rough: .5 }; for (let i = 0; i < n; i++) { o.r = o.g = o.b = .6; o.glow = 0; o.rough = .5; fn(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N[i * 3], N[i * 3 + 1], N[i * 3 + 2], o); C[i * 3] = o.r; C[i * 3 + 1] = o.g; C[i * 3 + 2] = o.b; F[i * 2] = o.glow; F[i * 2 + 1] = o.rough; } g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('aFx', new T.BufferAttribute(F, 2)); return g; }

/* ============ 5. COILGRAVE — hundred-legged armoured chain ============ */
MON.coilgrave = {
  name: 'COILGRAVE', title: 'The Grinding Chain', desc: 'A hundred-legged armoured chain that curls into a rolling wheel and burrows under the city.', weakTxt: 'Soft underside when flipped by a stagger', stat: [7, 7, 7, 5],
  hp: 1080, speed: 45, turn: 2.3, mass: 1.3, r: 26, ht: 30, reach: 85, armor: .8, poise: 95, stagMul: 1.75, stagT: 1.9, col: 0x2a2f24, glow: 0xc8ff4a, stride: 20, muz: (m, o) => o.copy(m.S.pts[0]).setY(m.S.pts[0].y + 8), spark: 0xd8ff8a,
  ai: { near: 44, far: 200, aggr: .85, block: .25, dodge: .4, ranged: .3, mv: .35 },
  build(m) {
    const S = m.S, N = S.N = 25, top = P3(0x1d2119), edge = P3(0x7a4a22), soft = P3(0xc9a184);
    m.U = monUniforms({ tex: 'chitin', tri: .1, bump: 1, glow: 0xc8ff4a, crack: 0xd0ff60, rim: 0x1a2410 });
    const paint = (x, y, z, nx, ny, nz, o) => { setc(o, soft, top, sstep(-.35, .15, ny)); mixc(o, edge, sstep(8, 13, Math.abs(x)) * .7 + sstep(.6, .9, Math.abs(nz)) * .3); o.rough = ny < -.2 ? .85 : .3; if (hyp(Math.abs(x) - 6, y - 10.5, z - 9) < 2.3) { o.glow = 2.2; o.r = .8; o.g = 1; o.b = .3; } };
    const segG = sculptGeo(1, s => { s.ell('r', [0, 6, 0], [9.5, 5.5, 5.4], 2); s.cap('r', [-6, 10.8, 0], [6, 10.8, 0], 2, 2, 2); for (const k of [-1, 1]) s.cap('r', [k * 8, 6, 0], [k * 15, 2.5, -1.5], 2.6, .5, 2); s.ell('r', [0, 2.2, 0], [7, 2.6, 4.4], 2); }, paint);
    const headG = sculptGeo(1, s => { s.ell('r', [0, 7, 2], [10.5, 7.5, 10], 3); s.ell('r', [0, 11, -2], [8, 5, 7], 3); for (const k of [-1, 1]) { s.chain('r', [[k * 6, 5, 9], [k * 12, 4.5, 20], [k * 5, 4, 30]], [3, 2.3, .5], 1.5); s.chain('r', [[k * 4, 13, 6], [k * 9, 24, 14], [k * 14, 29, 30]], [1.1, .8, .3], 1); s.cap('r', [k * 9, 8, -2], [k * 17, 5, -6], 2.4, .5, 2); } }, paint);
    const mat = monMat(m.U, { rough: .5, metal: .3, env: 1 });
    S.g = new T.Group(); G.scene.add(S.g);
    S.seg = new T.InstancedMesh(segG, mat, N); S.seg.frustumCulled = false; S.seg.castShadow = true; S.seg.instanceMatrix.setUsage(T.DynamicDrawUsage);
    S.head = new T.Mesh(headG, mat); S.head.castShadow = true; S.head.frustumCulled = false;
    const lg = paintGeo(tr(new T.ConeGeometry(1.1, 10, 5), 0, 5, 0), (x, y, z, nx, ny, nz, o) => { setc(o, edge, top, y / 10); o.rough = .4; });
    S.leg = new T.InstancedMesh(lg, mat, N * 4); S.leg.frustumCulled = false; S.leg.instanceMatrix.setUsage(T.DynamicDrawUsage); S.g.add(S.seg, S.head, S.leg);
    S.pts = []; const f = m.fwd.clone(); for (let i = 0; i <= N; i++) S.pts.push(new V3(m.pos.x - f.x * i * 9, m.pos.y + 6, m.pos.z - f.z * i * 9)); S.rp = S.pts.map(p => p.clone());
    S.wheel = 0; S.roll = 0; S.bur = 0; S.con = 0; S.hw = [0, 6, 12, 18, 24].map(() => new V3());
    S.hw.forEach((w, i) => m.hs.push({ w, r: i ? 11 : 13, mul: 1 })); m.body = new T.Group(); m.root.add(m.body);
  },
  up(m, dt) { const S = m.S, a = m.atk; S.wheel = damp(S.wheel, m.st === 'mv' || (a && m.ak === 'ult' && m.ph === 1) ? 1 : 0, 7, dt); S.bur = damp(S.bur, m.st === 'dodge' || (a && m.ak === 'special' && m.ph < 2) ? 1 : 0, 9, dt); if (S.conT > 0) { S.conT -= dt; if (S.conTgt && !S.conTgt.dead) { m.pos.x = damp(m.pos.x, S.conTgt.pos.x, 4, dt); m.pos.z = damp(m.pos.z, S.conTgt.pos.z, 4, dt); } } S.con = damp(S.con, S.conT > 0 ? 1 : 0, 6, dt); if ((S.bur > .3 || S.wheel > .5) && Math.random() < .6) FX.dust(m.pos, 16, 1); },
  anim(m, dt, A) {
    const S = m.S, N = S.N, P = S.pts, R = S.rp, sp = 9, f = m.fwd, fx = f.x, fz = f.z, sw = A.sw, k = A.ak, neg = Math.min(sw, 0), posi = Math.max(sw, 0), flip = Math.max(A.stag, easeIn(A.dead)), t = A.t;
    const rear = (k === 'light' || k === 'ranged' || k === 'close' ? -neg * 1.2 + posi * .2 : 0) + .25 + A.def * 0;
    P[0].set(m.pos.x, m.pos.y + m.alt + 6, m.pos.z);
    for (let i = 1; i <= N; i++) { const a = P[i - 1], b = P[i]; let dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz) || 1; b.x = a.x + dx / d * sp; b.z = a.z + dz / d * sp; b.y = damp(b.y, groundH(b.x, b.z) + 6 + (m.alt < 0 ? m.alt : 0), 12, dt); }
    const Rw = (N + 1) * sp / TAU; S.roll += hyp(m.vel.x + m.kv.x, m.vel.z + m.kv.z) * dt / Rw * (S.wheel > .3 ? 1 : 0);
    const whip = k === 'heavy' ? Math.sin(sat((sw + 1) / 2) * PI) : 0, tg = S.conTgt;
    for (let i = 0; i <= N; i++) {
      const r = R[i].copy(P[i]); if (i < 5) r.y += rear * (5 - i) * 4.2 * (1 - S.wheel);
      if (whip) { const u = Math.pow(i / N, 1.3) * 70 * whip * Math.sign(sw || 1); r.x += fz * u; r.z -= fx * u; }
      if (S.wheel > .01) { const th = -S.roll * 1 + i * TAU / (N + 1); _v1.set(m.pos.x + fx * Math.sin(th) * Rw, m.pos.y + m.alt + Rw + 5 - Math.cos(th) * Rw, m.pos.z + fz * Math.sin(th) * Rw); r.lerp(_v1, S.wheel); }
      if (A.def > .01) { const th = i * .62, rr = 7 + i * 1.25; _v1.set(m.pos.x + Math.sin(th) * rr, m.pos.y + 6 + (N - i) * .5, m.pos.z + Math.cos(th) * rr); r.lerp(_v1, A.def); }
      if (S.con > .01 && tg) { const th = i * .42 + t * 5, rr = tg.def.r * .8 + 6; _v1.set(tg.pos.x + Math.sin(th) * rr, tg.pos.y + tg.alt + 8 + i * 2.2, tg.pos.z + Math.cos(th) * rr); r.lerp(_v1, S.con); }
      r.y -= S.bur * 30 * (1 - S.wheel) + easeIn(A.dead) * 2;
    }
    const up = _v4;
    for (let i = 0; i <= N; i++) {
      const p = R[i], q = i ? R[i - 1] : _v1.set(R[0].x * 2 - R[1].x, R[0].y * 2 - R[1].y, R[0].z * 2 - R[1].z);
      if (!i) q.set(lerp(q.x, p.x + fx * 9, sat(1 - S.wheel - S.con)), lerp(q.y, p.y, .5), lerp(q.z, p.z + fz * 9, sat(1 - S.wheel - S.con)));
      up.set(0, 1, 0); if (S.wheel > .01) { _v3.set(p.x - m.pos.x, p.y - (m.pos.y + m.alt + Rw + 5), p.z - m.pos.z).normalize(); up.lerp(_v3, S.wheel).normalize(); }
      _m1.lookAt(q, p, up); _q1.setFromRotationMatrix(_m1); if (flip > .01) { _q2.setFromAxisAngle(_v3.set(0, 0, 1), flip * PI * (i % 2 ? 1 : .9)); _q1.multiply(_q2); }
      const sc = i > N - 6 ? .5 + (N - i) * .1 : 1;
      if (!i) { S.head.position.copy(p); S.head.quaternion.copy(_q1); }
      else { _m1.compose(p, _q1, _v3.set(sc, sc, 1)); S.seg.setMatrixAt(i - 1, _m1); const gph = A.ph * TAU * 1.5 + t * (flip ? 14 : 0); for (let j = 0; j < 4; j++) { const s = j < 2 ? -1 : 1, zz = j % 2 ? 2.6 : -2.6, swg = Math.sin(gph + i * .9 + j * 1.6) * (.25 + A.mv * .35 + flip * .5); _q2.setFromEuler(_e1.set(swg * .8, 0, s * -(1.95 + swg * .3 - S.wheel * .8))); _m2.compose(_v3.set(s * 8 * sc, 3.5, zz), _q2, _v2.set(sc, sc, sc)); _m2.premultiply(_m1); S.leg.setMatrixAt((i - 1) * 4 + j, _m2); } }
    }
    S.seg.instanceMatrix.needsUpdate = S.leg.instanceMatrix.needsUpdate = true;
    S.hw.forEach((w, i) => w.copy(R[i * 6]));
    if (S.bur > .5 && m.hs[0]) for (const h of m.hs) h.off = true; else for (const h of m.hs) h.off = false;
  },
  dispose(m) { disposeTree(m.S.g); },
  atk: {
    light: { n: 'Mandible Snip', k: 'melee', w: .2, a: .1, r: .28, st: 8, dmg: 28, rng: 56, arc: .9, kb: 25, lunge: 70 },
    heavy: { n: 'Tail Lash', k: 'aoe', w: .7, a: .2, r: .6, st: 24, rad: 82, dmg: 82, kb: 95, heavy: true, snd: 'whooshBig' },
    close: { n: 'Constrict', k: 'melee', w: .3, a: .12, r: .9, st: 18, dmg: 22, rng: 58, arc: 1, kb: 0, onHit: (m, t) => { pin(t, 1.7); m.S.conT = 1.7; m.S.conTgt = t; for (let i = 1; i <= 4; i++) later(i * .38, () => { if (!t.dead && !m.dead && m.S.conT > 0) { t.takeHit({ dmg: 10 * m.out, pd: 9, el: 'phys', src: m, point: t.center.clone() }); } }); }, end: m => { m.S.conT = Math.min(m.S.conT || 0, .2); } },
    ranged: { n: 'Acid Spit', k: 'proj', w: .4, a: .1, r: .4, st: 13, dmg: 42, sp: 210, g: 110, pr: 5, life: 5, rng: 560, el: 'phys', ex: 20, vis: 'spore', col: 0xc8ff4a, trail: 1, snd: 'squelch', kb: 20 },
    special: { n: 'Burrow Strike', k: 'leap', w: .5, a: .8, r: .6, st: 20, en: 35, rng: 330, rad: 58, h: -34, dmg: 104, kb: 90, up: 70, heavy: true, col: 0xc8ff4a, sw0: 'collapse', fire: m => { m.invuln = .8; }, land: (m, a, p) => { FX.debris(p, 12, 12, 0x5a4a3a, 80); } },
    ult: { n: 'GRINDING WHEEL', k: 'fn', w: .9, a: 3.4, r: .7, st: 20, en: 100, turn: 1.5, mv: 0, armor: true, tick: (m, a, dt) => { const f = m.fwd; m.kv.x = f.x * 125; m.kv.z = f.z * 125; m.S.gt = (m.S.gt || 0) - dt; if (m.S.gt <= 0) { m.S.gt = .36; m.hitSet.clear(); if (m.melee({ rng: 46, all: true, dmg: 36, pd: 30, kb: 70, heavy: true, kbDir: 'fwd', reach: 90 })) { FX.shake(.3); } } FX.shake(dt * .25, m.pos); if (Math.random() < .5) FX.sparks(m.pos, 0xffc060, 3, 60); }, end: m => m.kv.multiplyScalar(.2) }
  },
  def: { dr: .3, all: true, mv: 0, cost: 5 },
  dodge: { sp: 105, dur: .5, inv: .5, st: 24, snd: 'collapse', cd: .8 },
  mv: { n: 'Wheel Roll', k: 'dash', fwd: true, steer: 1.5, sp: 108, dur: 1.5, w: .15, st: 24, cd: 2.6, dmg: 44, pd: 45, kb: 90, heavy: true, stopOnHit: true }
};
const _e1 = new T.Euler(), _m2 = new T.Matrix4();

/* ============ 6. PALE STRIDER — a bell on four tower-tall stilts ============ */
MON.palestrider = {
  name: 'PALE STRIDER', title: 'The Walking Toll', desc: 'A small bell-shaped body on four tower-tall stilts. Stomps and drops sonic tolls.', weakTxt: 'Falls if a leg breaks', stat: [7, 6, 4, 8],
  hp: 960, speed: 40, turn: 1.9, mass: 1, r: 34, ht: 150, armor: 1, poise: 130, col: 0xd8d2c0, glow: 0xffe9a8, stride: 60, breath: .7, muz: [0, 118, 0], weakMul: 1.5, camH: .9,
  ai: { near: 62, far: 300, aggr: .6, block: .2, dodge: .3, ranged: .65, mv: .3 },
  onHit(m, h) { if (h.tag === 'leg') { m.S.legDmg = (m.S.legDmg || 0) + h.dmg; if (m.S.legDmg > 620 && m.st !== 'stag') { m.S.legDmg = 0; later(0, () => { if (!m.dead) { m.stagger(2.6, true); m.weakT = 2.6; m.S.brk = (m.S.brk || 0) + 1; UI.pop(m, 'LEG BROKEN'); Aud.play('crack', 1, m.pos); } }); } } },
  build(m) {
    const bone = P3(0xd8d2c0), bone2 = P3(0x8f9a86), dark = P3(0x15140f);
    const legs = [[-1, 1, 'FL'], [1, 1, 'FR'], [-1, -1, 'BL'], [1, -1, 'BR']];
    sculptMon(m, 1.45, S => {
      S.band = .8; S.disp = (x, y, z) => y > 100 && y < 150 ? .5 * fbm(x * .2, y * .08, z * .2, 3) - .25 : 0;
      S.bone('bell', null, [0, 132, 0]); S.bone('clap', 'bell', [0, 126, 0]);
      S.ell('bell', [0, 139, 0], [12, 10, 12], 4); S.cap('bell', [0, 136, 0], [0, 119, 0], 11.5, 18, 4); S.ell('bell', [0, 115, 0], [15.5, 10, 15.5], 2, null, true);
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; S.ell('bell', [Math.sin(a) * 18, 119, Math.cos(a) * 18], [3, 2.4, 3], 2); }
      S.cap('bell', [0, 148, 0], [0, 154, 0], 3, 2.2, 2); S.ell('bell', [0, 157, 0], [4.5, 4.5, 1.6], 1);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .5; S.ell('bell', [Math.sin(a) * 12.6, 134, Math.cos(a) * 12.6], [1.6, 4, 1.6], 1, null, true); }
      S.cap('clap', [0, 126, 0], [0, 111, 0], 1.6, 1.6, 0); S.ell('clap', [0, 108, 0], [4.6, 5.2, 4.6], 1.5);
      for (const [sx, sz, n] of legs) { S.limb('lg' + n, 'bell', [[sx * 9, 135, sz * 9], [sx * 31, 160, sz * 31], [sx * 37, 0, sz * 37]], [4.6, 4, 2.7], 3); S.ell('lg' + n + '0', [sx * 31, 160, sz * 31], [5.6, 5.6, 5.6], 2); S.cap('lg' + n + '1', [sx * 37, 5, sz * 37], [sx * 37, 0, sz * 37], 2.1, 3.6, 1); }
      S.paint = (x, y, z, nx, ny, nz, o) => {
        const st = fbm(x * .3, y * .04, z * .3, 3); setc(o, bone, bone2, sstep(.5, .75, st)); o.rough = .5;
        if (y > 100) { const r = hyp(x, z), a = Math.atan2(x, z); if (y < 141 && y > 128 && r < 13.5 && r > 10) { const k = Math.abs(((a - .5) / (TAU / 6) % 1 + 1) % 1 - .5); if (k > .38) { setc(o, dark, dark, 0); o.glow = 1.3; } } if (y < 116 && hyp(x, y - 108, z) < 6) { o.glow = 1.6; setc(o, P3(0xffe9a8), P3(0xffffff), .3); } if (y < 121 && r < 15 && ny < -.2) mixc(o, dark, .8); }
        else mixc(o, dark, sstep(40, 0, y) * .6);
      };
    }, { tex: 'bone', tri: .09, bump: .8, glow: 0xffe9a8, crack: 0xffd27a, rim: 0x2a2a22, rough: .55 });
    hsB(m, 'bell', 18, 1, 'body', [0, 0, 0]);
    for (const [sx, sz, n] of legs) { hsB(m, 'lg' + n + '1', 9, .9, 'leg', [sx * 4.5, -118, sz * 4.5]); hsB(m, 'lg' + n + '1', 9, .9, 'leg', [sx * 2.5, -70, sz * 2.5]); }
    m.legs = new Legs(m, legs.map(([sx, sz, n], i) => ({ hip: 'lg' + n + '0', knee: 'lg' + n + '1', tip: [sx * 37, 0, sz * 37], grp: (i === 0 || i === 3) ? 0 : 1, pole: [sx, 1.6, sz] })), { stepH: 30, stepT: .42, thresh: 30, vol: .8 });
  },
  anim(m, dt, A) {
    const b = m.bones, sw = A.sw, k = A.ak, neg = Math.min(sw, 0), posi = Math.max(sw, 0), t = A.t, L = m.legs.legs, f = m.fwd;
    bodyFx(m, A, { bob: 1.2, lean: .03, flinch: .03, sag: 0, death: 'sink', dsink: 0, liftK: .1 });
    let y = 132 + A.def * 14 - A.stag * 96 - easeIn(A.dead) * 112 + Math.sin(A.ph * TAU) * 2 * A.mv, rx = A.fwd * .12, rz = A.stag * .5 + easeIn(A.dead) * .9;
    if (k === 'close') y -= (posi > 0 ? Math.sin(sat(sw) * PI) : 0) * 0 + (A.ap === 1 ? A.af : A.ap === 2 ? 1 - A.af : 0) * 84 - neg * 10;
    else if (k === 'heavy') { y += -neg * 8 - posi * 22; rx += neg * .2 + posi * .25; } else if (k === 'light') rx += posi * .2;
    else if (k === 'special' || k === 'ult' || k === 'ranged') { y += -neg * 12; rz += Math.sin(t * 16) * .06 * (A.ap === 1 ? 1 : -neg); }
    b.bell.position.y = y; b.bell.rotation.set(rx, 0, rz);
    m.S.cv = damp(m.S.cv || 0, 0, 2, dt); const ring = (A.ap === 1 && (k === 'close' || k === 'special' || k === 'ult' || k === 'ranged')) ? Math.sin(t * 17) * .9 : 0;
    b.clap.rotation.set(-A.fwd * .5 + Math.sin(t * 1.3) * .08 + ring - rx, 0, A.lean * .5 + Math.cos(t * 1.1) * .08 - rz);
    // stabbing legs override their plant
    if (k === 'light' || k === 'heavy') { const ids = k === 'light' ? [m.S.alt ? 0 : 1] : [0, 1]; for (const i of ids) { const g = L[i], hx = g.home.x - m.vel.x * .16, hz = g.home.z - m.vel.z * .16; g.ov = g.ov || new V3(); g.ov.set(hx + f.x * (22 + posi * 30), groundH(hx, hz) + (-neg * 60 + (1 - posi) * 0), hz + f.z * (22 + posi * 30)); g.ovOn = true; } }
    if (A.stag > .3 || A.dead > 0) { const i = (m.S.brk || 0) % 4; L[i].ov = L[i].ov || new V3(); L[i].ov.copy(L[i].cur).setY(L[i].cur.y + 30 * A.stag + 20); L[i].ovOn = true; }
  },
  atk: {
    light: { n: 'Stilt Stab', k: 'melee', w: .26, a: .1, r: .34, st: 9, dmg: 30, rng: 82, arc: .6, kb: 30, h: 20, reach: 60, start: m => m.S.alt = !m.S.alt, slam: false },
    heavy: { n: 'Twin Stomp', k: 'melee', w: .8, a: .14, r: .66, st: 24, dmg: 86, rng: 86, arc: .8, kb: 80, h: 20, reach: 70, heavy: true, slam: true, ring: true, col: 0xffe9a8 },
    close: { n: 'Toll Below', k: 'aoe', w: .42, a: .28, r: .6, st: 18, rad: 56, dmg: 56, el: 'sonic', kb: 80, col: 0xffe9a8, snd: 'bell' },
    ranged: { n: 'Sonic Toll', k: 'aoe', w: .7, a: .15, r: .45, st: 14, at: 'aim', rng: 500, rad: 38, dmg: 50, el: 'sonic', kb: 50, tele: true, col: 0xffe9a8, snd: 'bell', fire: m => { const p = m.teleP; for (let i = 0; i < 3; i++) later(i * .08, () => FX.ring(_v1.set(p.x, p.y + 40 - i * 18, p.z), 4, 30, .4, 0xffe9a8, .7)); } },
    special: { n: 'Cathedral Peal', k: 'aoe', w: .7, a: 1.2, r: .6, st: 20, en: 35, hits: 3, rad: 128, dmg: 37, el: 'sonic', kb: 65, tele: true, col: 0xffe9a8, snd: 'bell', armor: true },
    ult: { n: 'REQUIEM', k: 'fn', w: 1.3, a: 2.6, r: .8, st: 20, en: 100, at: 'aim', rng: 460, rad: 150, tele: true, col: 0xffe9a8, armor: true, mv: 0, fire: m => { const c = m.teleP.clone(); for (let i = 0; i < 8; i++) later(i * .3, () => { if (m.dead) return; const tgt = G.mons.find(e => e.team !== m.team && !e.dead && hyp(e.pos.x - c.x, e.pos.z - c.z) < 170), p = i % 2 && tgt ? tgt.pos.clone() : new V3(c.x + rnd(-110, 110), 0, c.z + rnd(-110, 110)); p.y = groundH(p.x, p.z); FX.tele(p, 58, .55, 0xffe9a8); later(.55, () => { Aud.play('bell', .9, p); FX.ring(p, 6, 58, .6, 0xffe9a8); FX.dust(p, 36, 8); FX.shake(.35, p); FX.crack(p, 36); areaDamage(p, 58, 58 * m.out, 'sonic', m, { kb: 60 }); G.world.hit(_v4.set(p.x, p.y + 15, p.z), 48, 80, m); }); }); } }
  },
  def: { dr: .5, all: true, mv: .2, cost: 5 },
  dodge: { sp: 128, dur: .3, inv: .22, st: 20 },
  mv: { n: 'Long Stride', k: 'dash', fwd: false, steer: 0, sp: 118, dur: 1.1, st: 20, cd: 2, over: true }
};

/* ============ 7. NIMBELLE — drifting curtain jelly ============ */
MON.nimbelle = {
  name: 'NIMBELLE', title: 'The Lumen Thief', desc: 'A floating translucent jelly trailing curtain tentacles. Drains energy from whatever it touches.', weakTxt: 'Low health', stat: [5, 6, 3, 7],
  hp: 720, speed: 39, turn: 3, mass: .6, r: 28, ht: 34, hover: 58, armor: 1, poise: 70, col: 0x9fd8ff, glow: 0xff8ae0, stride: 30, breath: 1.1, omni: true, muz: [0, 0, 0], grav: 40, deadAlt: 6, spark: 0xffb0f0, reachDown: true,
  ai: { near: 46, far: 240, aggr: .6, block: .3, dodge: .45, ranged: .55, mv: .15, kite: true },
  build(m) {
    const S = m.S; m.U = monUniforms({ tex: 'slime', tri: .06, bump: .3, glow: 0xff8ae0, crack: 0xffffff, rim: 0x6a9ad0 });
    const body = m.body = new T.Group(); m.root.add(body); const bell = S.bell = new T.Group(); body.add(bell);
    const pr = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI * .56; pr.push(new T.Vector2(Math.sin(a) * 30 + (i > 12 ? (i - 12) * 1.2 : 0), Math.cos(a) * 24 - 6 - (i > 12 ? (i - 12) * 2 : 0))); }
    const pal = P3(0xbfe6ff), rim = P3(0xff8ae0);
    const lg = paintGeo(new T.LatheGeometry(pr, 40), (x, y, z, nx, ny, nz, o) => { const r = hyp(x, z) / 30, a = Math.atan2(x, z); setc(o, pal, rim, sstep(.6, 1.05, r)); o.glow = .15 + sstep(.8, 1.05, r) * .9 + sat(1 - Math.abs(Math.sin(a * 8)) * 6) * .5 * r; o.rough = .2; });
    S.bm = new T.Mesh(lg, monMat(m.U, { transparent: true, opacity: .5, side: T.DoubleSide, rough: .15, env: 1.6, depthWrite: false, noBump: true })); S.bm.renderOrder = 3; S.bm.frustumCulled = false; bell.add(S.bm);
    const og = sculptGeo(1.3, s => { for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; s.ell('r', [Math.sin(a) * 10, 4, Math.cos(a) * 10], [7.5, 4.5, 7.5], 4); } s.ell('r', [0, 0, 0], [7, 8, 7], 4); s.cap('r', [0, -4, 0], [0, -16, 0], 5, 2.5, 3); }, (x, y, z, nx, ny, nz, o) => { setc(o, P3(0xff5ac8), P3(0xffd0f0), fbm(x * .2, y * .2, z * .2, 2)); o.glow = 1.1; o.rough = .3; });
    S.org = new T.Mesh(og, monMat(m.U, { rough: .3 })); S.org.frustumCulled = false; bell.add(S.org);
    // curtain tentacles + oral arms as waving ribbons
    S.rib = []; const mk = (n, rad, w, len, c0, c1, op) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + (rad < 10 ? .3 : 0), g = new T.PlaneGeometry(w, len, 2, 16); g.translate(0, -len / 2, 0); const P = g.attributes.position, C = new Float32Array(P.count * 3); for (let v = 0; v < P.count; v++) { const u = -P.getY(v) / len; C[v * 3] = lerp(c0[0], c1[0], u); C[v * 3 + 1] = lerp(c0[1], c1[1], u); C[v * 3 + 2] = lerp(c0[2], c1[2], u); } g.setAttribute('color', new T.BufferAttribute(C, 3)); const me = new T.Mesh(g, S.rmat || (S.rmat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: op, side: T.DoubleSide, depthWrite: false }))); me.position.set(Math.sin(a) * rad, rad < 10 ? -10 : -8, Math.cos(a) * rad); me.rotation.y = a; me.frustumCulled = false; me.renderOrder = 4; body.add(me); S.rib.push({ me, base: Float32Array.from(P.array), len, ph: i * 1.7, a, w: rad < 10 ? 1.6 : 1 }); } };
    mk(12, 25, 13, 66, P3(0x9fd8ff), P3(0xff7ad8), .42); mk(4, 6, 9, 46, P3(0xffb0e8), P3(0xffe8f8), .42);
    S.lag = new V3(); m.hs.push({ b: body, o: new V3(0, 4, 0), r: 27 });
  },
  dispose(m) { },
  anim(m, dt, A) {
    const S = m.S, t = A.t, sw = A.sw, k = A.ak, neg = Math.min(sw, 0), posi = Math.max(sw, 0), pulse = Math.sin(t * 2.4 + A.mv);
    bodyFx(m, A, { bob: 2.5, lean: .2, pitch: .15, flinch: .2, death: 'sink', dsink: .6 });
    const sq = pulse * (.06 + A.mv * .05) + neg * .12 - posi * .16 + A.def * .12; S.bell.scale.set(1 - sq, 1 + sq * 1.4 - easeIn(A.dead) * .5, 1 - sq); S.org.scale.setScalar(1 + Math.sin(t * 3.1) * .05 + (A.glow - 1) * .15);
    S.bm.material.opacity = .5 - A.def * .35 + A.weak * .2; m.body.rotation.y += (k === 'heavy' ? easeIO(sat((sw + 1) / 2)) * TAU : 0);
    S.lag.x = damp(S.lag.x, -(m.vel.x + m.kv.x) * .5, 3, dt); S.lag.z = damp(S.lag.z, -(m.vel.z + m.kv.z) * .5, 3, dt); const c = Math.cos(-m.yaw - m.body.rotation.y), s = Math.sin(-m.yaw - m.body.rotation.y), lx0 = S.lag.x * c + S.lag.z * s, lz0 = -S.lag.x * s + S.lag.z * c;
    const flare = (k === 'light' || k === 'close' || k === 'special' || k === 'ult') ? posi * 1.1 - neg * .3 : A.def * -.3, fa = Math.atan2(0, 1);
    for (const R of S.rib) { const P = R.me.geometry.attributes.position, a = P.array, b = R.base, ca = Math.cos(-R.a), sa = Math.sin(-R.a), lx = lx0 * ca + lz0 * sa, lz = -lx0 * sa + lz0 * ca; for (let v = 0; v < P.count; v++) { const u = -b[v * 3 + 1] / R.len, u2 = u * u; a[v * 3] = b[v * 3] + Math.sin(t * 2.1 - u * 5 + R.ph) * 3.5 * u * R.w + lx * u2; a[v * 3 + 2] = Math.cos(t * 1.7 - u * 4 + R.ph) * 4 * u * R.w + lz * u2 + flare * 34 * u * (1 - u * .4); a[v * 3 + 1] = b[v * 3 + 1] * (1 - Math.abs(flare) * .25 * u - easeIn(A.dead) * .3); } P.needsUpdate = true; }
  },
  atk: {
    light: { n: 'Tentacle Lash', k: 'melee', w: .22, a: .12, r: .3, st: 8, dmg: 24, rng: 64, arc: 1.3, kb: 20, sky: true, el: 'drain', onHit: (m, t) => { t.en = Math.max(0, t.en - 6); m.gain(6); } },
    heavy: { n: 'Curtain Sweep', k: 'aoe', w: .6, a: .2, r: .55, st: 22, rad: 74, dmg: 60, kb: 60, el: 'drain', snd: 'whooshBig', col: 0xff8ae0, each: (m, t) => t.slow(2, .6), noStruct: false, sd: .6 },
    close: { n: 'Embrace', k: 'melee', w: .3, a: .14, r: .7, st: 18, dmg: 30, rng: 52, arc: 1.4, kb: 0, sky: true, el: 'drain', onHit: (m, t) => { pin(t, 1.4); const d = Math.min(30, t.en); t.en -= d; m.gain(d); m.hp = Math.min(m.hpMax, m.hp + 38); Aud.play('drain', .9, m.pos); FX.puff(t.center, 0xff8ae0, 14, t.def.r * .5, 20, 1); } },
    ranged: { n: 'Sting Thread', k: 'beam', w: .32, a: .2, r: .34, st: 12, ticks: 2, dmg: 15, pd: 8, wd: 2.5, rng: 470, col: 0xff8ae0, el: 'drain', snd: 'zap', fire: m => { } , pBeam: true },
    special: { n: 'Lumen Drain', k: 'aoe', w: .7, a: .3, r: .5, st: 20, en: 35, rad: 105, dmg: 60, el: 'drain', kb: 10, tele: true, col: 0xff8ae0, snd: 'drain', sd: .4, each: (m, t) => { const d = Math.min(40, t.en); t.en -= d; t.stam = Math.max(0, t.stam - 30); m.hp = Math.min(m.hpMax, m.hp + 80); FX.bolt(t.center.clone(), m.center.clone(), 0xff8ae0, 3, .4, 0); } },
    ult: { n: 'AURORA BLOOM', k: 'aoe', w: 1.1, a: 3, r: .7, st: 20, en: 100, hits: 12, rad: 155, dmg: 17, pd: 6, el: 'drain', kb: 0, tele: true, col: 0xff8ae0, quiet: true, armor: true, sd: .3, each: (m, t) => { t.en = Math.max(0, t.en - 5); t.slow(.6, .6); m.hp = Math.min(m.hpMax, m.hp + 11); if (Math.random() < .5) FX.bolt(t.center.clone(), m.center.clone(), 0xff8ae0, 2.5, .25, 0); }, tick: (m, a, dt) => { if (Math.random() < .7) { const an = rnd(TAU), r = rnd(155); FX.glow.spawn(m.pos.x + Math.sin(an) * r, m.pos.y + rnd(60), m.pos.z + Math.cos(an) * r, 0, 20, 0, rnd(5, 12), 1, [1, .5, .6][(Math.random() * 3) | 0], [.5, .9, .6][(Math.random() * 3) | 0], 1, .8, 0, 0, 0); } if (Math.random() < .06) Aud.play('drain', .5, m.pos); } }
  },
  def: { dr: .15, all: true, mv: .5, cost: 14 },
  dodge: { sp: 125, dur: .3, inv: .3, st: 18 },
  mv: { n: 'Ascend', k: 'fly', alt: 140, drain: 16, st: 10, cd: 1 }
};

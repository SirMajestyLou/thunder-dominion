/* =====================================================================
   MONSTERS — shared authoring helpers, then the eighteen
   ===================================================================== */
const P3 = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const setc = (o, a, b, t) => { t = sat(t); o.r = a[0] + (b[0] - a[0]) * t; o.g = a[1] + (b[1] - a[1]) * t; o.b = a[2] + (b[2] - a[2]) * t; };
const mixc = (o, b, t) => { t = sat(t); o.r += (b[0] - o.r) * t; o.g += (b[1] - o.g) * t; o.b += (b[2] - o.b) * t; };
const Sched = { q: [], add(t, fn) { this.q.push({ t: G.t + t, fn }); }, run() { for (let i = this.q.length - 1; i >= 0; i--) if (this.q[i].t <= G.t) { const f = this.q[i].fn; this.q.splice(i, 1); f(); } }, clear() { this.q.length = 0; } };
const later = (t, fn) => Sched.add(t, fn);
// build a sculpted, skinned monster body. o: material + uniform options; o.mats[group] overrides
function sculptMon(m, cell, setup, o = {}) {
  const S = new Sculpt(cell); setup(S); m.U = monUniforms(o);
  const B = S.build(g => { const ov = (o.mats || {})[g]; if (!ov) return monMat(m.U, o); const U = ov.tex ? Object.assign({}, m.U, { uDet: { value: Tex.get(ov.tex) }, uTri: { value: ov.tri || m.U.uTri.value }, uBump: { value: ov.bump == null ? m.U.uBump.value : ov.bump } }) : m.U; return monMat(U, Object.assign({}, o, ov)); });
  m.root.add(B.root); m.body = B.root; m.bones = B.bones; m.skin = B.skin; m.pm = B.parts; return B;
}
const hsB = (m, bone, r, mul = 1, tag = '', o) => m.hs.push({ b: m.bones[bone], r, mul, tag, o: o ? new V3(...o) : null });
const part = (m, name, at, o = {}) => { if (m.pm[name]) m.parts.push(Object.assign({ mesh: m.pm[name], at }, o)); };
// whole-body reactions shared by every monster: flinch, stagger, lean, landing squash, death
function bodyFx(m, A, o = {}) {
  const b = m.body, c = Math.cos(m.yaw), s = Math.sin(m.yaw), fl = A.hit * A.hit * (o.flinch == null ? .1 : o.flinch), lx = A.hx * c - A.hz * s, lz = A.hx * s + A.hz * c, t = A.t;
  let rx = lz * fl + A.stag * (.1 + Math.sin(t * 9) * .035) + A.fwd * (o.pitch || 0), rz = -lx * fl - A.lean * (o.lean == null ? .08 : o.lean) + A.stag * Math.sin(t * 6.3) * .05, y = (o.bob || 0) * A.br - A.stag * (o.sag == null ? m.def.ht * .05 : o.sag) - A.land * m.def.ht * .07 + (m.legs ? m.legs.lift * (o.liftK == null ? .25 : o.liftK) : 0);
  if (A.dead > 0) { const e = easeIn(A.dead), mode = o.death || 'side'; if (mode === 'side') { rz += e * 1.4 * (o.dside || 1); y -= e * m.def.ht * (o.dsink == null ? .2 : o.dsink); } else if (mode === 'fwd') { rx += e * 1.35; y -= e * m.def.ht * (o.dsink == null ? .25 : o.dsink); } else if (mode === 'sink') { y -= e * m.def.ht * (o.dsink == null ? .5 : o.dsink); rz += e * .25; } }
  b.rotation.set(rx, 0, rz); b.position.y = y; b.scale.set(1 + A.land * .05, 1 - A.land * .08, 1 + A.land * .05);
}
// secondary motion along a bone chain (tails, necks, tentacles): travelling wave + inertia from turning
function sway(m, names, t, o) {
  const A = m.A, amp = o.amp || .1, f = o.f || 1.5, lag = o.lag || .6, ax = o.ax || 'y', tk = (o.turn == null ? .12 : o.turn) * -A.turn, base = o.base || 0, grow = o.grow || 0;
  for (let i = 0; i < names.length; i++) { const b = m.bones[names[i]]; if (!b) continue; const a = amp * (1 + grow * i); b.rotation[ax] = base + Math.sin(t * f - i * lag) * a + tk * (ax === 'y' ? 1 : 0); if (o.ax2) b.rotation[o.ax2] = (o.base2 || 0) + Math.cos(t * f * .7 - i * lag) * a * (o.amp2 || .5) + (o.ax2 === 'y' ? tk : 0); }
}
const names = (p, n) => Array.from({ length: n }, (_, i) => p + i);
// lightning called from the sky onto a point
function skyBolt(m, p, rad, dmg) {
  const a = new V3(p.x + rnd(-70, 70), p.y + 850, p.z + rnd(-70, 70)); FX.bolt(a, p, 0xbfe2ff, 8, .28, 4); G.world.flash = Math.max(G.world.flash, .55); Aud.play('thunder', .7, p); Aud.play('zap', .8, p);
  FX.ring(p, 4, rad, .4, 0x9fd4ff); FX.sparks(p, 0xcfe8ff, 16, 90); if (p.y < groundH(p.x, p.z) + 8) FX.crack(p, rad * .6); FX.shake(.3, p);
  areaDamage(p, rad, dmg * m.out, 'lightning', m, { kb: 30 }); G.world.hit(_v4.set(p.x, p.y + 15, p.z), rad * .8, dmg * 1.4, m); G.world.crush(p.x, p.z, rad * .7);
}
const pin = (t, s) => { t.pinT = Math.max(t.pinT, s); t.kv.set(0, 0, 0); };
// flat-shaded crystal prisms: list of {p,d,len,r,tip,n,c0,c1,glow}
function prisms(list) {
  const P = [], C = [], F = [], up = new V3(0, 1, 0), q = new T.Quaternion(), a = new V3(), b = new V3(), c = new V3(), d = new V3();
  const tri = (p0, p1, p2, c0, c1, c2, g0, g1, g2, rough) => { P.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z); C.push(...c0, ...c1, ...c2); F.push(g0, rough, g1, rough, g2, rough); };
  for (const o of list) {
    const n = o.n || 6, dir = new V3(...o.d).normalize(); q.setFromUnitVectors(up, dir); const base = new V3(...o.p), top = base.clone().addScaledVector(dir, o.len), apex = top.clone().addScaledVector(dir, o.tip == null ? o.r * 1.6 : o.tip), g = o.glow || 0, rough = o.rough == null ? .3 : o.rough, r1 = o.r1 == null ? o.r * .82 : o.r1, tw = o.tw || 0;
    for (let i = 0; i < n; i++) { const a0 = i / n * TAU + tw, a1 = (i + 1) / n * TAU + tw; a.set(Math.cos(a0) * o.r, 0, Math.sin(a0) * o.r).applyQuaternion(q).add(base); b.set(Math.cos(a1) * o.r, 0, Math.sin(a1) * o.r).applyQuaternion(q).add(base); c.set(Math.cos(a0) * r1, 0, Math.sin(a0) * r1).applyQuaternion(q).add(top); d.set(Math.cos(a1) * r1, 0, Math.sin(a1) * r1).applyQuaternion(q).add(top); tri(a, c, b, o.c0, o.c1, o.c0, 0, g * .6, 0, rough); tri(b, c, d, o.c0, o.c1, o.c1, 0, g * .6, g * .6, rough); tri(c, apex, d, o.c1, o.c2 || o.c1, o.c1, g * .6, g, g * .6, rough); if (o.cap) tri(a, b, base, o.c0, o.c0, o.c0, 0, 0, 0, rough); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aFx', new T.Float32BufferAttribute(F, 2)); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}

/* ============ 1. TEMPESTROX — six-limbed storm sovereign ============ */
MON.tempestrox = {
  name: 'TEMPESTROX', title: 'The Storm Sovereign', desc: 'Six-limbed storm beast with a thundercloud mane. Calls lightning down from the sky.', weakTxt: 'Weak while recharging after lightning', stat: [8, 7, 6, 8],
  hp: 1150, speed: 46, turn: 2.6, mass: 1.25, r: 30, ht: 92, armor: 1, poise: 110, col: 0x3f4d6b, glow: 0x9fd4ff, stride: 46, breath: 1.3, weakMul: 1.5, muz: 'head',
  ai: { near: 46, far: 250, aggr: .8, block: .25, dodge: .35, ranged: .5, mv: .25 },
  build(m) {
    const hide = P3(0x1a2236), belly = P3(0x5d6678), horn = P3(0xd9d2c0), cloud = P3(0x7d879c), cloudD = P3(0x222838);
    sculptMon(m, 1.55, S => {
      S.band = 1.2; S.disp = (x, y, z) => .9 * ridge(x * .09, y * .09, z * .09, 3) - .45;
      S.bone('hip', null, [0, 42, -22]); S.bone('spine', 'hip', [0, 46, -4]); S.bone('chest', 'spine', [0, 52, 14]); S.bone('neck0', 'chest', [0, 64, 24]); S.bone('neck1', 'neck0', [0, 74, 31]); S.bone('head', 'neck1', [0, 83, 38]); S.bone('jaw', 'head', [0, 80, 42]);
      S.ell('hip', [0, 42, -22], [14, 14, 19], 8); S.ell('spine', [0, 45, -3], [12.5, 13, 17], 8); S.ell('chest', [0, 55, 15], [17, 19, 15], 8); S.ell('chest', [0, 47, 20], [11, 9, 9], 5);
      S.cap('neck0', [0, 62, 22], [0, 74, 31], 11, 8.5, 6); S.cap('neck1', [0, 74, 31], [0, 84, 39], 8.5, 7, 5);
      S.ell('head', [0, 86, 43], [7.5, 7, 9.5], 4); S.cap('head', [0, 85, 48], [0, 82.5, 63], 5.2, 3, 4); S.cap('jaw', [0, 79.5, 45], [0, 77.5, 60], 3.6, 2, 1.5);
      for (const s of [-1, 1]) {
        const n = s < 0 ? 'L' : 'R';
        S.cap('head', [s * 6, 90, 45], [s * 3.4, 88, 55], 2.3, 1.4, 2); S.ell('head', [s * 6.4, 86.5, 50.5], [1.7, 1.5, 2.6], .8, null, true);
        for (let i = 0; i < 3; i++) S.cap(i < 2 ? 'head' : 'jaw', [s * (1.6 + i * 1.2), i < 2 ? 81.6 : 79.6, 61 - i * 4], [s * (1.6 + i * 1.2), i < 2 ? 78.6 : 82.4, 61.5 - i * 4], .75, .15, .4);
        // forelimbs (grasping)
        S.limb('arm' + n, 'chest', [[s * 16, 60, 21], [s * 24, 45, 31], [s * 19, 37, 46]], [6.4, 4.6, 3.4], 5);
        S.bone('hand' + n, 'arm' + n + '1', [s * 19, 37, 46]); S.ell('hand' + n, [s * 19, 36, 48], [3.8, 3, 4], 2);
        for (let i = -1; i <= 1; i++) { S.cap('hand' + n, [s * 19 + i * 2.6, 36, 50], [s * 19 + i * 4, 33, 57], 1.5, 1, 1.2); S.cap('hand' + n, [s * 19 + i * 4, 33, 57], [s * 19 + i * 3.6, 28, 59], 1, .15, .6); }
        // running legs
        S.limb('fl' + n, 'chest', [[s * 14, 45, 12], [s * 17, 24, 17], [s * 16, 2.5, 12]], [8.5, 5.4, 3.6], 6); S.ell('fl' + n + '1', [s * 16, 2.6, 14], [4.6, 3, 6], 2);
        S.limb('rl' + n, 'hip', [[s * 14, 43, -24], [s * 18, 24, -35], [s * 16, 2.5, -25]], [10, 6, 3.8], 6); S.ell('rl' + n + '1', [s * 16, 2.6, -23], [4.8, 3, 6.4], 2);
        S.cap('rl' + n + '1', [s * 18, 24, -35], [s * 18.5, 27, -41], 3, 1, 2);
        // branching horns (breakable)
        S.group('horn' + n, 'head');
        S.chain('head', [[s * 4.5, 91, 42], [s * 9, 100, 38], [s * 15, 108, 33], [s * 18, 118, 30]], [2.9, 2.3, 1.7, .5], 1.2);
        S.chain('head', [[s * 9, 100, 38], [s * 16, 103, 44], [s * 22, 110, 48]], [1.9, 1.4, .4], 1); S.chain('head', [[s * 15, 108, 33], [s * 22, 113, 28], [s * 28, 112, 24]], [1.5, 1.1, .35], 1); S.chain('head', [[s * 12, 104, 35.5], [s * 9, 112, 40], [s * 9, 119, 43]], [1.4, 1, .3], 1);
        S.group();
      }
      S.limb('tail', 'hip', [[0, 44, -38], [0, 46, -52], [0, 44, -66], [0, 39, -80], [0, 33, -93], [0, 30, -104]], [7.5, 5.4, 3.8, 2.6, 1.7, .6], 5);
      for (let i = 0; i < 5; i++) S.cap(i < 2 ? 'hip' : 'spine', [0, 56 - i * .5, -30 + i * 8], [0, 62 - i * .3, -33 + i * 8], 2.4, .5, 2.5);
      // thundercloud mane in three lagging masses
      const puff = (b, list) => { for (const p of list) S.ell(b, [p[0], p[1], p[2]], [p[3], p[3] * .82, p[3]], 4.5); };
      S.group('mane0', 'neck0'); puff('neck0', [[0, 80, 22, 10], [-9, 75, 22, 9], [9, 75, 22, 9], [-12, 66, 24, 8], [12, 66, 24, 8], [0, 71, 16, 10], [-6, 86, 26, 6.5], [6, 86, 26, 6.5], [0, 90, 31, 5.5]]);
      S.group('mane1', 'chest'); puff('chest', [[0, 70, 8, 11], [-13, 64, 12, 9], [13, 64, 12, 9], [-17, 56, 17, 7.5], [17, 56, 17, 7.5], [0, 66, 0, 9], [-9, 60, 26, 6], [9, 60, 26, 6]]);
      S.group('mane2', 'spine'); puff('spine', [[0, 61, -8, 8], [-6, 59, -15, 6.5], [6, 59, -15, 6.5], [0, 59, -21, 6]]); S.group();
      S.paint = (x, y, z, nx, ny, nz, o, g) => {
        if (g[0] === 'h') { setc(o, horn, P3(0x8fd0ff), sstep(104, 121, y)); o.glow = sstep(106, 120, y) * .9; o.rough = .35; return; }
        if (g[0] === 'm') { const n = fbm(x * .11, y * .11, z * .11, 3); setc(o, cloudD, cloud, n * 1.3 + ny * .35); o.glow = sstep(.55, .75, n) * .5; o.rough = .95; return; }
        setc(o, belly, hide, sstep(-.55, .25, ny) + (y > 60 ? .3 : 0)); const v = noise3(x * .16, y * .16, z * .16), vein = sat(1 - Math.abs(v - .5) * 60) * sstep(12, 30, y) * sstep(.2, -.3, ny - .5);
        o.glow = vein * .75 + (hyp(Math.abs(x) - 6.4, y - 86.5, z - 51) < 2.6 ? 1.6 : 0); if (y < 6) mixc(o, P3(0x15161c), .8); o.rough = .55;
      };
    }, { tex: 'scale', tri: .075, bump: .9, glow: 0x9fd4ff, crack: 0x7fc4ff, rim: 0x1d2a44, rough: .7, mats: { mane0: { tex: 'slime', rough: 1, bump: .2, tri: .05 }, mane1: { tex: 'slime', rough: 1, bump: .2, tri: .05 }, mane2: { tex: 'slime', rough: 1, bump: .2, tri: .05 }, hornL: { tex: 'bone', rough: .4 }, hornR: { tex: 'bone', rough: .4 } } });
    part(m, 'hornL', .55, { color: 0xd9d2c0, size: 7 }); part(m, 'hornR', .28, { color: 0xd9d2c0, size: 7 });
    hsB(m, 'chest', 21, 1, '', [0, 2, 0]); hsB(m, 'hip', 19); hsB(m, 'head', 11, 1.25, 'head', [0, 2, 8]); hsB(m, 'neck0', 11, 1, '', [0, 5, 3]);
    m.legs = new Legs(m, [{ hip: 'flL0', knee: 'flL1', tip: [-16, 0, 12], grp: 0, pole: [0, 0, -1] }, { hip: 'flR0', knee: 'flR1', tip: [16, 0, 12], grp: 1, pole: [0, 0, -1] }, { hip: 'rlL0', knee: 'rlL1', tip: [-16, 0, -25], grp: 1, pole: [0, .3, -1] }, { hip: 'rlR0', knee: 'rlR1', tip: [16, 0, -25], grp: 0, pole: [0, .3, -1] }], { stepH: 9, stepT: .3, thresh: 17 });
  },
  anim(m, dt, A) {
    const b = m.bones, t = A.t, sw = A.sw, k = A.ak, g = Math.sin(A.ph * PI), mv = A.mv;
    bodyFx(m, A, { bob: .7, lean: .12, pitch: .05, death: 'side' });
    b.hip.rotation.set(g * .05 * mv, Math.cos(A.ph * PI) * .07 * mv, 0); b.hip.position.y = 42 + Math.abs(g) * 1.6 * mv - A.def * 4; b.spine.rotation.set(-A.def * .1, -Math.cos(A.ph * PI) * .06 * mv, 0);
    let cx = A.br * .025 - mv * .1, nx = A.br * .03 + mv * .22, hx = -mv * .1, jaw = .03 + Math.max(0, A.br) * .03, aLx = .15 + A.br * .04, aRx = .15 - A.br * .04, aLz = 0, aRz = 0, eL = 0, eR = 0, ty = 0;
    if (k === 'light') { const s2 = m.S.alt ? 1 : -1; if (s2 > 0) { aRx = -1.0 * sw - .5; aRz = sw * .5; eR = -.5 - sw * .4; } else { aLx = -1.0 * sw - .5; aLz = -sw * .5; eL = -.5 - sw * .4; } ty = sw * .25 * s2; cx += -sw * .1; }
    else if (k === 'heavy') { cx += sw < 0 ? sw * .55 : sw * .35; aLx = aRx = sw < 0 ? sw * 2.2 : sw * .5 - .3; nx += sw < 0 ? .3 : -.1; jaw = .5; }
    else if (k === 'close') { aLx = aRx = -1.1 - sw * .25; aLz = -(sw + 1) * .35 + .3; aRz = (sw + 1) * .35 - .3; eL = eR = -.4 * (sw + 1); cx += .12 * sw; }
    else if (k === 'ranged' || k === 'special' || k === 'ult') { const up = k === 'ranged' ? .5 : .9; cx += sw < 0 ? sw * .3 * up : -.3 * up + A.af * .1; nx += sw < 0 ? sw * .7 * up : -.7 * up; hx += sw < 0 ? sw * .3 : -.3; jaw = .75; aLx = aRx = sw < 0 ? sw * 1.4 * up : -1.4 * up; aLz = -.6 * up; aRz = .6 * up; }
    if (A.def > .01) { aLx = lerp(aLx, -1.5, A.def); aRx = lerp(aRx, -1.5, A.def); aLz = lerp(aLz, .5, A.def); aRz = lerp(aRz, -.5, A.def); nx += A.def * .5; }
    if (A.stag > .01) { nx += A.stag * .7; jaw = lerp(jaw, .6, A.stag); aLx += A.stag * .5; aRx += A.stag * .5; }
    if (A.mvk > .01 && m.st === 'mv') { cx -= A.mvk * .3; aLx = aRx = -1.6 * A.mvk; }
    b.chest.rotation.set(cx, ty, 0); b.neck0.rotation.set(nx * .5, A.turn * .1, 0); b.neck1.rotation.set(nx * .5, A.turn * .1, 0); b.head.rotation.set(hx - nx * .6, A.turn * .12, 0); b.jaw.rotation.x = jaw;
    b.armL0.rotation.set(aLx, 0, aLz); b.armR0.rotation.set(aRx, 0, aRz); b.armL1.rotation.x = eL - .1; b.armR1.rotation.x = eR - .1; b.handL.rotation.x = -.2 + Math.max(0, sw) * .5; b.handR.rotation.x = -.2 + Math.max(0, sw) * .5;
    sway(m, names('tail', 5), t, { amp: .09 + mv * .08, f: 1.6 + mv * 3, lag: .7, turn: .2, ax: 'y', ax2: 'x', amp2: .5, base2: -.03 });
    for (let i = 0; i < 3; i++) { const p = m.pm['mane' + i]; if (!p) continue; const w = Math.sin(t * 1.3 + i * 1.7); p.scale.setScalar(1 + w * .025 + (A.glow - 1) * .03); p.rotation.set(-A.fwd * .12 + w * .02, -A.turn * .12, -A.lean * .15); }
    if (Math.random() < .03 + (A.glow - 1) * .2) { const p = m.pm['mane' + ((Math.random() * 3) | 0)]; if (p) { p.getWorldPosition(_v1); _v1.x += rnd(-14, 14); _v1.y += rnd(55, 85); _v1.z += rnd(-14, 14); FX.glow.spawn(_v1.x, _v1.y, _v1.z, 0, 0, 0, rnd(8, 16), .12, .7, .88, 1, .9, 0, 0, 0); } }
  },
  atk: {
    light: { n: 'Claw Rake', k: 'melee', w: .22, a: .12, r: .3, st: 9, dmg: 30, rng: 60, arc: 1.1, kb: 30, lunge: 60, start: m => m.S.alt = !m.S.alt },
    heavy: { n: 'Thunder Hooves', k: 'melee', w: .7, a: .16, r: .62, st: 24, dmg: 86, rng: 64, arc: .9, kb: 80, heavy: true, slam: true, ring: true, col: 0x9fd4ff, lunge: 40, fire: m => Aud.play('zap', .6, m.pos) },
    close: { n: 'Seize and Shock', k: 'melee', w: .34, a: .14, r: .5, st: 16, dmg: 36, rng: 56, arc: .8, kb: 0, pull: true, onHit: (m, t) => { pin(t, 1.3); for (let i = 1; i <= 3; i++) later(i * .3, () => { if (!t.dead && !m.dead) { FX.bolt(m.muzzle(null, new V3()), t.center.clone(), 0x9fd4ff, 3, .15, 1); t.takeHit({ dmg: 9 * m.out, pd: 6, el: 'lightning', src: m, point: t.center.clone(), silent: true }); Aud.play('zap', .4, t.pos); } }); } },
    ranged: { n: 'Skyfall', k: 'fn', w: .62, a: .1, r: .45, st: 14, cd: .4, tele: true, at: 'aim', rng: 520, rad: 30, col: 0x9fd4ff, weakAfter: 1.2, fire: m => skyBolt(m, m.teleP, 30, 54) },
    special: { n: 'Storm Ring', k: 'fn', w: .8, a: .7, r: .6, st: 20, en: 35, tele: true, rad: 100, col: 0x9fd4ff, weakAfter: 2.4, armor: true, fire: m => { for (let i = 0; i < 7; i++) later(i * .09, () => { if (m.dead) return; const a = i / 7 * TAU + m.yaw; const p = new V3(m.pos.x + Math.sin(a) * 62, 0, m.pos.z + Math.cos(a) * 62); p.y = groundH(p.x, p.z); skyBolt(m, p, 44, 44); }); } },
    ult: { n: 'DOMINION TEMPEST', k: 'fn', w: 1.3, a: 2.6, r: .9, st: 20, en: 100, tele: true, at: 'aim', rng: 420, rad: 135, col: 0x9fd4ff, weakAfter: 4, armor: true, turn: .1, mv: 0, fire: m => { const c = m.teleP.clone(); G.world.flash = 1; for (let i = 0; i < 13; i++) later(i * .2, () => { if (m.dead) return; const tgt = G.mons.find(e => e.team !== m.team && !e.dead && hyp(e.pos.x - c.x, e.pos.z - c.z) < 150); const p = i % 3 === 2 && tgt ? tgt.pos.clone() : new V3(c.x + rnd(-1, 1) * 115, 0, c.z + rnd(-1, 1) * 115); p.y = groundH(p.x, p.z); FX.tele(p, 38, .34, 0x9fd4ff); later(.34, () => skyBolt(m, p, 40, 44)); }); } }
  },
  def: { dr: .4, thorns: 8, mv: .3, cost: 6, tick: (m, dt) => { if (Math.random() < .3) FX.sparks(m.center, 0x9fd4ff, 1, 40, 1.5, 0); } },
  dodge: { sp: 120, dur: .3, inv: .24, st: 20 },
  mv: { n: 'Storm Leap', k: 'leap', rng: 270, min: 60, dur: .78, h: 60, w: .18, st: 22, cd: 2.2, rec: .3, land: { rad: 46, dmg: 46, kb: 60, el: 'lightning', col: 0x9fd4ff } }
};

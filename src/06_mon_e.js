/* ============ 11. OLD CAIRN — the slug that carries a ruined hill ============ */
MON.oldcairn = {
  name: 'OLD CAIRN', title: 'The Hill That Remembers', desc: 'A giant slug carrying a hill of ancient ruins. Launches boulders and leaves a slowing trail.', weakTxt: 'Slowest monster', stat: [8, 1, 10, 8],
  hp: 1500, speed: 15.5, turn: 1.05, mass: 2.6, r: 44, ht: 92, armor: .88, poise: 190, col: 0x5a5a3a, glow: 0xb8e86a, stride: 60, breath: .6, muz: [0, 70, 10], accel: 2.5, spark: 0xc8c0a0,
  ai: { near: 56, far: 380, aggr: .5, block: .45, dodge: .05, ranged: .8, mv: .12 },
  build(m) {
    const S0 = m.S, wet = P3(0x4a4a26), wet2 = P3(0x7a6a3a), foot = P3(0xb8a878), stone = P3(0x8a8880), moss = P3(0x4a6a2a);
    sculptMon(m, 1.95, S => {
      S.band = 2.2; S.disp = (x, y, z) => y > 30 && z < 34 ? 2.4 * ridge(x * .05, y * .05, z * .05, 3) - 1.2 : (y < 9 ? 1.4 * Math.sin(Math.atan2(x, z) * 26) * sat(hyp(x / 30, z / 60) - .6) : .5 * fbm(x * .1, y * .1, z * .1, 2) - .25);
      S.bone('mid', null, [0, 16, 0]); S.ell('mid', [0, 17, 0], [27, 17, 32], 8); S.ell('mid', [0, 5, -4], [32, 5.5, 54], 6);
      S.limb('hd', 'mid', [[0, 15, 22], [0, 17, 42], [0, 20, 58], [0, 21, 68]], [20, 15.5, 11.5, 8], 8);
      S.limb('tl', 'mid', [[0, 14, -22], [0, 11, -44], [0, 7, -62], [0, 4, -78]], [21, 15, 9, 3], 8);
      S.ell('mid', [0, 42, -6], [30, 30, 36], 9); S.ell('mid', [10, 60, -14], [14, 14, 16], 7); S.ell('mid', [-14, 52, 8], [13, 12, 14], 7);
      for (const s of [-1, 1]) { S.limb('ey' + (s < 0 ? 'L' : 'R'), 'hd2', [[s * 4.5, 27, 62], [s * 7, 38, 67], [s * 9, 48, 70], [s * 10, 56, 71]], [2.6, 2, 1.6, 1.5], 2); S.ell('ey' + (s < 0 ? 'L' : 'R') + '2', [s * 10, 58, 71.5], [3.4, 3.4, 3.4], 1); S.limb('fe' + (s < 0 ? 'L' : 'R'), 'hd2', [[s * 5, 17, 70], [s * 8, 14, 78], [s * 9, 11, 84]], [1.8, 1.3, .8], 1.5); }
      S.ell('hd2', [0, 15.5, 73], [5, 2.2, 3], 1, null, true);
      S.paint = (x, y, z, nx, ny, nz, o) => {
        if (y > 30 && z < 34) { const n = fbm(x * .06, y * .06, z * .06, 3); setc(o, stone, P3(0x55524c), n); mixc(o, moss, sstep(.25, .8, ny) * sstep(.35, .6, fbm(x * .1, 7, z * .1, 2)) * .9); o.rough = .95; return; }
        setc(o, wet, wet2, fbm(x * .07, y * .07, z * .07, 3) * 1.4 - .2); if (y < 9) mixc(o, foot, sstep(9, 3, y)); o.rough = .16; const sp = worley(x * .14, y * .14, z * .14)[0]; if (sp < .2 && y > 9) mixc(o, P3(0x2a2a14), .6);
        for (const s of [-1, 1]) if (hyp(x - s * 10, y - 58, z - 71.5) < 3.8) { o.glow = nz > .2 ? 1.6 : .3; setc(o, P3(0xb8e86a), P3(0x101008), nz > .75 ? 1 : 0); }
      };
    }, { tex: 'slime', tri: .05, bump: .8, glow: 0xb8e86a, crack: 0xc8f07a, rim: 0x2a2a14, rough: .5 });
    // ruins riding on the hill
    const U2 = Object.assign({}, m.U, { uDet: { value: Tex.get('rock') }, uTri: { value: .09 }, uBump: { value: 1.2 } }), rm = monMat(U2, { flat: true, rough: .95 }), st = 0x9a968c, st2 = 0x7d7a72;
    const fin = g => { const a = new Float32Array(g.attributes.position.count * 2); for (let i = 0; i < a.length; i += 2) { a[i] = 0; a[i + 1] = .9; } g.setAttribute('aFx', new T.BufferAttribute(a, 2)); return g; };
    const colm = (x, y, z, h, r, tx = 0, tz = 0) => { const g = new T.CylinderGeometry(r * .88, r, h, 7); g.translate(0, h / 2, 0); g.rotateX(tx); g.rotateZ(tz); g.translate(x, y, z); return g; };
    const bx = (x, y, z, w, h, d, ry = 0, rz = 0) => { const g = new T.BoxGeometry(w, h, d); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); return g; };
    const L = [[colm(-17, 58, 14, 24, 3.2), st], [colm(-6, 64, 17, 20, 3.2, 0, .08), st2], [colm(17, 62, 6, 13, 3.2, .1), st], [colm(22, 60, -12, 22, 3, -.1, -.12), st2], [bx(-11.5, 85, 15.5, 17, 4, 6, .26), st], [bx(4, 71, -30, 30, 14, 4, .2, .04), st2], [bx(16, 77, -30, 8, 9, 4, .2), st], [bx(-16, 62, -22, 11, 5, 9, .7, .5), st], [colm(4, 70, -2, 6, 5.5), st2], [bx(0, 68, 6, 16, 3, 12, .3), st], [bx(-2, 66, 9, 22, 3, 16, .3), st2], [colm(-24, 50, -8, 9, 2.8, .5, .3), st]];
    const rg = fin(mergeGeos(L)); const rme = new T.Mesh(rg, rm); rme.castShadow = true; rme.frustumCulled = false; rme.position.set(0, -16, 0); m.bones.mid.add(rme);
    const mkP = (g, at) => { const me = new T.Mesh(fin(mergeGeos(g)), rm); me.castShadow = true; me.frustumCulled = false; const c = new V3(); me.geometry.computeBoundingBox(); me.geometry.boundingBox.getCenter(c); me.geometry.translate(-c.x, -c.y, -c.z); me.position.set(c.x, c.y - 16, c.z); m.bones.mid.add(me); m.parts.push({ mesh: me, at, color: st, size: 8 }); };
    mkP([[colm(6, 71, -10, 30, 4.2, .04, -.05), st], [bx(6, 100, -10, 5, 5, 5, .78), st2], [new T.ConeGeometry(3.6, 8, 4).translate(5, 106.5, -10.5), st]], .7); mkP([[colm(-20, 54, -24, 22, 3.4), st], [colm(-6, 60, -32, 18, 3.4), st2], [bx(-13, 79.5, -28, 20, 4.5, 6.5, -.5), st]], .4); mkP([[bx(24, 56, 16, 6, 16, 12, .5, -.1), st2], [bx(28, 51, 6, 5, 9, 9, .2, -.2), st]], .2);
    hsB(m, 'mid', 34, .8, 'hill', [0, 30, -6]); hsB(m, 'mid', 26, 1, '', [0, 2, 0]); hsB(m, 'hd1', 15, 1.3, 'head', [0, 2, 8]); hsB(m, 'tl1', 13, 1, '', [0, 0, -4]);
    // slime trail (slows enemies)
    S0.g = new T.Group(); G.scene.add(S0.g); const cg = new T.CircleGeometry(1, 16); cg.rotateX(-PI / 2); S0.tm = new T.InstancedMesh(cg, new T.MeshStandardMaterial({ color: 0x6a8a2a, roughness: .05, metalness: .2, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), 26); S0.tm.frustumCulled = false; S0.tm.renderOrder = 2; S0.g.add(S0.tm); S0.trail = []; S0.ti = 0; S0.td = 0; for (let i = 0; i < 26; i++) { S0.trail.push({ x: 0, z: 0, t: 0 }); S0.tm.setMatrixAt(i, _m1.makeScale(0, 0, 0)); }
  },
  dispose(m) { disposeTree(m.S.g); },
  up(m, dt) {
    const S = m.S; S.td += hyp(m.vel.x, m.vel.z) * dt; if (S.td > 20) { S.td = 0; const p = S.trail[S.ti]; S.ti = (S.ti + 1) % 26; p.x = m.pos.x - m.fwd.x * 30; p.z = m.pos.z - m.fwd.z * 30; p.t = 13; }
    S.tk = (S.tk || 0) - dt; const chk = S.tk <= 0; if (chk) S.tk = .25;
    S.trail.forEach((p, i) => { if (p.t <= 0) return; p.t -= dt; const k = Math.min(1, p.t / 2) * 27; _m1.compose(_v1.set(p.x, groundH(p.x, p.z) + .7, p.z), _q1.identity(), _v2.set(k, 1, k)); S.tm.setMatrixAt(i, _m1); if (chk) for (const e of G.mons) if (e.team !== m.team && !e.dead && e.alt < 8 && hyp(e.pos.x - p.x, e.pos.z - p.z) < 27) e.slow(.5, .55); }); S.tm.instanceMatrix.needsUpdate = true;
  },
  anim(m, dt, A) {
    const b = m.bones, sw = A.sw, k = A.ak, neg = Math.min(sw, 0), posi = Math.max(sw, 0), t = A.t, w = Math.sin(t * 1.6 + A.ph * TAU);
    bodyFx(m, A, { bob: .6, lean: .02, flinch: .03, death: 'side', dside: .35, dsink: .12 });
    let h0 = -.05 + w * .02, h1 = w * .03, hy = A.turn * .12, lift = 0;
    if (k === 'light') { h0 += neg * .25 + posi * .12; h1 += neg * .3 + posi * .3; } else if (k === 'heavy') { h0 += neg * .7 + posi * .3; h1 += neg * .5 + posi * .35; lift = -neg * 10; }
    else if (k === 'ranged' || k === 'special' || k === 'ult') { h0 += neg * .3; h1 += neg * .25; lift = (A.ap === 1 ? Math.sin(A.af * PI) * 6 : 0); } else if (k === 'close') lift = Math.sin(sat((sw + 1) / 2) * PI) * 7;
    h0 += A.def * .5 - A.stag * .2; h1 += A.def * .55;
    b.mid.position.y = 16 + lift * .4 + Math.sin(t * 1.6) * .5 * A.mv; b.mid.rotation.x = -lift * .012; b.mid.scale.set(1 + w * .012 * A.mv, 1, 1 - w * .02 * A.mv);
    b.hd0.rotation.set(h0, hy, 0); b.hd1.rotation.set(h1, hy, 0); b.hd2.rotation.set(h1 * .6, hy, 0); b.hd0.scale.setScalar(1 - A.def * .25);
    sway(m, names('tl', 3), t, { amp: .05, f: 1.3, lag: .9, turn: .25 });
    for (const n of ['L', 'R']) { sway(m, names('ey' + n, 3), t + (n === 'L' ? 0 : 1.3), { amp: .1, f: 1.1, lag: .7, ax: 'x', ax2: 'z', amp2: .9, turn: 0, base: A.def * .8 + A.hit * .4 }); sway(m, names('fe' + n, 2), t * 1.4, { amp: .15, f: 2, lag: .8, ax: 'x', turn: 0 }); }
  },
  atk: {
    light: { n: 'Head Butt', k: 'melee', w: .36, a: .14, r: .42, st: 10, dmg: 36, rng: 86, arc: .8, kb: 45, lunge: 22 },
    heavy: { n: 'Body Press', k: 'melee', w: 1, a: .18, r: .8, st: 26, dmg: 108, rng: 90, arc: 1, kb: 95, heavy: true, slam: true, ring: true, col: 0xb8e86a, armor: true },
    close: { n: 'Ruin Shrug', k: 'aoe', w: .45, a: .2, r: .55, st: 18, rad: 78, dmg: 50, kb: 85, snd: 'collapse', fire: m => FX.debris(_v1.copy(m.pos).setY(m.pos.y + 60), 20, 16, 0x9a968c, 70) },
    ranged: { n: 'Boulder Launch', k: 'proj', w: .6, a: .1, r: .5, st: 14, dmg: 42, sp: 190, g: 100, pr: 7, life: 7, rng: 700, el: 'explosive', ex: 28, vis: 'rock', col: 0x8a8880, kb: 50, snd: 'whooshBig', heavy: true, trail: 2 },
    special: { n: 'Cairn Barrage', k: 'fn', w: .8, a: .9, r: .6, st: 20, en: 35, fire: (m, a) => { for (let i = 0; i < 5; i++) later(i * .16, () => { if (m.dead) return; const sv = m.aim.clone(); m.aim.x += rnd(-55, 55); m.aim.z += rnd(-55, 55); m.shoot(MON.oldcairn.atk.ranged, { dm: .6 }); m.aim.copy(sv); }); } },
    ult: { n: 'AVALANCHE OF AGES', k: 'fn', w: 1.4, a: 3, r: .8, st: 20, en: 100, at: 'aim', rng: 520, rad: 150, tele: true, col: 0xc8c0a0, armor: true, mv: 0, fire: m => { const c = m.teleP.clone(); for (let i = 0; i < 15; i++) later(i * .19, () => { if (m.dead) return; const tgt = G.mons.find(e => e.team !== m.team && !e.dead && hyp(e.pos.x - c.x, e.pos.z - c.z) < 170), p = i % 3 === 0 && tgt ? tgt.pos.clone() : new V3(c.x + rnd(-125, 125), 0, c.z + rnd(-125, 125)); p.y = groundH(p.x, p.z); FX.tele(p, 32, 1, 0xc8c0a0); Proj.spawn({ p: new V3(p.x + rnd(-30, 30), p.y + 420, p.z + rnd(-30, 30)), v: new V3(0, -420, 0), r: 9, life: 3, dmg: 32 * m.out, el: 'explosive', ex: 32, vis: 'rock', col: 0x8a8880, src: m, team: m.team, trail: 2, kb: 50, heavy: true }); }); } }
  },
  def: { dr: .2, all: true, immov: true, mv: 0, cost: 4, heal: 7 },
  dodge: { sp: 74, dur: .4, inv: .16, st: 24, snd: 'squelch' },
  mv: { n: 'Slime Surge', k: 'dash', fwd: true, steer: .8, sp: 74, dur: 1.4, w: .2, st: 26, cd: 3.5, dmg: 52, pd: 60, kb: 100, heavy: true, snd: 'squelch' }
};

/* ============ 12. BOGHAMMER — hammer-fisted toad ============ */
MON.boghammer = {
  name: 'BOGHAMMER', title: 'The Mire King', desc: 'A broad toad-like leaper with a huge throat sac and hammer-shaped fists. Crushing jumps and booming calls.', weakTxt: 'Long landing recovery', stat: [9, 5, 7, 5],
  hp: 1280, speed: 31, turn: 2.1, mass: 1.7, r: 38, ht: 62, armor: .95, poise: 130, col: 0x4a5a2a, glow: 0xffb84a, stride: 30, breath: 1.5, muz: [0, 22, 34], spark: 0xd8e08a, weakMul: 1.5,
  ai: { near: 50, far: 230, aggr: .8, block: .3, dodge: .25, ranged: .4, mv: .45 },
  build(m) {
    const top = P3(0x3a4a1e), top2 = P3(0x5a4a26), bel = P3(0xc8b86a), sacC = P3(0xe8a85a);
    sculptMon(m, 1.7, S => {
      S.band = 1.8; S.disp = (x, y, z) => 1.7 * sat(1 - worley(x * .1, y * .1, z * .1)[0] * 1.9) - .25;
      S.bone('body', null, [0, 26, 0]); S.bone('jaw', 'body', [0, 24, 10]); S.bone('sac', 'jaw', [0, 17, 22]);
      S.ell('body', [0, 28, -6], [30, 21, 30], 8); S.ell('body', [0, 34, 17], [25, 14, 18], 7); S.ell('jaw', [0, 22, 20], [23, 7, 17], 3); S.ell('sac', [0, 15, 23], [14, 10, 12], 4);
      for (const s of [-1, 1]) { const n = s < 0 ? 'L' : 'R';
        S.ell('body', [s * 14, 47, 17], [7.5, 7, 7.5], 4);
        S.limb('ar' + n, 'body', [[s * 25, 27, 16], [s * 40, 17, 26], [s * 36, 11, 42]], [8.5, 6.8, 5.6], 5); S.bone('hm' + n, 'ar' + n + '1', [s * 36, 11, 42]); S.box('hm' + n, [s * 36, 10, 49], [11.5, 6.8, 6.8], 2, 2.5); S.box('hm' + n, [s * 36, 10, 49], [4, 8, 8], 1.5, 1.5);
        S.limb('lg' + n, 'body', [[s * 23, 23, -18], [s * 43, 27, -4], [s * 40, 3, -20]], [14, 9.5, 6], 6); S.ell('lg' + n + '1', [s * 41, 2.6, -11], [9.5, 2.6, 14], 3);
        for (let i = -1; i <= 1; i++) S.cap('lg' + n + '1', [s * 41 + i * 5, 2.5, -2], [s * 41 + i * 9, 2, 9], 2.6, 1.6, 2);
      }
      for (let i = 0; i < 6; i++) S.ell('body', [(i % 2 ? 1 : -1) * (5 + i * 2.4), 47 - i * 1.4, -4 - i * 5], [3.6, 3, 3.6], 2);
      S.paint = (x, y, z, nx, ny, nz, o) => {
        const n = fbm(x * .06, y * .06, z * .06, 3); setc(o, bel, top, sstep(-.35, .15, ny + (y - 22) * .02)); if (ny > -.1) mixc(o, top2, sstep(.45, .65, n) * .8); o.rough = .32;
        if (hyp(x, y - 15, z - 23) < 15 && z > 16 && y < 22) { setc(o, sacC, P3(0xffd89a), n); o.glow = .35; o.rough = .2; }
        for (const s of [-1, 1]) { const d = hyp(x - s * 14, y - 47, z - 17); if (d < 8 && (nz > .25 || s * nx > .5)) { setc(o, P3(0xffb84a), P3(0xffb84a), 0); o.glow = 1.4; if (Math.abs(y - 47.5) < 1.2) { o.r = o.g = o.b = .01; o.glow = 0; } o.rough = .08; } }
        if (Math.abs(y - 26.5) < 1.1 && z > 6 && nz > -.2) mixc(o, P3(0x1a1208), .85);
        if (z > 42 && y < 20 && Math.abs(Math.abs(x) - 36) < 13) { setc(o, P3(0x6a6258), P3(0x3a362e), n); o.rough = .7; }
      };
    }, { tex: 'skin', tri: .07, bump: 1, glow: 0xffb84a, crack: 0xffc86a, rim: 0x1a2a10, rough: .5 });
    hsB(m, 'body', 28, 1, '', [0, 2, -4]); hsB(m, 'body', 16, 1.15, 'head', [0, 8, 18]); hsB(m, 'sac', 12, 1.3, 'sac', [0, -2, 2]);
    m.legs = new Legs(m, [{ hip: 'lgL0', knee: 'lgL1', tip: [-40, 0, -20], grp: 0, pole: [-1, .6, .4] }, { hip: 'lgR0', knee: 'lgR1', tip: [40, 0, -20], grp: 1, pole: [1, .6, .4] }], { stepH: 12, stepT: .32, thresh: 15 });
    m.S.sac = 0;
  },
  anim(m, dt, A) {
    const b = m.bones, sw = A.sw, k = A.ak, neg = Math.min(sw, 0), posi = Math.max(sw, 0), t = A.t, air = sat(m.alt / 30), g = Math.sin(A.ph * PI);
    bodyFx(m, A, { bob: .6, lean: .06, flinch: .09, death: 'side', dside: 1.1, dsink: .3, liftK: .5 });
    let bx = -.06 + A.br * .02, by = 0, jaw = .02, sac = .12 + Math.max(0, A.br) * .25, L = [.1 + g * .5 * A.mv, 0, 0], R = [.1 - g * .5 * A.mv, 0, 0], eL = 0, eR = 0, y = 26;
    if (k === 'light') { const r = m.S.alt; (r ? R : L)[0] = neg * 1.5 + posi * -.9 - .2; by = (r ? -1 : 1) * sw * .25; }
    else if (k === 'heavy') { L = R = [neg * 2.6 + posi * -.35, 0, 0]; bx += neg * .45 + posi * .4; y += -neg * 6; }
    else if (k === 'close') { jaw = .15 + (A.ap === 1 ? .7 : -neg * .5); bx += posi * .15; }
    else if (k === 'ranged' || k === 'special') { sac = -neg * 1.6 + (A.ap === 1 ? 1.6 * (1 - A.af) : 0); jaw = A.ap === 1 ? .55 : .05; bx += neg * .22 + posi * .1; }
    else if (k === 'ult') { y -= -neg * 9; bx += -neg * .1; L = R = [-.6 - air * 1.6, 0, 0]; }
    if (m.st === 'mv') { const w = m.def.mv.w, tt = m.mvT; if (tt < w) { y -= tt / w * 9; } bx -= air * .35 * Math.cos(sat((tt - w) / m.def.mv.dur) * PI); L = R = [-.4 - air * 1.8, 0, 0]; }
    if (A.def > .01) { sac = lerp(sac, 2, A.def); L = [lerp(L[0], -1.4, A.def), 0, .6 * A.def]; R = [lerp(R[0], -1.4, A.def), 0, -.6 * A.def]; }
    m.S.sac = damp(m.S.sac, sac, 12, dt); b.sac.scale.setScalar(1 + m.S.sac * .75); b.jaw.rotation.x = jaw; b.body.position.y = y - A.land * 4; b.body.rotation.set(bx + A.stag * .2, by, 0);
    b.arL0.rotation.set(...L); b.arR0.rotation.set(...R); b.arL1.rotation.x = eL - .15; b.arR1.rotation.x = eR - .15;
  },
  atk: {
    light: { n: 'Hammer Jab', k: 'melee', w: .26, a: .12, r: .34, st: 9, dmg: 32, rng: 66, arc: .9, kb: 40, lunge: 45, start: m => m.S.alt = !m.S.alt },
    heavy: { n: 'Bog Hammer', k: 'melee', w: .76, a: .15, r: .66, st: 25, dmg: 98, rng: 70, arc: .9, kb: 90, heavy: true, slam: true, ring: true, col: 0xd8e08a, lunge: 30 },
    close: { n: 'Tongue Lash', k: 'melee', w: .3, a: .18, r: .45, st: 16, dmg: 30, rng: 125, arc: .32, kb: 85, pull: true, h: 28, fire: m => { const a = m.muzzle(null, new V3()), b = a.clone().addScaledVector(m.fwd, 110); FX.ribbon([a, b], 5, 0xff8a9a, .2); Aud.play('squelch', .8, m.pos); } },
    ranged: { n: 'Booming Call', k: 'proj', w: .5, a: .1, r: .45, st: 14, dmg: 46, sp: 230, pr: 10, grow: 12, life: 2.2, el: 'sonic', kb: 70, vis: 'wave', col: 0xffd89a, fire: m => Aud.roar('boghammer', .6, m.pos) },
    special: { n: 'Quake Croak', k: 'aoe', w: .75, a: .25, r: .6, st: 20, en: 35, rad: 110, dmg: 86, el: 'sonic', kb: 100, tele: true, col: 0xffd89a, snd: 'sonic', roar: true, armor: true },
    ult: { n: 'CATACLYSM LEAP', k: 'leap', w: .9, a: 1.5, r: 1.7, st: 20, en: 100, rng: 520, rad: 135, h: 230, dmg: 265, kb: 150, up: 80, heavy: true, col: 0xffb84a, armor: true, weakAfter: 1.7, mv: 0, turn: 0, fire: m => { FX.dust(m.pos, 50, 14); Aud.play('whooshBig', 1, m.pos); m.invuln = 1.2; }, land: (m, a, p) => { FX.blast(p, 90, 0xd8c08a, true); G.world.hit(p, 110, 160, m); } }
  },
  def: { dr: .35, mv: .2, cost: 5, thorns: 6 },
  dodge: { sp: 112, dur: .34, inv: .22, st: 22 },
  mv: { n: 'Crushing Jump', k: 'leap', rng: 330, min: 70, dur: .95, h: 115, w: .28, st: 26, cd: 3, rec: 1.15, weakAfter: 1.15, land: { rad: 62, dmg: 96, kb: 100, up: 50, heavy: true, col: 0xd8e08a } }
};

/* ============ 13. TWINTUSK — shaggy two-trunked giant ============ */
MON.twintusk = {
  name: 'TWINTUSK', title: 'The Winter Ram', desc: 'A shaggy, sloping giant with two trunks and spiral tusks. Charges through anything and hurls the wreckage.', weakTxt: 'Cannot turn while charging', stat: [9, 6, 8, 5],
  hp: 1300, speed: 33, turn: 1.75, mass: 2.1, r: 36, ht: 96, armor: .9, poise: 150, col: 0x6a4428, glow: 0xffe2b0, stride: 44, breath: 1, muz: [0, 30, 66], spark: 0xf0e0c0,
  ai: { near: 52, far: 230, aggr: .85, block: .3, dodge: .12, ranged: .35, mv: .45 },
  build(m) {
    const fur = P3(0x4a2e1a), fur2 = P3(0x8a5a30), skin = P3(0x7a7268), ivory = P3(0xe8dcc0);
    sculptMon(m, 1.8, S => {
      S.band = 2.6; S.disp = (x, y, z) => z < 44 && y > 14 ? 2.6 * ridge(x * .22, y * .035, z * .22, 2) - 1.2 : .3 * Math.sin(y * 1.2 + z * 1.2);
      S.bone('hip', null, [0, 44, -26]); S.bone('chest', 'hip', [0, 58, 8]); S.bone('head', 'chest', [0, 50, 34]);
      S.ell('hip', [0, 45, -26], [17, 17, 21], 9); S.ell('chest', [0, 53, 12], [20, 21, 19], 9); S.ell('chest', [0, 68, 4], [19, 22, 22], 9); S.ell('chest', [0, 58, -10], [17, 19, 16], 9);
      S.ell('head', [0, 49, 38], [12.5, 13.5, 13], 6); S.ell('head', [0, 58, 36], [10, 6, 9], 5);
      for (const s of [-1, 1]) { const n = s < 0 ? 'L' : 'R';
        S.limb('tr' + n, 'head', [[s * 5.5, 43, 48], [s * 6.5, 33, 56], [s * 7.5, 21, 60], [s * 8, 11, 64], [s * 8, 5, 72]], [5.4, 4.5, 3.6, 2.8, 2], 3);
        S.limb('fl' + n, 'chest', [[s * 16, 47, 14], [s * 17, 24, 18], [s * 17, 3, 14]], [10.5, 7.8, 7], 6); S.limb('rl' + n, 'hip', [[s * 14, 39, -28], [s * 16, 20, -33], [s * 15, 3, -27]], [9.5, 6.8, 6], 6);
        S.ell('head', [s * 13, 54, 30], [2.5, 7, 6], 3, [0, 0, s * .4]); S.ell('head', [s * 9, 52, 49], [1.6, 1.4, 1.2], .6, null, true);
        for (let i = 0; i < 9; i++) { const z = 22 - i * 6.5, yb = 40 - i * .9; S.cap(i < 5 ? 'chest' : 'hip', [s * 19, yb, z], [s * 21, yb - 15 - (i % 3) * 3, z + 1], 3.6, .6, 2.5); }
        S.group('tusk' + n, 'head'); const pts = [], rad = []; for (let j = 0; j <= 9; j++) { const u = j / 9, hr = 3 * (1 - u * .6), ha = u * TAU * 1.6; pts.push([s * (9 + u * 15 + Math.cos(ha) * hr), 41 - Math.sin(u * PI) * 13 + u * 22 + Math.sin(ha) * hr, 45 + u * 34]); rad.push(4.4 * (1 - u) + .6); } S.chain('head', pts, rad, 1.2); S.group();
      }
      S.cap('hip', [0, 50, -44], [0, 34, -50], 3, 1.5, 3); S.ell('hip', [0, 30, -51], [3.4, 6, 3.4], 2);
      S.paint = (x, y, z, nx, ny, nz, o, g) => {
        if (g[0] === 't') { const k = Math.sin(z * 1.1 + Math.atan2(y - 40, Math.abs(x) - 12) * 2); setc(o, ivory, P3(0x8a7a5a), sstep(.5, .9, k)); o.rough = .3; o.glow = sstep(74, 80, z) * .5; return; }
        if (z > 46 && y < 46 && Math.abs(x) < 14) { setc(o, skin, P3(0x4a443c), sstep(.3, .8, Math.sin(y * 1.2 + z * 1.2) * .5 + .5)); o.rough = .6; return; }
        const n = ridge(x * .22, y * .035, z * .22, 2); setc(o, fur, fur2, n * 1.2 - .1 + (y > 70 ? .25 : 0)); if (y < 10) { setc(o, skin, skin, 0); } o.rough = .9;
        if (hyp(Math.abs(x) - 9, y - 52, z - 48.5) < 2) { o.glow = 1.6; o.r = 1; o.g = .8; o.b = .5; }
      };
    }, { tex: 'fur', tri: .09, bump: 1.2, glow: 0xffe2b0, crack: 0xff9a4a, rim: 0x2a1a0e, rough: .9, mats: { tuskL: { tex: 'bone', rough: .3, bump: .4 }, tuskR: { tex: 'bone', rough: .3, bump: .4 } } });
    part(m, 'tuskL', .3, { color: 0xe8dcc0, size: 8 });
    hsB(m, 'chest', 25, 1, '', [0, 2, 0]); hsB(m, 'hip', 19, 1, '', [0, 0, 0]); hsB(m, 'head', 14, 1.2, 'head', [0, 0, 6]);
    m.legs = new Legs(m, [{ hip: 'flL0', knee: 'flL1', tip: [-17, 0, 14], grp: 0, pole: [0, 0, 1] }, { hip: 'flR0', knee: 'flR1', tip: [17, 0, 14], grp: 1, pole: [0, 0, 1] }, { hip: 'rlL0', knee: 'rlL1', tip: [-15, 0, -27], grp: 1, pole: [0, .2, -1] }, { hip: 'rlR0', knee: 'rlR1', tip: [15, 0, -27], grp: 0, pole: [0, .2, -1] }], { stepH: 9, stepT: .36, thresh: 17, vol: 1.2 });
  },
  anim(m, dt, A) {
    const b = m.bones, sw = A.sw, k = A.ak, neg = Math.min(sw, 0), posi = Math.max(sw, 0), t = A.t, g = Math.sin(A.ph * PI), ch = m.st === 'mv' || (k === 'ult' && A.ap === 1) ? 1 : 0;
    bodyFx(m, A, { bob: .7, lean: .05, flinch: .06, death: 'side', dsink: .22 });
    let cx = A.br * .015, hx = .05 + g * .05 * A.mv, hy = A.turn * .15, tb = 0, ty = 0, hipY = 44 + Math.abs(g) * 1.4 * A.mv;
    if (k === 'light') { tb = neg * .9 + posi * -1.5; ty = sw * .5 * (m.S.alt ? 1 : -1); hx += posi * -.15; }
    else if (k === 'heavy') { hx += -neg * .6 + posi * -.75; cx += -neg * .06 + posi * -.16; tb = -.3; }
    else if (k === 'close') { tb = neg * -.3 + posi * -1.2; hx += posi * -.3; }
    else if (k === 'ranged') { tb = neg * -.9 + posi * -1.7; hx += neg * -.25 + posi * -.3; }
    else if (k === 'special') { cx += neg * .42 + posi * .12; hx += neg * .2; hipY += neg * 2; }
    else if (k === 'ult' && A.ap === 0) { hx += -neg * .5; cx += -neg * .08; }
    if (ch) { hx += .45; cx += .08; tb = -.5; } if (A.def > .01) { hx += A.def * .55; tb = lerp(tb, -.9, A.def); }
    b.hip.position.y = hipY - A.stag * 6; b.hip.rotation.set(-cx * .3, Math.cos(A.ph * PI) * .05 * A.mv, 0); b.chest.rotation.set(cx, -Math.cos(A.ph * PI) * .04 * A.mv, g * .03 * A.mv); b.head.rotation.set(hx + A.stag * .4, hy, Math.sin(t * .7) * .03);
    for (const [n, s] of [['L', -1], ['R', 1]]) sway(m, names('tr' + n, 4), t + s, { amp: .07 + A.mv * .05, f: 1.5, lag: .7, ax: 'x', ax2: 'z', amp2: .8, base: tb * .4 - .02, turn: 0, grow: .15 });
    if (k === 'light' || k === 'close') for (const n of ['L', 'R']) b['tr' + n + '0'].rotation.y = ty;
  },
  atk: {
    light: { n: 'Trunk Slap', k: 'melee', w: .26, a: .12, r: .34, st: 9, dmg: 30, rng: 78, arc: 1, kb: 40, lunge: 30, start: m => m.S.alt = !m.S.alt },
    heavy: { n: 'Tusk Gore', k: 'melee', w: .74, a: .15, r: .64, st: 25, dmg: 94, rng: 82, arc: .8, kb: 85, up: 85, heavy: true, lunge: 70 },
    close: { n: 'Trunk Hurl', k: 'melee', w: .34, a: .14, r: .7, st: 18, dmg: 30, rng: 76, arc: .8, kb: 0, pull: true, onHit: (m, t) => { pin(t, .7); later(.5, () => { if (t.dead || m.dead) return; const f = m.fwd; t.pinT = 0; t.kv.x = f.x * 190 / t.def.mass; t.kv.z = f.z * 190 / t.def.mass; t.vy = 50 / t.def.mass; t.takeHit({ dmg: 26 * m.out, pd: 40, el: 'phys', src: m, point: t.center.clone() }); Aud.play('whooshBig', .9, m.pos); }); } },
    ranged: { n: 'Hurl Debris', k: 'proj', w: .56, a: .1, r: .5, st: 14, dmg: 29, cnt: 2, spr: .12, sp: 230, g: 100, pr: 6, life: 6, rng: 620, el: 'explosive', ex: 22, vis: 'rock', col: 0x77726b, kb: 40, snd: 'whooshBig', trail: 2, muz: 'head', fire: m => FX.dust(_v1.copy(m.pos).addScaledVector(m.fwd, 60), 22, 6) },
    special: { n: 'Stampede Quake', k: 'aoe', w: .8, a: .2, r: .65, st: 22, en: 35, rad: 105, dmg: 70, kb: 100, up: 40, tele: true, col: 0xf0e0c0, heavy: true, armor: true, roar: true },
    ult: { n: 'UNSTOPPABLE', k: 'fn', w: 1.1, a: 3, r: .9, st: 20, en: 100, turn: .12, mv: 0, armor: true, tick: (m, a, dt) => { const f = m.fwd; m.kv.x = f.x * 125; m.kv.z = f.z * 125; m.S.gt = (m.S.gt || 0) - dt; if (m.S.gt <= 0) { m.S.gt = .7; m.hitSet.clear(); } if (m.melee({ rng: 58, all: true, dmg: 68, pd: 90, kb: 150, heavy: true, kbDir: 'fwd', up: 60 })) FX.shake(.6); FX.shake(dt * .3, m.pos); if (Math.random() < .5) FX.dust(m.pos, 26, 2); }, end: m => { m.kv.multiplyScalar(.2); const p = m.pos.clone().addScaledVector(m.fwd, 40); FX.ring(p, 8, 80, .5, 0xf0e0c0); FX.crack(p, 50); m.aoe({ rad: 80, dmg: 70, kb: 100, heavy: true }, p); Aud.play('hitHeavy', 1, p); } }
  },
  def: { dr: .35, parry: .28, mv: .2, cost: 5 },
  dodge: { sp: 88, dur: .36, inv: .18, st: 24 },
  mv: { n: 'Charge', k: 'dash', fwd: true, steer: 0, sp: 112, dur: 1.5, w: .3, st: 26, cd: 3, dmg: 50, pd: 80, kb: 130, heavy: true, stopOnHit: true, rec: .45, tick: m => { if (Math.random() < .5) FX.dust(m.pos, 22, 1); } }
};

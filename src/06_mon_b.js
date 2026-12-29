/* ============ 2. CINDERMAUL — four-armed basalt furnace ============ */
MON.cindermaul = {
  name: 'CINDERMAUL', title: 'The Basalt Furnace', desc: 'Squat four-armed basalt colossus with an open magma core. Throws molten shockwaves.', weakTxt: 'Slow to turn', stat: [9, 3, 9, 6],
  hp: 1500, speed: 27, turn: 1.15, mass: 2.2, r: 38, ht: 78, armor: .82, poise: 170, col: 0x2a2623, glow: 0xff6a1a, stride: 34, breath: .9, res: { fire: .4 }, weak: { water: 1.3 }, lavaHeal: true, muz: [0, 12, 44], spark: 0xff9a4a, accel: 3.5,
  ai: { near: 52, far: 210, aggr: .7, block: .4, dodge: .08, ranged: .45, mv: .2 },
  build(m) {
    const rock = P3(0x1e1b1a), rock2 = P3(0x3d342d), hot = P3(0xff8a2a), cells = (x, y, z) => worley(x * .08, y * .065, z * .08);
    sculptMon(m, 1.75, S => {
      S.band = 2.2; S.disp = (x, y, z) => { const w = cells(x, y, z); return -1.9 * sat(1 - w[1] * 5.5) + .9 * (hash3(Math.floor(w[0] * 7 + x * .02), 3, 1) - .5); };
      S.bone('torso', null, [0, 32, 0]); S.bone('head', 'torso', [0, 56, 6]);
      S.ell('torso', [0, 36, 0], [27, 25, 22], 8); S.ell('torso', [0, 54, -4], [33, 12, 19], 8); S.ell('torso', [0, 17, -2], [22, 10, 18], 6);
      S.ell('head', [0, 60, 8], [11, 8, 11], 5); S.box('head', [0, 63, 16], [10, 2.4, 4], 1.5, 2, [.3, 0, 0]); S.box('head', [0, 54.5, 15], [8, 3, 5], 1.5, 3);
      S.ell('torso', [0, 36, 23], [13.5, 14.5, 13], 3, null, true);
      for (let i = 0; i < 7; i++) { const h = 13 + hash3(i, 5, 2) * 18, x = (i - 3) * 8.2; S.box('torso', [x, 54 + h / 2, -11 - Math.abs(i - 3) * 1.6], [3.7, h / 2, 3.7], .5, 1.5, [-.28, hash3(i, 1, 1) * .5, (i - 3) * -.07]); }
      for (const s of [-1, 1]) {
        const n = s < 0 ? 'L' : 'R';
        S.limb('ua' + n, 'torso', [[s * 40, 54, 2], [s * 58, 36, 8], [s * 54, 15, 20]], [12.5, 9.5, 8.5], 4); S.bone('uf' + n, 'ua' + n + '1', [s * 54, 15, 20]); S.box('uf' + n, [s * 54, 11.5, 23], [8, 8, 8.5], 3, 3);
        S.ell('torso', [s * 37, 58, -2], [11, 8, 12], 5);
        S.limb('la' + n, 'torso', [[s * 27, 30, 16], [s * 40, 20, 28], [s * 34, 9, 40]], [7, 6, 5.4], 3); S.box('la' + n + '1', [s * 34, 8, 42.5], [5.5, 5.5, 6], 2, 2);
        S.limb('lg' + n, 'torso', [[s * 15, 18, -3], [s * 20, 10, 2], [s * 20, 3, 3]], [12.5, 11, 9.5], 6); S.box('lg' + n + '1', [s * 20, 3.2, 6], [9, 3, 11], 2, 3);
        S.ell('head', [s * 5, 59.5, 17.5], [2, 1.3, 1.6], .5, null, true);
      }
      S.group('core', 'torso'); S.ell('torso', [0, 36, 13.5], [9.5, 10.5, 9.5], 0); S.group();
      S.paint = (x, y, z, nx, ny, nz, o, g) => {
        if (g === 'core') { const n = fbm(x * .3, y * .3, z * .3, 3); setc(o, P3(0xff4a0a), P3(0xffe08a), n * 1.4 - .2); o.glow = 1.4 + n; o.rough = .3; return; }
        const w = cells(x, y, z), dc = hyp(x, y - 36, z - 18), heat = sat(1.25 - dc / 62), crev = sat(1 - w[1] * 7);
        setc(o, rock, rock2, hash3(Math.floor(w[0] * 7), 2, 2) * .8 + ny * .25); o.glow = sat(1 - w[1] * 16) * heat * heat * .9 + sat(1 - dc / 17) * 1.6 + (hyp(Math.abs(x) - 5, y - 59.5, z - 16) < 2.4 ? 2 : 0); if (dc < 17) mixc(o, hot, .8); o.rough = .8;
      };
    }, { tex: 'rock', tri: .05, bump: 1.3, glow: 0xff6a1a, crack: 0xffa030, rim: 0x2a1408, rough: .92, mats: { core: { rough: .35, bump: .3 } } });
    hsB(m, 'torso', 30, 1, '', [0, 6, 0]); hsB(m, 'head', 12, 1.15, 'head', [0, 4, 4]); hsB(m, 'torso', 12, 1.35, 'core', [0, 4, 20]);
    m.legs = new Legs(m, [{ hip: 'lgL0', knee: 'lgL1', tip: [-20, 0, 3], grp: 0, pole: [0, 0, 1] }, { hip: 'lgR0', knee: 'lgR1', tip: [20, 0, 3], grp: 1, pole: [0, 0, 1] }], { stepH: 6, stepT: .5, thresh: 12, vol: 1.3 });
  },
  anim(m, dt, A) {
    const b = m.bones, sw = A.sw, k = A.ak, t = A.t, g = Math.sin(A.ph * PI);
    bodyFx(m, A, { bob: .5, lean: .05, flinch: .05, death: 'fwd', dsink: .3, liftK: .6 });
    let tx = A.br * .015 + A.mv * .06, ty = g * .1 * A.mv, tz = g * .06 * A.mv, uL = [.1 + A.br * .03 - g * .25 * A.mv, 0, .05], uR = [.1 - A.br * .03 + g * .25 * A.mv, 0, -.05], lL = [-.3, 0, 0], lR = [-.3, 0, 0], eU = -.15, hx = 0;
    const neg = Math.min(sw, 0), posi = Math.max(sw, 0);
    if (k === 'light') { uR = [-1.2 + sw * .1, -sw * 1.1, -.5]; ty += sw * .35; eU = -.5; }
    else if (k === 'heavy' || k === 'ranged') { const a = k === 'heavy' ? 1 : .75; uL = uR = [neg * 2.5 * a + posi * -.55, 0, 0]; lL = lR = [neg * 1.9 * a - .3 - posi * .5, 0, 0]; tx += neg * .32 * a + posi * .38; eU = -.3; }
    else if (k === 'close') { uL = [-.5, 0, -1.0 * (sw + 1) * .6]; uR = [-.5, 0, 1.0 * (sw + 1) * .6]; lL = [-.6, 0, -.7]; lR = [-.6, 0, .7]; tx += neg * .25; }
    else if (k === 'special' || k === 'ult') { uL = [neg * 2.6 - posi * .6, 0, -.5 * -neg]; uR = [neg * 2.6 - posi * .6, 0, .5 * -neg]; lL = [neg * 2 - .3, 0, -.4]; lR = [neg * 2 - .3, 0, .4]; tx += neg * .4 + posi * .45; hx = neg * .3; }
    if (A.def > .01) { const d = A.def; uL = [lerp(uL[0], -1.5, d), 0, lerp(uL[2], .9, d)]; uR = [lerp(uR[0], -1.5, d), 0, lerp(uR[2], -.9, d)]; lL = [lerp(lL[0], -1.3, d), 0, .6 * d]; lR = [lerp(lR[0], -1.3, d), 0, -.6 * d]; tx += d * .15; }
    if (m.st === 'mv') { tx += .35 * A.mvk; uL = uR = [-.9, 0, 0]; }
    b.torso.rotation.set(tx + A.stag * .25, ty, tz); b.torso.position.y = 32 - A.def * 3 - Math.abs(g) * A.mv * 1.5; b.head.rotation.set(hx - tx * .5 + A.stag * .3, A.turn * .15, 0);
    b.uaL0.rotation.set(...uL); b.uaR0.rotation.set(...uR); b.uaL1.rotation.x = b.uaR1.rotation.x = eU; b.laL0.rotation.set(...lL); b.laR0.rotation.set(...lR);
    const cp = m.pm.core; if (cp) cp.scale.setScalar(1 + Math.sin(t * 2.2) * .04 + (A.glow - 1) * .12);
    if (Math.random() < .25 + (A.glow - 1) * .4 && !m.dead) { _v1.set(0, 4, 22).applyMatrix4(b.torso.matrixWorld); FX.glow.spawn(_v1.x + rnd(-6, 6), _v1.y + rnd(-6, 6), _v1.z + rnd(-6, 6), rnd(-6, 6), rnd(8, 22), rnd(-6, 6), rnd(3, 7), rnd(.5, 1.1), 1, .5, .12, .9, -3, 0, .4); }
  },
  atk: {
    light: { n: 'Basalt Backhand', k: 'melee', w: .32, a: .14, r: .38, st: 10, dmg: 34, rng: 66, arc: 1.3, kb: 50, lunge: 30 },
    heavy: { n: 'Quad Hammer', k: 'melee', w: .88, a: .16, r: .7, st: 26, dmg: 102, rng: 70, arc: .9, kb: 90, heavy: true, slam: true, ring: true, col: 0xff8a2a, armor: true, lunge: 25, fire: m => FX.fire(_v2, 26, 10) },
    close: { n: 'Core Vent', k: 'melee', w: .4, a: .3, r: .5, st: 18, dmg: 26, hits: 2, rng: 78, arc: .75, kb: 35, el: 'fire', noStruct: false, onHit: (m, t) => { t.burnT = 3; t.burnD = 9 * m.out; }, tick: (m) => { const f = m.fwd; for (let i = 0; i < 3; i++) FX.glow.spawn(m.pos.x + f.x * 30, m.pos.y + 38, m.pos.z + f.z * 30, f.x * rnd(60, 130) + rnd(-25, 25), rnd(-10, 25), f.z * rnd(60, 130) + rnd(-25, 25), rnd(8, 16), .5, 1, .5, .1, .9, 14, 0, 1); }, sw0: 'magma' },
    ranged: { n: 'Molten Shockwave', k: 'proj', w: .6, a: .12, r: .55, st: 16, dmg: 50, sp: 165, pr: 11, grow: 13, life: 2.8, el: 'fire', kb: 55, vis: 'wave', col: 0xff7a1a, pierce: true, trail: 1, ground: true, snd: 'magma', fire: m => { FX.crack(m.pos.clone().addScaledVector(m.fwd, 45), 26); FX.shake(.25, m.pos); } },
    special: { n: 'Caldera Ring', k: 'aoe', w: .9, a: .2, r: .7, st: 22, en: 35, rad: 115, dmg: 92, el: 'fire', kb: 90, tele: true, col: 0xff7a1a, armor: true, snd: 'magma', each: (m, t) => { t.burnT = 3; t.burnD = 10; }, fire: m => { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; FX.fire(_v1.set(m.pos.x + Math.sin(a) * 70, m.pos.y + 4, m.pos.z + Math.cos(a) * 70), 22, 4); } } },
    ult: { n: 'WORLDFORGE', k: 'aoe', w: 1.7, a: .3, r: 1.1, st: 20, en: 100, rad: 175, dmg: 235, el: 'fire', kb: 140, up: 60, tele: true, col: 0xff5a0a, armor: true, heavy: true, mv: 0, snd: 'explode', windup: (m, a, dt) => { FX.shake(dt * .4); if (Math.random() < .5) FX.fire(_v1.set(m.pos.x + rnd(-60, 60), m.pos.y, m.pos.z + rnd(-60, 60)), 14, 2); }, fire: m => { FX.blast(m.center.clone(), 120, 0xff6a1a); for (let i = 0; i < 9; i++) { const a = rnd(TAU), d = rnd(120, 330), v = new V3(Math.sin(a) * d * .55, rnd(140, 200), Math.cos(a) * d * .55); Proj.spawn({ p: m.center, v, g: 150, r: 7, life: 6, dmg: 48 * m.out, el: 'fire', ex: 34, vis: 'magma', col: 0xff7a1a, src: m, team: m.team, trail: 1, kb: 40 }); } } }
  },
  def: { dr: .25, all: true, immov: true, mv: 0, cost: 5 },
  dodge: { sp: 62, dur: .36, inv: .14, st: 22 },
  mv: { n: 'Magma Charge', k: 'dash', fwd: true, steer: .35, sp: 98, dur: 1.05, w: .25, st: 26, cd: 3, dmg: 62, pd: 70, kb: 110, heavy: true, stopOnHit: true, el: 'fire', tick: (m) => { if (Math.random() < .6) FX.fire(m.pos, 16, 2); } }
};

/* ============ 3. VESPER MAW — crab-legged abyssal angler ============ */
MON.vespermaw = {
  name: 'VESPER MAW', title: 'The Abyssal Lantern', desc: 'A wide crab-legged shell carrying a long eel neck and glowing lures. Fires pressure waves.', weakTxt: 'Exposed neck', stat: [7, 6, 6, 8],
  hp: 1150, speed: 35, turn: 2.1, mass: 1.45, r: 40, ht: 112, armor: 1, poise: 115, col: 0x16333a, glow: 0x7fffd0, stride: 30, breath: 1.2, aquatic: true, muz: 'head', wade: 12, res: { water: .6 },
  ai: { near: 70, far: 280, aggr: .65, block: .35, dodge: .3, ranged: .6, mv: .2 },
  build(m) {
    const shell = P3(0x10262c), shell2 = P3(0x35584f), pale = P3(0xb9b49a), eel = P3(0x0e1c24);
    const lure = [[-7, 0], [0, 6], [7, 0]];
    sculptMon(m, 1.6, S => {
      S.band = 1.6; S.disp = (x, y, z) => y < 38 ? 1.3 * sat(1 - worley(x * .11, y * .11, z * .11)[0] * 1.5) - .3 : .5 * ridge(x * .05, y * .2, z * .05, 2) - .2;
      S.bone('shell', null, [0, 24, -4]);
      S.ell('shell', [0, 25, -4], [40, 10, 30], 6); S.ell('shell', [0, 31, -9], [27, 9, 21], 6); S.ell('shell', [0, 19, -2], [30, 7, 22], 5);
      for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + .28; if (Math.cos(a) > .8) continue; S.cap('shell', [Math.sin(a) * 36, 27, -4 + Math.cos(a) * 26], [Math.sin(a) * 46, 31, -4 + Math.cos(a) * 34], 3.2, .5, 2.5); }
      const zs = [19, 6, -9, -23];
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = zs[i]; S.limb('lg' + (s < 0 ? 'L' : 'R') + i, 'shell', [[s * 30, 23, z], [s * 53, 43, z * 1.35 - 2], [s * 65, 0, z * 1.75 - 2]], [5.6, 4.4, 1.5], 4); }
      S.limb('nk', 'shell', [[0, 30, 18], [0, 47, 27], [0, 63, 31], [0, 79, 31], [0, 93, 36], [0, 102, 46]], [13, 11, 9.6, 8.6, 7.6, 7], 6);
      S.bone('head', 'nk4', [0, 102, 46]); S.ell('head', [0, 103, 52], [7, 6.2, 10], 4); S.cap('head', [0, 103.5, 57], [0, 101.5, 76], 5, 2.3, 3); S.bone('jaw', 'head', [0, 99, 50]); S.cap('jaw', [0, 98, 52], [0, 96, 74], 4, 1.7, 1.2);
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = s * (3.4 - i * .4), z = 60 + i * 3; S.cap('head', [x, 100.6, z], [x, 96.6, z + .6], .75, .1, .3); S.cap('jaw', [x * .85, 98.6, z + 1.4], [x * .85, 102, z + 1.8], .65, .1, .3); }
      for (let i = 1; i < 5; i++) { const p = S.bp('nk' + i); S.cap('nk' + i, [0, p[1] + 4, p[2] - 7], [0, p[1] + 9, p[2] - 15], 2.4, .3, 2.5); }
      lure.forEach((l, j) => { S.limb('lu' + j, 'head', [[l[0] * .5, 108, 50], [l[0], 118 + l[1], 57], [l[0] * 1.2, 123 + l[1], 68], [l[0] * 1.1, 119 + l[1], 79]], [1.4, 1.1, .9, .8], 1); S.ell('lu' + j + '2', [l[0] * 1.1, 118 + l[1], 81], [3.1, 3.1, 3.1], 1); });
      S.paint = (x, y, z, nx, ny, nz, o) => {
        if (y < 40 && z < 30) { setc(o, pale, shell, sstep(-.5, .1, ny)); mixc(o, shell2, fbm(x * .06, y * .06, z * .06, 3) * .8); o.rough = .5; if (y < 8) mixc(o, P3(0x0a0a0a), .7); }
        else { setc(o, pale, eel, sstep(-.2, .4, -nz + ny * .5 + .2)); o.rough = .22; const sp = noise3(x * .35, y * .35, z * .35); o.glow = sstep(.74, .8, sp) * sstep(.3, .8, Math.abs(nx)) * .9; }
        for (const l of lure) if (hyp(x - l[0] * 1.1, y - 118 - l[1], z - 81) < 4) { o.glow = 2.2; setc(o, P3(0x7fffd0), P3(0xffffff), .5); }
        if (hyp(Math.abs(x) - 5.6, y - 105, z - 57) < 2) { o.glow = 2; o.r = 1; o.g = .9; o.b = .5; }
      };
    }, { tex: 'chitin', tri: .07, bump: 1, glow: 0x7fffd0, crack: 0x7fffd0, rim: 0x10303a, rough: .6 });
    hsB(m, 'shell', 31, .75, 'shell'); hsB(m, 'nk1', 11, 1.6, 'neck', [0, 8, 2]); hsB(m, 'nk3', 10, 1.6, 'neck', [0, 7, 2]); hsB(m, 'head', 10, 1.3, 'head', [0, 0, 10]);
    const L = []; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const n = 'lg' + (s < 0 ? 'L' : 'R') + i, z = zs2[i]; L.push({ hip: n + '0', knee: n + '1', tip: [s * 65, 0, z * 1.75 - 2], grp: (i + (s < 0 ? 0 : 1)) % 2, pole: [s * .2, 1, 0] }); }
    m.legs = new Legs(m, L, { stepH: 14, stepT: .26, thresh: 16, vol: .5 });
  },
  anim(m, dt, A) {
    const b = m.bones, sw = A.sw, k = A.ak, t = A.t, neg = Math.min(sw, 0), posi = Math.max(sw, 0);
    bodyFx(m, A, { bob: .8, lean: .06, death: 'sink', dsink: .16, liftK: .5 });
    if (k === 'close') m.body.rotation.y = easeIO(sat((sw + 1) / 2)) * TAU;
    b.shell.position.y = 24 - A.def * 9 - A.stag * 6 + Math.sin(A.ph * TAU) * .8 * A.mv; b.shell.rotation.set(-A.fwd * .05 + posi * (k === 'heavy' ? .12 : 0), 0, Math.sin(A.ph * PI) * .03 * A.mv);
    const aimY = clamp(angDiff(m.yaw, Math.atan2(m.aim.x - m.pos.x, m.aim.z - m.pos.z)), -1.1, 1.1) * (m.dead ? 0 : 1), d = hyp(m.aim.x - m.pos.x, m.aim.z - m.pos.z), aimP = clamp(Math.atan2(m.pos.y + 95 - m.aim.y, d + 40), -.5, .7);
    let cx = 0, hx = 0, jaw = .08 + Math.max(0, A.br) * .05;
    if (k === 'light') { cx = neg * .12 + posi * .2; hx = posi * .2; jaw = .2 - neg * .5; }
    else if (k === 'heavy') { cx = neg * .22 + posi * .3; jaw = .5; }
    else if (k === 'ranged' || k === 'ult') { cx = neg * .1; jaw = .25 - neg * .6 + (A.ap === 1 ? .6 : 0); }
    else if (k === 'special') { cx = neg * .16; hx = neg * .3; }
    cx += A.def * .34 - A.stag * .1 + A.dead * .3;
    for (let i = 0; i < 5; i++) b['nk' + i].rotation.set(cx + (i > 2 ? aimP * .22 : 0) + Math.sin(t * 1.1 - i * .7) * .025, aimY / 5 + Math.sin(t * .8 - i * .9) * .035 - A.turn * .04, Math.cos(t * .9 - i * .6) * .02);
    b.head.rotation.set(hx + aimP * .3 - cx * .6, 0, 0); b.jaw.rotation.x = jaw;
    for (let j = 0; j < 3; j++) sway(m, names('lu' + j, 3), t + j, { amp: .12, f: 1.7, lag: .8, ax: 'x', ax2: 'z', amp2: .8, turn: 0, base: k === 'special' ? neg * .4 : 0 });
  },
  atk: {
    light: { n: 'Lunging Snap', k: 'melee', w: .26, a: .1, r: .34, st: 9, dmg: 32, rng: 96, arc: .5, kb: 25, lunge: 25, h: 60 },
    heavy: { n: 'Maw Hammer', k: 'melee', w: .8, a: .16, r: .66, st: 24, dmg: 88, rng: 100, arc: .65, kb: 70, heavy: true, slam: true },
    close: { n: 'Carapace Spin', k: 'aoe', w: .34, a: .25, r: .45, st: 18, rad: 70, dmg: 42, kb: 120, quiet: false, snd: 'whooshBig' },
    ranged: { n: 'Pressure Wave', k: 'proj', w: .45, a: .1, r: .4, st: 13, dmg: 46, sp: 280, pr: 8, grow: 9, life: 2.4, el: 'water', kb: 55, vis: 'wave', col: 0x9fe8ff, snd: 'sonic', trail: 1, tc: 0xcff4ff },
    special: { n: 'Abyssal Lure', k: 'aoe', w: .85, a: .2, r: .6, st: 20, en: 35, at: 'aim', rng: 340, rad: 66, dmg: 72, el: 'water', kb: 0, tele: true, col: 0x7fffd0, snd: 'drain', each: (m, t, a) => { const p = m.teleP; t.kv.x += (p.x - t.pos.x) * 2.2; t.kv.z += (p.z - t.pos.z) * 2.2; t.stam = Math.max(0, t.stam - 40); t.slow(2.5, .55); }, fire: m => FX.puff(_v1.copy(m.teleP).setY(m.teleP.y + 20), 0x7fffd0, 24, 30, 30, 1.2) },
    ult: { n: 'TRENCH COLLAPSE', k: 'beam', w: 1.1, a: 2.4, r: .8, st: 20, en: 100, ticks: 17, dmg: 15, pd: 5, wd: 13, rng: 680, col: 0x9fe8ff, el: 'water', kb: 14, br: 22, turn: .55, mv: .1, armor: true, tick: (m, a, dt) => { FX.shake(dt * .3); if (Math.random() < .2) Aud.play('sonic', .5, m.pos); } }
  },
  def: { dr: .3, mv: .2, cost: 5, on: m => m.hs.forEach(h => { if (h.tag === 'neck') h.off = true; }), off: m => m.hs.forEach(h => h.off = false) },
  dodge: { sp: 138, dur: .28, inv: .22, st: 20, end: m => m.hs.forEach(h => h.off = false) },
  mv: { n: 'Scuttle Rush', k: 'dash', sp: 128, dur: .65, st: 20, cd: 1.6, steer: 0 }
};
const zs2 = [19, 6, -9, -23];

/* ============ 4. PRISMARCH — headless crystal mountain on three pillars ============ */
const ENERGY = new Set(['light', 'lightning', 'sonic', 'water', 'drain', 'wind', 'fire']);
MON.prismarch = {
  name: 'PRISMARCH', title: 'The Shattering Light', desc: 'A headless crystal mountain walking on three pillars. Splits light into beams.', weakTxt: 'Shatters under heavy hits', stat: [7, 3, 8, 9],
  hp: 1250, speed: 25, turn: 1.7, mass: 2, r: 38, ht: 108, armor: .85, poise: 120, col: 0x6a54d0, glow: 0xc8a8ff, stride: 40, breath: .8, omni: true, muz: [0, 100, 6], spark: 0xe0d0ff, accel: 3.5,
  ai: { near: 60, far: 330, aggr: .55, block: .35, dodge: .15, ranged: .75, mv: .2 },
  onHit(m, h) { if (h.heavy) { FX.debris(h.point || m.center, 6, 6, 0x9a84ff, 60); Aud.play('crystal', .9, m.pos); return 1.45; } },
  build(m) {
    m.U = monUniforms({ tex: 'crystal', tri: .045, bump: .5, glow: 0xc8a8ff, crack: 0xffffff, rim: 0x2a1f55 });
    const mat = m.S.mat = monMat(m.U, { flat: true, rough: .14, metal: .25, env: 2.2 }), body = m.body = new T.Group(); m.root.add(body);
    const rng = mulberry(9), c0 = P3(0x1c1240), c1 = P3(0x5a44c8), c2 = P3(0xc8f0ff), list = [], big = [];
    for (let i = 0; i < 30; i++) { const a = rng() * TAU, rr = Math.sqrt(rng()) * 25, tilt = rr / 25 * .8 + rng() * .12, len = 56 - rr * 1.25 + rng() * 14, o = { p: [Math.cos(a) * rr * .8, 36 + rng() * 6, Math.sin(a) * rr * .8], d: [Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)], len, r: 5 + rng() * 6.5, c0, c1, c2, glow: .9, tw: rng() * 3 }; if (i % 7 === 3 && big.length < 4) big.push(o); else list.push(o); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + rng(), rr = 8 + rng() * 16; list.push({ p: [Math.cos(a) * rr, 42, Math.sin(a) * rr], d: [Math.cos(a) * .7, -1, Math.sin(a) * .7], len: 8 + rng() * 9, r: 6 + rng() * 4, c0: c1, c1: c0, glow: .15, tw: rng() }); }
    list.push({ p: [0, 24, 0], d: [0, 1, 0], len: 26, r: 25, r1: 27, cnt: 8, tip: 8, c0, c1: c0, glow: 0, cap: true, rough: .5 });
    const bm = new T.Mesh(prisms(list), mat); bm.castShadow = true; bm.frustumCulled = false; body.add(bm);
    big.forEach((o, i) => { const p = o.p; o.p = [0, 0, 0]; const me = new T.Mesh(prisms([o]), mat); me.position.set(...p); me.castShadow = true; body.add(me); m.parts.push({ mesh: me, at: [.8, .6, .4, .2][i], color: 0x9a84ff, size: 8, snd: 'crystal' }); });
    const core = new T.Mesh(new T.IcosahedronGeometry(13, 1), new T.MeshBasicMaterial({ color: 0xe8dcff, fog: false })); core.position.y = 46; body.add(core); m.S.core = core;
    m.S.legs = [0, 1, 2].map(i => { const a = i * TAU / 3, g = new T.Mesh(prisms([{ p: [0, 5, 0], d: [0, -1, 0], len: 38, r: 9.5, r1: 6.5, tip: 9, c0: c1, c1: c0, c2: c1, glow: .2 }, { p: [3, 2, 2], d: [.25, -1, .2], len: 20, r: 5, tip: 6, c0: c1, c1: c0, glow: .3 }, { p: [-3, 3, -2], d: [-.3, -1, -.1], len: 15, r: 4.5, tip: 5, c0: c1, c1: c0, glow: .3 }]), mat); g.castShadow = true; g.frustumCulled = false; m.root.add(g); return { g, a, hip: new V3(Math.sin(a) * 17, 44, Math.cos(a) * 17), cur: new V3(), from: new V3(), to: new V3(), t: -1, init: false }; });
    m.hs.push({ b: body, o: new V3(0, 66, 0), r: 30 }, { b: body, o: new V3(0, 34, 0), r: 27 });
  },
  anim(m, dt, A) {
    const sw = A.sw, k = A.ak, neg = Math.min(sw, 0), posi = Math.max(sw, 0), b = m.body;
    bodyFx(m, A, { bob: 1.2, lean: .03, flinch: .05, death: 'sink', dsink: .34 });
    if (k === 'light') { b.rotation.x += neg * .1 + posi * .3; }
    else if (k === 'heavy') { b.rotation.x += neg * .3 + posi * .42; b.position.y += -neg * 10 - posi * 8; }
    else if (k === 'close') { b.rotation.y = easeIO(sat((sw + 1) / 2)) * TAU / 3; b.scale.setScalar(1 + posi * .05); }
    else if (k === 'ranged' || k === 'special' || k === 'ult') { b.rotation.x += neg * .12; b.rotation.y = Math.sin(A.t * 30) * .01 * (A.ap === 1 ? 1 : 0); }
    b.rotation.y += A.def * .5; m.S.core.scale.setScalar(1 + Math.sin(A.t * 3) * .08 + (A.glow - 1) * .25 - A.weak * .3);
  },
  post(m, dt, A) { // tripod pillars: plant, lift, re-plant
    const S = m.S, c = Math.cos(m.yaw), s = Math.sin(m.yaw); let busy = S.legs.some(L => L.t >= 0);
    for (const L of S.legs) {
      const hx = Math.sin(L.a) * 40, hz = Math.cos(L.a) * 40; _v1.set(m.pos.x + hx * c + hz * s + m.vel.x * .3, 0, m.pos.z - hx * s + hz * c + m.vel.z * .3); _v1.y = groundH(_v1.x, _v1.z);
      if (!L.init) { L.cur.copy(_v1); L.init = true; }
      if (m.alt > 5) L.cur.copy(_v1).setY(m.pos.y + m.alt - 6);
      else if (L.t < 0) { if (!busy && hyp(L.cur.x - _v1.x, L.cur.z - _v1.z) > 21) { L.t = 0; L.from.copy(L.cur); L.to.copy(_v1); busy = true; } }
      else { L.t += dt / .36; const f = Math.min(1, L.t); L.cur.lerpVectors(L.from, L.to, easeIO(f)); L.cur.y += Math.sin(f * PI) * 13; if (L.t >= 1) { L.t = -1; L.cur.copy(L.to); m.footfall(L.cur, { vol: 1 }); Aud.play('crystal', .25, L.cur); } }
      _v2.copy(L.hip).applyMatrix4(m.body.matrix); _v3.copy(L.cur); m.root.worldToLocal(_v3); _v3.sub(_v2); const len = _v3.length(); L.g.position.copy(_v2); L.g.quaternion.setFromUnitVectors(_v4.set(0, -1, 0), _v3.normalize()); L.g.scale.set(1, len / 46, 1);
    }
  },
  atk: {
    light: { n: 'Shard Jab', k: 'melee', w: .28, a: .12, r: .36, st: 10, dmg: 30, rng: 70, arc: .8, kb: 35, lunge: 55 },
    heavy: { n: 'Pillar Crush', k: 'melee', w: .86, a: .16, r: .7, st: 25, dmg: 92, rng: 74, arc: 1, kb: 85, heavy: true, slam: true, ring: true, col: 0xc8a8ff, lunge: 30 },
    close: { n: 'Shatter Burst', k: 'aoe', w: .4, a: .15, r: .5, st: 18, rad: 68, dmg: 46, kb: 75, col: 0xc8a8ff, snd: 'crystal', fire: m => FX.debris(m.center, 20, 14, 0xb8a4ff, 80) },
    ranged: { n: 'Prism Beam', k: 'beam', w: .4, a: .5, r: .35, st: 13, ticks: 4, dmg: 13.5, pd: 7, wd: 5, rng: 720, col: 0xd8b8ff, el: 'light', sw0: 'beam', mv: .5 },
    special: { n: 'Spectrum Split', k: 'fn', w: .7, a: .5, r: .55, st: 20, en: 35, weakAfter: 0, sw0: 'charge', fire: (m, a) => { const from = m.muzzle(a, new V3()), d0 = m.aimDir(from, new V3(), a), cols = [0xff5a5a, 0xffc24a, 0x7dff7a, 0x5ad0ff, 0xb07aff]; Aud.play('beam', 1, m.pos); for (let j = 0; j < 3; j++) later(j * .16, () => { if (m.dead) return; for (let i = 0; i < 5; i++) { const d = d0.clone().applyAxisAngle(_up, (i - 2) * (.16 - j * .05)); m.beam({ dmg: 10, pd: 6, wd: 6, rng: 720, col: cols[i], el: 'light', br: 16 }, { from, dir: d, dur: .18 }); } }); } },
    ult: { n: 'SOLAR LENS', k: 'beam', w: 1.4, a: 2.6, r: .9, st: 20, en: 100, ticks: 22, dmg: 13.5, pd: 5, wd: 17, rng: 800, col: 0xfff0c8, el: 'light', br: 24, turn: .5, mv: .1, kb: 12, armor: true, sw0: 'charge', windup: (m) => { const p = m.muzzle(null, _v1); FX.glow.spawn(p.x + rnd(-30, 30), p.y + rnd(-10, 40), p.z + rnd(-30, 30), 0, 0, 0, rnd(4, 9), .3, 1, .95, .8, .9, 0, 0, 0); }, tick: (m, a, dt) => { FX.shake(dt * .35); if (Math.random() < .12) Aud.play('beam', .6, m.pos); } }
  },
  def: { dr: .4, reflect: 'energy', mv: .2, cost: 6 },
  dodge: { sp: 82, dur: .3, inv: .2, st: 22, snd: 'crystal' },
  mv: { n: 'Refraction Step', k: 'blink', rng: 150, st: 25, cd: 2.6 }
};

/* =====================================================================
   GAME — camera, input (keyboard + mouse, touch), match lifecycle,
   Quick Battle, Survival, Campaign
   ===================================================================== */
MAPS.stage = { // the menu backdrop: a bare proving ground under a dusk sky
  name: 'Proving Ground', water: null, spawns: [[0, 0, 0], [0, 0, -200]],
  h() { return 0; }, tint(x, z, y, c) { c.set(0x6a6e78); },
  paint(cx) { cx.fillStyle = '#4a4e57'; cx.fillRect(-700, -700, 1400, 1400); for (let i = 0; i < 260; i++) { cx.fillStyle = `rgba(${rnd(60, 110) | 0},${rnd(64, 110) | 0},${rnd(70, 120) | 0},${rnd(.05, .2)})`; cx.beginPath(); cx.ellipse(rnd(-700, 700), rnd(-700, 700), rnd(10, 70), rnd(8, 40), rnd(3), 0, TAU); cx.fill(); } cx.strokeStyle = 'rgba(255,194,74,.35)'; cx.lineWidth = 1.4; for (const r of [70, 150, 152]) { cx.beginPath(); cx.arc(0, 0, r, 0, TAU); cx.stroke(); } cx.strokeStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; cx.beginPath(); cx.moveTo(Math.cos(a) * 152, Math.sin(a) * 152); cx.lineTo(Math.cos(a) * 172, Math.sin(a) * 172); cx.stroke(); } },
  populate() { }
};

/* ---------------- camera ---------------- */
const Cam = {
  yaw: 0, pitch: -.1, dist: 120, mode: 'orbit', oa: 0, ot: null, piv: new V3(), dir: new V3(), introT: 0, ready: false, sx: 0, sy: 0,
  reset(p) { this.yaw = p.yaw; this.pitch = -.17; this.ready = false; },
  look(dx, dy) { this.yaw -= dx; this.pitch = clamp(this.pitch - dy * (SET.invY ? -1 : 1), -1.05, .75); },
  update(dt) {
    const c = G.cam, sh = G.shake * SET.shake; G.shake = Math.max(0, G.shake - dt * (1.6 + G.shake * 2.5));
    this.sx = sh * (noise3(G.rt * 23, 1, 0) - .5) * 9; this.sy = sh * (noise3(G.rt * 23, 7, 3) - .5) * 9;
    if (this.mode === 'orbit') { const t = this.ot; if (!t) return; this.oa += dt * .22; const ht = t.def.ht, R = Math.max(ht * 2.1, t.def.r * 4.6, 105) * (G.W / G.H < 1.5 ? 1.3 : 1), cy = t.pos.y + t.alt + ht * .5; c.position.set(t.pos.x + Math.sin(this.oa) * R, cy + ht * .28, t.pos.z + Math.cos(this.oa) * R); const sh = (this.shift || 0) * R; c.lookAt(t.pos.x - Math.cos(this.oa) * sh, cy, t.pos.z + Math.sin(this.oa) * sh); return; }
    const p = G.player; if (!p) return; const d = p.def, ht = d.ht;
    const want = Math.max(ht * 1.8, d.r * 3.6, 84) * (G.W / G.H < 1.5 ? 1.15 : 1) * (p.flying ? 1.15 : 1); this.dist = this.ready ? damp(this.dist, want, 4, dt) : want;
    _v1.set(p.pos.x, p.pos.y + p.alt + ht * .88, p.pos.z); if (this.ready) { this.piv.x = damp(this.piv.x, _v1.x, 16, dt); this.piv.z = damp(this.piv.z, _v1.z, 16, dt); this.piv.y = damp(this.piv.y, _v1.y, 7, dt); } else this.piv.copy(_v1); this.ready = true;
    const cp = Math.cos(this.pitch), dir = this.dir.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp);
    const pos = _v2.copy(this.piv).addScaledVector(dir, -this.dist); pos.y += ht * .22;
    const W = G.world; let fl = groundH(pos.x, pos.z) + 5; if (W.water != null) fl = Math.max(fl, W.water + 4); if (pos.y < fl) pos.y = fl;
    // keep the camera from sinking into hills between it and the monster
    for (let i = 1; i < 4; i++) { const k = i / 4, x = lerp(this.piv.x, pos.x, k), z = lerp(this.piv.z, pos.z, k), need = groundH(x, z) + 4 - lerp(this.piv.y, pos.y, k); if (need > 0) pos.y += need / k * .6; }
    if (this.introT > 0) { this.introT -= dt; const k = easeIO(sat(this.introT / 2.6)), e = G.mons.find(m => m.team !== p.team) || p, mx = (p.pos.x + e.pos.x) / 2, mz = (p.pos.z + e.pos.z) / 2, a = this.yaw + PI + k * 2.2, R = 250; _v3.set(mx + Math.sin(a) * R, groundH(mx, mz) + 90 + k * 170, mz + Math.cos(a) * R); _v3.y = Math.max(_v3.y, groundH(_v3.x, _v3.z) + 12); c.position.lerpVectors(pos, _v3, k); _v4.copy(pos).addScaledVector(dir, 200).lerp(_v1.set(mx, p.pos.y + ht * .5, mz), k); c.lookAt(_v4); }
    else { c.position.copy(pos); _v4.copy(pos).addScaledVector(dir, 200); c.up.set(this.sx * .004, 1, 0); c.lookAt(_v4.x + this.sx * .25, _v4.y + this.sy * .25, _v4.z); c.up.set(0, 1, 0); c.position.x += this.sx * .1; c.position.y += this.sy * .1; }
    if (W.uC) { W.uC.uFadeB.value.set(p.pos.x, p.pos.y + p.alt + ht * .5, p.pos.z); W.uC.uFadeR.value = clamp(d.r * 1.6, 40, 90); }
    // crosshair aim point: first thing under the centre of the screen, beyond the monster
    if (!p.dead) { const o = _v3.copy(pos).addScaledVector(dir, this.dist * .85), out = this._o || (this._o = {}), t = rayHit(o, dir, 1300, p, out); p.aim.copy(o).addScaledVector(dir, t); this.onEnemy = !!(out.m || out.u); }
  }
};

/* ---------------- input ---------------- */
const Input = {
  k: {}, q: [], stick: { x: 0, y: 0, id: null, ox: 0, oy: 0 }, aim: { id: null, x: 0, y: 0 }, held: {}, locked: false, noLock: false, mx: .5, bt: new Map(),
  init() {
    const cv = $('c');
    window.addEventListener('keydown', e => {
      if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow') || (e.ctrlKey && !e.metaKey && 'KeyS KeyD KeyA KeyF KeyR KeyE KeyQ KeyP KeyG'.includes(e.code))) { if (G.state === 'play') e.preventDefault(); }
      if (e.repeat) return; this.k[e.code] = 1; Aud.init();
      if (e.code === 'Escape' || e.code === 'KeyP') { if (G.state === 'play') Game.pause(!G.paused); else UI.back(); return; }
      if (G.state !== 'play' || G.paused) return;
      const m = { KeyQ: 'ranged', KeyE: 'close', KeyR: 'special', KeyF: 'ult', ShiftLeft: 'dodge', ShiftRight: 'dodge', Space: 'move' }[e.code]; if (m) this.q.push(m);
    });
    window.addEventListener('keyup', e => { this.k[e.code] = 0; });
    window.addEventListener('blur', () => { this.k = {}; this.held = {}; });
    document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play' && !G.paused && !G.test) Game.pause(true); });
    cv.addEventListener('mousedown', e => {
      Aud.init(); if (IS_TOUCH) return; if (G.state === 'menu') { this.drag = true; return; } if (G.state !== 'play' || G.paused) return; e.preventDefault();
      if (!this.locked && !this.noLock) this.lock();
      if (e.button === 0) this.q.push('light'); else if (e.button === 2) this.q.push('heavy'); else if (e.button === 1) this.held.defend = 1;
    });
    window.addEventListener('mouseup', e => { this.drag = false; if (e.button === 1) this.held.defend = 0; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('mousemove', e => {
      if (IS_TOUCH) return; this.mx = e.clientX / Math.max(1, window.innerWidth);
      if (G.state === 'menu') { if (this.drag) Cam.oa -= (e.movementX || 0) * .008; return; }
      if (G.state !== 'play' || G.paused) return; const s = .0023 * SET.sens; Cam.look((e.movementX || 0) * s, (e.movementY || 0) * s);
    });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === cv; if (was && !this.locked && G.state === 'play' && !G.paused && !this.selfExit) Game.pause(true); this.selfExit = false; });
    document.addEventListener('pointerlockerror', () => { this.noLock = true; });
    // ---- touch
    const tc = $('tc'), opt = { passive: false };
    document.addEventListener('touchmove', e => { if (!(e.target.closest && e.target.closest('.scroll'))) e.preventDefault(); }, opt);
    for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), opt);
    document.addEventListener('dblclick', e => e.preventDefault(), opt);
    const start = e => {
      Aud.init(); e.preventDefault(); if (G.state !== 'play' || G.paused) return;
      for (const t of e.changedTouches) {
        const b = t.target.closest && t.target.closest('.tb');
        if (b) { const a = b.dataset.a; this.bt.set(t.identifier, { a, x: t.clientX, y: t.clientY, mv: false }); b.classList.add('on'); if (a === 'defend') this.held.defend = 1; else if (a === 'pause') Game.pause(true); else this.q.push(a); continue; }
        if (t.clientX < window.innerWidth * .42 && this.stick.id == null) { const s = this.stick; s.id = t.identifier; s.ox = t.clientX; s.oy = t.clientY; s.x = s.y = 0; UI.stick(s, true); }
        else if (this.aim.id == null) { this.aim.id = t.identifier; this.aim.x = t.clientX; this.aim.y = t.clientY; }
        else this.bt.set(t.identifier, { a: '', x: t.clientX, y: t.clientY, mv: true });
      }
    };
    const move = e => {
      e.preventDefault(); const sens = .0052 * SET.sens;
      for (const t of e.changedTouches) {
        const s = this.stick;
        if (t.identifier === s.id) { const R = 52 * SET.btn; let dx = (t.clientX - s.ox) / R, dy = (t.clientY - s.oy) / R; const l = hyp(dx, dy); if (l > 1) { dx /= l; dy /= l; } s.x = dx; s.y = dy; UI.stick(s, true); }
        else if (t.identifier === this.aim.id) { if (G.state === 'play' && !G.paused) Cam.look((t.clientX - this.aim.x) * sens, (t.clientY - this.aim.y) * sens); this.aim.x = t.clientX; this.aim.y = t.clientY; }
        else { const b = this.bt.get(t.identifier); if (b) { const dx = t.clientX - b.x, dy = t.clientY - b.y; if (!b.mv && hyp(dx, dy) > 10) { b.mv = true; b.x = t.clientX; b.y = t.clientY; } else if (b.mv) { if (G.state === 'play' && !G.paused) Cam.look(dx * sens, dy * sens); b.x = t.clientX; b.y = t.clientY; } } }
      }
    };
    const end = e => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === this.stick.id) { this.stick.id = null; this.stick.x = this.stick.y = 0; UI.stick(this.stick, false); }
        else if (t.identifier === this.aim.id) this.aim.id = null;
        else { const b = this.bt.get(t.identifier); if (b) { this.bt.delete(t.identifier); if (b.a) { let still = false; for (const o of this.bt.values()) if (o.a === b.a) still = true; if (!still) { const elb = tc.querySelector(`.tb[data-a="${b.a}"]`); if (elb) elb.classList.remove('on'); if (b.a === 'defend') this.held.defend = 0; } } } }
      }
    };
    tc.addEventListener('touchstart', start, opt); tc.addEventListener('touchmove', move, opt); tc.addEventListener('touchend', end, opt); tc.addEventListener('touchcancel', end, opt);
    cv.addEventListener('touchstart', e => { Aud.init(); e.preventDefault(); if (G.state === 'menu' && e.touches.length === 1) this.mt = e.touches[0].clientX; }, opt);
    cv.addEventListener('touchmove', e => { if (G.state === 'menu' && this.mt != null) { Cam.oa -= (e.touches[0].clientX - this.mt) * .01; this.mt = e.touches[0].clientX; } }, opt);
    cv.addEventListener('touchend', () => { this.mt = null; }, opt);
    document.addEventListener('pointerdown', () => Aud.init(), { passive: true });
  },
  lock() { const cv = $('c'); try { const r = cv.requestPointerLock && cv.requestPointerLock(); if (r && r.catch) r.catch(() => { this.noLock = true; }); if (!cv.requestPointerLock) this.noLock = true; } catch (e) { this.noLock = true; } },
  unlock() { if (this.locked) { this.selfExit = true; try { document.exitPointerLock(); } catch (e) { } } },
  reset() { this.q.length = 0; this.held = {}; this.k = {}; this.stick.id = null; this.stick.x = this.stick.y = 0; this.aim.id = null; this.bt.clear(); UI.stick(this.stick, false); document.querySelectorAll('.tb.on').forEach(b => b.classList.remove('on')); },
  // feed the player's monster
  apply(dt) {
    const p = G.player; if (!p) return; const I = p.inp, k = this.k;
    if (!this.locked && !IS_TOUCH && G.state === 'play' && !G.paused) { const e = this.mx < .06 ? -1 : this.mx > .94 ? 1 : 0; if (e && this.noLock) Cam.look(e * dt * 1.8 * SET.sens, 0); } // fallback turning when the pointer cannot be captured
    if (G.match && G.match.locked) { I.mx = I.mz = 0; I.defend = 0; this.q.length = 0; I.yaw = Cam.yaw; return; }
    let kx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + this.stick.x, ky = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) - this.stick.y; const l = hyp(kx, ky); if (l > 1) { kx /= l; ky /= l; }
    const cy = Cam.yaw, s = Math.sin(cy), c = Math.cos(cy); I.mx = s * ky - c * kx; I.mz = c * ky + s * kx; I.yaw = cy;
    I.defend = k.ControlLeft || k.ControlRight || k.KeyC || this.held.defend ? 1 : 0;
    while (this.q.length) I[this.q.shift()] = 1;
  }
};

/* ---------------- matches ---------------- */
const nf = (ms = 40) => new Promise(r => setTimeout(r, ms));
const TIPS = ['Heavy attacks break poise. A staggered monster takes extra damage.', 'Hold Guard to cut damage. Every monster guards differently.', 'Buildings slow you down when you wade through them. Knock an enemy into one.', 'Your ultimate fills as you deal and take damage.', 'Each monster has one weakness. The select screen tells you what it is.', 'Dodging makes you briefly untouchable, at a cost in stamina.', 'There is no lock-on. Put the crosshair where you want the hit to land.', 'Thunderstorms strengthen lightning. Rain weakens fire.', 'Red rings on the ground mark an incoming attack. Get out of them.'];
const Game = {
  cfg: null, ais: [], busy: false,
  teardown() {
    Input.unlock(); for (const m of G.mons) { m.dispose(); } G.mons = []; G.player = null; this.ais = []; Units.clear();
    Proj.clear(); FX.clear(); Sched.clear(); if (G.world) { G.world.dispose(); G.world = null; } G.match = null; G.ts = 1; G.hitPause = 0; G.shake = 0; G.paused = false; Cam.ot = null;
  },
  // menu backdrop + showcase monster
  async stage(id) {
    if (this.busy) return; this.busy = true;
    try {
      if (!G.world || G.world.id !== 'stage' || G.match) { G.state = 'loading'; UI.loading('', 'Clearing the field'); await nf(); this.teardown(); G.world = new World('stage', 'sunset', 'clear'); G.world.build(); }
      await this.show(id || this.showId || pick(ROSTER), true); G.state = 'menu'; Cam.mode = 'orbit'; Aud.musicOn = true; Aud.tgtInten = .3; UI.loadDone();
    } finally { this.busy = false; }
  },
  async show(id, force) {
    if (!force && (this.busy || G.state !== 'menu')) return; if (this.showId === id && G.mons.length && G.mons[0].id === id) return; const wasBusy = this.busy; this.busy = true;
    try { this.showId = id; UI.summon(true); await nf(30); for (const m of G.mons) m.dispose(); G.mons = []; Sched.clear(); const m = new Mon(id, 0, 0, 0, 0); m.silent = true; G.mons.push(m); Cam.ot = m; UI.summon(false); } finally { this.busy = wasBusy; }
  },
  async start(cfg) {
    if (this.busy) return; this.busy = true; this.cfg = cfg; G.state = 'loading'; Input.reset(); UI.clear(); UI.stack = [];
    const W0 = MAPS[cfg.map], vs = cfg.enemy ? `${MON[cfg.player].name}  vs  ${MON[cfg.enemy].name}` : `${MON[cfg.player].name}  ·  Survival`;
    try {
      UI.loading(vs, `${W0.name} · ${TIMES[cfg.time].name} · ${WEATHERS[cfg.wx].name}`, pick(TIPS)); await nf(60);
      this.teardown(); UI.loadStep(.15, 'Raising the arena'); await nf();
      resolveQuality(); G.dyn = 1; G.lowT = 0; resize(); G.ren.shadowMap.enabled = G.q.sh > 0;
      const W = G.world = new World(cfg.map, cfg.time, cfg.wx); W.build(); UI.loadStep(.55, 'Waking ' + MON[cfg.player].name); await nf();
      const sp = W.spawns, a = sp[0], b = sp[1], yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
      const p = new Mon(cfg.player, 0, a[0], a[2], yaw); p.isPlayer = true; G.mons.push(p); G.player = p;
      if (cfg.pHp) { p.hpMax *= cfg.pHp; p.hp = p.hpMax; } p.out *= cfg.pOut || 1; p.inn = cfg.pInn || 1; if (cfg.pEn) p.en = Math.min(100, p.en + cfg.pEn);
      UI.loadStep(.8, cfg.enemy ? 'Waking ' + MON[cfg.enemy].name : 'Scrambling the military'); await nf();
      if (cfg.enemy) { const D = DIFF[cfg.diff], e = new Mon(cfg.enemy, 1, b[0], b[2], yaw + PI); G.mons.push(e); e.out *= D.out * (cfg.eOut || 1); e.inn = D.inn * (cfg.eInn || 1); if (cfg.eHp) { e.hpMax *= cfg.eHp; e.hp = e.hpMax; } this.ais = [new AI(e, cfg.diff)]; }
      else Units.init();
      UI.loadStep(1, 'Ready'); await nf();
      Cam.mode = 'play'; Cam.reset(p); Cam.introT = cfg.enemy ? 2.6 : 1.2;
      G.match = this.makeMatch(cfg); G.t = 0; G.state = 'play'; G.paused = false; Aud.musicOn = true; Aud.tgtInten = .4; UI.loadDone(); UI.hud(true);
      if (!IS_TOUCH && !G.test) Input.lock();
      Aud.roar(cfg.player, .8); if (cfg.enemy) later(1.1, () => Aud.roar(cfg.enemy, .7));
      UI.banner(cfg.enemy ? vs : 'SURVIVE', 2.4);
    } catch (err) { console.error(err); UI.fatal('The arena failed to load. ' + (err && err.message || '')); } finally { this.busy = false; }
  },
  makeMatch(cfg) {
    const M = {
      mode: cfg.mode, t: 0, locked: true, over: false, endT: 0, time: 180, st: { dealt: 0, taken: 0, wrecked: 0, kills: 0 }, wave: 0, score: 0, phase: 'intro', phT: cfg.enemy ? 2.6 : 1.2, heat: 0,
      onDamage(m, dmg, src) { if (m.isPlayer) { this.st.taken += dmg; } else if (src && src.isPlayer) this.st.dealt += dmg; this.heat = Math.min(1, this.heat + dmg / 200); },
      onCollapse() { this.st.wrecked++; if (cfg.mode === 'survival') this.score += 25; },
      onUnitKill(u, src) { this.st.kills++; this.score += u.d.pts; this.heat = Math.min(1, this.heat + .15); UI.pop(u, '+' + u.d.pts); },
      onDeath(m) { if (this.over) return; if (m.isPlayer) Game.finish(false, 'ko'); else if (!G.mons.some(o => o.team === 1 && !o.dead)) Game.finish(true, 'ko'); }
    };
    return M;
  },
  pause(on) { if (G.state !== 'play' || (G.match && G.match.over)) return; G.paused = on; UI.pause(on); if (on) { Input.unlock(); Input.reset(); } else if (!IS_TOUCH) Input.lock(); if (Aud.ok) Aud.master.gain.value = on ? SET.vol * .35 : SET.vol; },
  finish(win, how) { const M = G.match; if (!M || M.over) return; M.over = true; M.win = win; M.how = how; M.endT = how === 'ko' ? 3.2 : 1.6; G.ts = how === 'ko' ? .3 : 1; M.locked = !win || how !== 'ko'; UI.banner(how === 'time' ? 'TIME' : win ? 'VICTORY' : 'DEFEATED', 3); Aud.play(win ? 'win' : 'lose', .9); Aud.tgtInten = .1; },
  // per-frame match rules
  update(dt, rdt) {
    const M = G.match, cfg = this.cfg, p = G.player; if (!M) return; M.t += dt; M.heat = Math.max(0, M.heat - dt * .12);
    if (M.over) { M.endT -= rdt; if (M.endT <= 0 && G.state === 'play') this.results(); return; }
    if (M.phase === 'intro') { M.phT -= dt; if (M.phT <= 0) { M.phase = cfg.mode === 'survival' ? 'break' : 'fight'; M.phT = 2; M.locked = false; if (cfg.mode !== 'survival') UI.banner('FIGHT', 1.1); } return; }
    if (cfg.mode === 'survival') {
      if (M.phase === 'break') { M.phT -= dt; if (M.phT <= 0) { M.wave++; M.phase = 'wave'; this.spawnWave(M.wave); } }
      else if (!G.units.some(u => !u.dead)) { M.phase = 'break'; M.phT = 7; M.score += 250 * M.wave; const heal = p.hpMax * .2; p.hp = Math.min(p.hpMax, p.hp + heal); p.stam = 100; FX.ring(p.pos, 10, p.def.r * 2.4, .8, 0x7dffb0); UI.banner(`WAVE ${M.wave} CLEARED  ·  +${Math.round(heal)} HEALTH`, 3); Aud.play('uiBig', .8); }
      Aud.tgtInten = clamp(.35 + M.wave * .05 + M.heat * .3 + (1 - p.hp / p.hpMax) * .25, .2, 1);
    } else {
      M.time -= dt; const e = G.mons.find(m => m.team === 1);
      if (M.time <= 0) { const pf = p.hp / p.hpMax, ef = e.hp / e.hpMax; this.finish(pf >= ef, 'time'); }
      Aud.tgtInten = clamp(.38 + M.heat * .3 + (1 - Math.min(p.hp / p.hpMax, e.hp / e.hpMax)) * .42, .2, 1);
    }
  },
  spawnWave(n) {
    const W = G.world, water = W.water != null, L = []; let budget = 4 + n * 2.4;
    const types = [['tank', 1, 1, 3], ['art', 2, 2, 2], ['heli', 2, 3, 3], ['jet', 3, 5, 2]]; if (water) types.push(['ship', 5, 4, 1.5], ['sub', 4, 6, 1.5]);
    const av = types.filter(t => n >= t[2]); let guard = 0;
    while (budget > 0 && L.length < 20 && guard++ < 200) { const t = av[(Math.random() * av.length) | 0]; if (Math.random() * 3 > t[3]) continue; if (t[1] <= budget) { L.push(t[0]); budget -= t[1]; } else if (budget < 1.5) { L.push('tank'); budget -= 1; } }
    const newT = types.find(t => t[2] === n); if (newT && !L.includes(newT[0])) L.push(newT[0]);
    let ships = 0;
    for (const t of L) {
      if (t === 'ship' || t === 'sub') { const s = ships < 4 ? Units.waterSpot(t === 'ship' ? 330 : 240, 640) : null; if (s) { ships++; Units.spawn(t, s[0], s[1], n); continue; } const g = Units.landSpot(330, 480); Units.spawn('tank', g[0], g[1], n); }
      else if (t === 'heli' || t === 'jet') { const a = rnd(TAU); Units.spawn(t, Math.cos(a) * 620, Math.sin(a) * 620, n); }
      else { const g = Units.landSpot(t === 'art' ? 400 : 300, t === 'art' ? 500 : 470); Units.spawn(t, g[0], g[1], n); }
    }
    const names = [...new Set(L)].map(t => UNITS[t].n + 's').join(', '); UI.banner(`WAVE ${n}  ·  ${names}`, 3); Aud.play('siren', .6); Aud.play('warn', .7);
  },
  results() {
    const M = G.match, cfg = this.cfg, p = G.player; G.state = 'results'; Input.unlock(); Input.reset(); UI.hud(false); G.ts = 1;
    const R = { win: M.win, how: M.how, mode: cfg.mode, st: M.st, t: M.t, wave: M.wave, score: M.score, cfg };
    if (cfg.mode === 'survival') { const key = 'surv', b = Save.d.best[key] || { wave: 0, score: 0 }; R.best = M.score > b.score; R.prev = b; if (R.best) Save.d.best[key] = { wave: Math.max(0, M.wave - 1), score: M.score, mon: cfg.player, map: cfg.map }; const k2 = 'surv_' + cfg.player, b2 = Save.d.best[k2] || 0; if (M.score > b2) Save.d.best[k2] = M.score; Save.store(); }
    else if (cfg.mode === 'quick') { if (M.win) { Save.d.wins = (Save.d.wins || 0) + 1; Save.store(); } }
    else if (cfg.mode === 'campaign') Campaign.battleDone(M.win, R);
    UI.results(R);
  },
  quick(player, o = {}) { const en = o.enemy && o.enemy !== 'random' ? o.enemy : pick(ROSTER.filter(i => i !== player)); const map = o.map && o.map !== 'random' ? o.map : pick(MAP_IDS); return this.start({ mode: 'quick', player, enemy: en, map, time: o.time && o.time !== 'random' ? o.time : pick(Object.keys(TIMES)), wx: o.wx && o.wx !== 'random' ? o.wx : pick(Object.keys(WEATHERS)), diff: o.diff != null ? o.diff : SET.diff }); },
  survival(player, o = {}) { return this.start({ mode: 'survival', player, enemy: null, map: o.map && o.map !== 'random' ? o.map : pick(MAP_IDS), time: o.time && o.time !== 'random' ? o.time : pick(Object.keys(TIMES)), wx: o.wx && o.wx !== 'random' ? o.wx : pick(Object.keys(WEATHERS)), diff: SET.diff }); }
};

/* ---------------- campaign: conquer the map ---------------- */
const REGIONS = [
  { n: 'Frostgate', x: 12, y: 11, map: 'base', time: 'dawn', wx: 'fog', bonus: 'arm' }, { n: 'Ironspine Range', x: 36, y: 9, map: 'base', time: 'day', wx: 'clear', bonus: 'dmg' }, { n: 'Vantage', x: 61, y: 10, map: 'base', time: 'night', wx: 'storm', bonus: 'en' }, { n: 'Cold Harbor', x: 87, y: 12, map: 'harbor', time: 'dawn', wx: 'rain', bonus: 'hp' },
  { n: 'Thornwall', x: 15, y: 30, map: 'volcano', time: 'day', wx: 'rain', bonus: 'hp' }, { n: 'Meridian Sprawl', x: 39, y: 29, map: 'city', time: 'night', wx: 'clear', bonus: 'dmg' }, { n: 'Lanternmarsh', x: 63, y: 31, map: 'city', time: 'sunset', wx: 'fog', bonus: 'arm' }, { n: 'Greywater Sound', x: 86, y: 31, map: 'harbor', time: 'sunset', wx: 'clear', bonus: 'en' },
  { n: 'Emberfold', x: 11, y: 49, map: 'volcano', time: 'sunset', wx: 'clear', bonus: 'dmg' }, { n: 'Caldera Chain', x: 36, y: 50, map: 'volcano', time: 'night', wx: 'storm', bonus: 'en' }, { n: 'Saltglass Flats', x: 60, y: 50, map: 'city', time: 'day', wx: 'storm', bonus: 'hp' }, { n: 'Sunken Mile', x: 87, y: 50, map: 'harbor', time: 'night', wx: 'fog', bonus: 'arm' }
];
REGIONS.forEach((r, i) => { r.nb = []; const c = i % 4, row = (i / 4) | 0; if (c > 0) r.nb.push(i - 1); if (c < 3) r.nb.push(i + 1); if (row > 0) r.nb.push(i - 4); if (row < 2) r.nb.push(i + 4); });
const BONUS = { hp: ['+8% health', 'pHp', .08], dmg: ['+6% damage', 'pOut', .06], en: ['+18 starting energy', 'pEn', 18], arm: ['5% less damage taken', 'pInn', -.05] };
const STORY = {
  intro: m => [`The old wards failed in a single night, and the deep places of the world opened.`, `Eighteen titans woke. Three of them have already claimed a corner of the map, and the rest guard whatever ground they woke on.`, `${m} rises at Emberfold with nothing but hunger and one small territory. Take a neighbouring region, hold what you take, and leave no rival standing.`],
  first: (m, r) => [`${r} falls quiet. Its guardian sinks back into the earth, and the land answers to ${m} now.`, `Every region you hold makes you stronger. Your rivals are learning the same lesson.`],
  half: m => [`Half the world lies in the shadow of ${m}.`, `The rivals that remain have stopped fighting each other. They are watching you.`],
  rival: (m, x) => [`${x} has no ground left to stand on. It slips beneath the sea and does not rise again.`, `One fewer voice answers when ${m} roars.`],
  lost: (m, r) => [`${r} is torn away. ${m} retreats to lick its wounds.`],
  win: m => [`The last rival falls, and the map goes silent from Frostgate to the Sunken Mile.`, `There is one roar left in the world. It belongs to ${m}.`, `THUNDER DOMINION.`],
  lose: m => [`${m} has no territory left. The sea closes over it, and the world belongs to others.`, `Titans sleep. They do not forgive.`]
};
const Campaign = {
  s: null,
  has() { return !!(Save.d.camp && Save.d.camp.owner && !Save.d.camp.done); },
  create(mon, diff) {
    const others = ROSTER.filter(i => i !== mon).sort(() => Math.random() - .5), rivals = others.slice(0, 3), owner = REGIONS.map(() => -1), guard = REGIONS.map((r, i) => others[3 + (i % (others.length - 3))]);
    owner[8] = 0; owner[3] = 1; owner[0] = 2; owner[11] = 3;
    this.s = Save.d.camp = { mon, diff, rivals, owner, guard, turn: 1, log: ['Your territory is marked in gold. Pick a neighbouring region to attack.'], flags: {}, done: false, battles: 0 }; Save.store(); return this.s;
  },
  load() { this.s = Save.d.camp; return this.s; },
  save() { Save.d.camp = this.s; Save.store(); },
  name(o) { const s = this.s; return o === 0 ? MON[s.mon].name : o > 0 ? MON[s.rivals[o - 1]].name : 'Wild'; },
  count(o) { return this.s.owner.filter(x => x === o).length; },
  targets(o) { const s = this.s, out = new Set(); s.owner.forEach((ow, i) => { if (ow === o) for (const n of REGIONS[i].nb) if (s.owner[n] !== o) out.add(n); }); return [...out]; },
  defender(i) { const s = this.s, o = s.owner[i]; return o > 0 ? s.rivals[o - 1] : s.guard[i]; },
  bonuses() { const s = this.s, b = { pHp: 1, pOut: 1, pEn: 0, pInn: 1 }, list = []; s.owner.forEach((o, i) => { if (o === 0) { const B = BONUS[REGIONS[i].bonus]; b[B[1]] += B[2]; } }); return b; },
  cfg(i, defend) { const s = this.s, r = REGIONS[i], o = defend ? this.s.pending.by : s.owner[i], enemy = defend ? s.rivals[o - 1] : this.defender(i), n = o > 0 ? this.count(o) : 0, b = this.bonuses(); return Object.assign({ mode: 'campaign', player: s.mon, enemy, map: r.map, time: r.time, wx: r.wx, diff: s.diff, eOut: o > 0 ? 1 + Math.min(.24, .04 * (n - 1)) : .92, eHp: o > 0 ? 1 + Math.min(.2, .03 * (n - 1)) : .9, region: i, defend: !!defend }, b); },
  attack(i) { this.cur = { i, defend: false }; Game.start(this.cfg(i, false)); },
  defend() { const p = this.s.pending; this.cur = { i: p.i, defend: true, by: p.by }; Game.start(this.cfg(p.i, true)); },
  // called from Game.results
  battleDone(win, R) {
    const s = this.s, c = this.cur, r = REGIONS[c.i], me = MON[s.mon].name; s.battles++; R.story = null; R.region = r.n;
    if (c.defend) { if (win) s.log.unshift(`You held ${r.n} against ${this.name(c.by)}.`); else { s.owner[c.i] = c.by; s.log.unshift(`${this.name(c.by)} took ${r.n} from you.`); R.story = STORY.lost(me, r.n); } this.s.pending = null; }
    else if (win) { const prev = s.owner[c.i]; s.owner[c.i] = 0; s.log.unshift(`You conquered ${r.n}. ${BONUS[r.bonus][0]}.`); if (!s.flags.first) { s.flags.first = 1; R.story = STORY.first(me, r.n); } if (prev > 0 && this.count(prev) === 0) { R.story = STORY.rival(me, this.name(prev)); s.log.unshift(`${this.name(prev)} is eliminated.`); } if (!s.flags.half && this.count(0) >= 6) { s.flags.half = 1; R.story = (R.story || []).concat(STORY.half(me)); } }
    else s.log.unshift(`Your attack on ${r.n} failed.`);
    if (this.count(0) === 0) { s.done = true; R.final = 'lose'; R.story = STORY.lose(me); }
    else if (this.count(0) === REGIONS.length) { s.done = true; R.final = 'win'; R.story = STORY.win(me); Save.d.best.camp = (Save.d.best.camp || 0) + 1; }
    else if (!c.defend) this.rivalTurn();
    else this.rivalTurn(c.by);
    s.log.length = Math.min(s.log.length, 7); this.save();
  },
  skip() { this.s.log.unshift('You held your ground this turn.'); this.rivalTurn(); this.save(); },
  // every rival still alive makes one move; at most one of them comes for the player
  rivalTurn(after) {
    const s = this.s; let start = 1; if (after) start = after + 1; else { s.turn++; this.s.pending = null; }
    for (let o = start; o <= 3; o++) {
      if (this.count(o) === 0 || Math.random() > .8) continue; const T2 = this.targets(o); if (!T2.length) continue;
      const neutral = T2.filter(i => s.owner[i] === -1), mine = T2.filter(i => s.owner[i] === 0), theirs = T2.filter(i => s.owner[i] > 0); let pickI = -1; const r = Math.random();
      if (mine.length && !after && !this.s.pending && s.turn > 2 && r < .34 + .03 * this.count(0)) { pickI = pick(mine); this.s.pending = { i: pickI, by: o }; s.log.unshift(`${this.name(o)} is marching on ${REGIONS[pickI].n}!`); this.save(); return; }
      if (neutral.length && r < .85) { pickI = pick(neutral); if (Math.random() < .62) { s.owner[pickI] = o; s.log.unshift(`${this.name(o)} seized ${REGIONS[pickI].n}.`); } }
      else if (theirs.length) { pickI = pick(theirs); const d = s.owner[pickI]; if (Math.random() < .42 + .04 * (this.count(o) - this.count(d))) { s.owner[pickI] = o; s.log.unshift(`${this.name(o)} took ${REGIONS[pickI].n} from ${this.name(d)}.`); if (this.count(d) === 0) s.log.unshift(`${this.name(d)} is eliminated.`); } }
    }
  }
};

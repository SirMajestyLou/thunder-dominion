/* =====================================================================
   MAIN — boot, the frame loop, hit-pause, dynamic resolution
   ===================================================================== */
G.test = /[?&]test/.test(location.search);
initRenderer(); FX.init(); Proj.init(); UI.init(); Input.init();
function tick(dt, rdt) {
  const st = G.state;
  if (st === 'play' && !G.paused) {
    Input.apply(rdt); let s = dt * G.ts; if (G.hitPause > 0) { G.hitPause -= rdt; s *= .06; }
    G.t += s; for (const a of Game.ais) a.update(s); for (const m of G.mons) m.update(s); Units.update(s); Proj.update(s); FX.update(s); G.world.update(s); Sched.run(); Game.update(s, rdt);
  } else if ((st === 'menu' || st === 'results') && G.world) {
    G.t += dt; for (const m of G.mons) { m.inp.mx = m.inp.mz = 0; m.inp.defend = 0; m.update(dt); } if (st === 'results') { Units.update(dt); Proj.update(dt); } FX.update(dt); G.world.update(dt); Sched.run();
  }
}
let _last = performance.now(), _pt = 0, _good = 0, _fc = 0;
function perf(rdt) {
  G.fpsAvg = lerp(G.fpsAvg, 1 / Math.max(rdt, .001), .04); _pt += rdt; if (_pt < 1 || G.state !== 'play' || G.paused) { if (_pt >= 1) _pt = 0; return; } _pt = 0;
  const f = G.fpsAvg, lim = G.auto ? 50 : 31;
  if (f < lim) { _good = 0; if (G.dyn > .5) { G.dyn = Math.max(.5, G.dyn - (f < 35 ? .15 : .08)); resize(); } else if (f < 36 && G.ren.shadowMap.enabled) { G.ren.shadowMap.enabled = false; if (G.world && G.world.sun) G.world.sun.castShadow = false; G.scene.traverse(o => { if (o.material && o.material.isMaterial) o.material.needsUpdate = true; }); } }
  else if (f > 57 && G.dyn < 1 && ++_good >= 5) { _good = 0; G.dyn = Math.min(1, G.dyn + .06); resize(); }
}
function frame(now) {
  if (!G.test) requestAnimationFrame(frame);
  const rdt = Math.min(.05, Math.max(.001, (now - _last) / 1000)); _last = now; G.rt += rdt; G.dt = rdt;
  try { tick(rdt, rdt); if (G.world && G.state !== 'loading') { Cam.update(rdt); const sm = G.ren.shadowMap; if (G.qName === 'medium' || G.qName === 'low') { sm.autoUpdate = false; sm.needsUpdate = (_fc++ & 1) === 0; } else sm.autoUpdate = true; G.ren.render(G.scene, G.cam); } UI.update(); Aud.music(); perf(rdt); }
  catch (e) { if (!G.err) { G.err = e; console.error(e); UI.fatal(e.message || String(e)); } }
}
window.__TD = { BAL, G, MON, Mon, World, FX, T, Aud, Proj, Sched, ROSTER, Game, UI, Input, Cam, Campaign, Units, AI, Save, SET, MAPS, REGIONS, tick, frame,
  setup(map = 'base', time = 'day', wx = 'clear') { Game.teardown(); G.world = new World(map, time, wx); G.world.build(); G.state = 'test'; },
  spawn(id, x = 0, z = 0, yaw = 0, team = 0) { const m = new Mon(id, team, x, z, yaw); G.mons.push(m); return m; },
  step(dt = 1 / 60, n = 1) { for (let i = 0; i < n; i++) { if (G.state === 'test') { G.t += dt; for (const a of Game.ais) a.update(dt); for (const m of G.mons) m.update(dt); Units.update(dt); Proj.update(dt); FX.update(dt); G.world.update(dt); Sched.run(); } else { G.rt += dt; tick(dt, dt); } } },
  view(m, ang, dist, h, ty) { const c = G.cam; c.position.set(m.pos.x + Math.sin(ang) * dist, m.pos.y + h, m.pos.z + Math.cos(ang) * dist); c.lookAt(m.pos.x, m.pos.y + (ty == null ? m.def.ht * .5 : ty), m.pos.z); },
  render() { G.ren.render(G.scene, G.cam); }
};
(async () => {
  UI.loading('THUNDER DOMINION', '', 'Waking the titans'); await nf(60);
  try { await Game.stage(pick(ROSTER)); UI.stack = ['title']; UI.go('title', true); } catch (e) { console.error(e); UI.fatal(e.message || String(e)); }
  _last = performance.now(); if (!G.test) requestAnimationFrame(frame);
})();

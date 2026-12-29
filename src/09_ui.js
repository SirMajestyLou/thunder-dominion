/* =====================================================================
   UI — menus, live monster viewer panels, HUD, touch controls, results
   ===================================================================== */
const STAT_N = ['Power', 'Speed', 'Armor', 'Range'];
const KEYCAP = [['light', 'LMB'], ['heavy', 'RMB'], ['ranged', 'Q'], ['close', 'E'], ['special', 'R'], ['ult', 'F'], ['dodge', 'Shift'], ['move', 'Space'], ['defend', 'Ctrl']];
const OWN_COL = ['#ffc24a', '#ff5a47', '#6ac8ff', '#c58aff'];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const UI = {
  stack: [], opt: { enemy: 'random', map: 'random', time: 'random', wx: 'random', diff: SET.diff }, mode: 'quick', sel: null, last: {}, popT: new Map(),
  init() {
    const tb = (a, l) => `<div class="tb tb-${a}" data-a="${a}"><span>${l}</span></div>`;
    $('ui').innerHTML = `
<div id="hud" class="hide">
  <div id="xh"><i></i></div>
  <div id="eb"><div class="nm"><span id="enm"></span><em id="est"></em></div><div class="bar hp"><i id="ehg"></i><b id="eh"></b></div><div class="bar po"><b id="ep"></b></div></div>
  <div id="tm"></div><div id="sv"></div>
  <div id="pb"><div class="nm"><span id="pnm"></span><em id="pst"></em></div><div class="bar hp"><i id="phg"></i><b id="ph"></b></div><div class="bar st"><b id="ps"></b></div><div class="bar en"><b id="pe"></b></div><div id="pu">ULTIMATE READY</div></div>
  <div id="ab"></div><div id="bn"></div><div id="uf"></div><div id="ar"><i></i></div><div id="pops"></div><div id="mc"></div>
</div>
<div id="tc" class="hide"><div id="stk"><i></i></div>${tb('light', 'LIGHT')}${tb('heavy', 'HEAVY')}${tb('ranged', 'RANGED')}${tb('close', 'CLOSE')}${tb('special', 'SPECIAL')}${tb('ult', 'ULT')}${tb('dodge', 'DODGE')}${tb('move', 'MOVE')}${tb('defend', 'GUARD')}${tb('pause', 'II')}</div>
<div id="scr"></div>
<div id="sum" class="hide">SUMMONING</div>
<div id="load" class="hide"><div class="lw"><div class="lt" id="lt"></div><div class="ls" id="ls"></div><div class="lbar"><b id="lb"></b></div><div class="lst" id="lst"></div><div class="ltip" id="ltip"></div></div></div>
<div id="rot" class="hide"><div><div class="ri"></div>ROTATE YOUR PHONE<small>Thunder Dominion plays in landscape.</small></div></div>
<div id="fatal" class="hide"></div>`;
    $('ab').innerHTML = KEYCAP.map(([a, k]) => `<div class="ac" data-a="${a}"><kbd>${k}</kbd><div><span></span><em></em></div></div>`).join('');
    document.body.classList.toggle('touch', IS_TOUCH); this.css();
    $('scr').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; Aud.init(); Aud.play('ui', .5); const [fn, ...args] = b.dataset.act.split(':'); if (this.act[fn]) this.act[fn].apply(this, args); });
    $('scr').addEventListener('input', e => { const t = e.target; if (t.dataset.set) { SET[t.dataset.set] = parseFloat(t.value); this.applySet(); const o = t.parentNode.querySelector('output'); if (o) o.textContent = Math.round(t.value * 100) + '%'; } });
    window.addEventListener('resize', () => this.orient()); this.orient();
  },
  css() { document.documentElement.style.setProperty('--bs', (60 * SET.btn) + 'px'); },
  applySet() { Save.store(); Aud.setVol(); this.css(); },
  orient() { const bad = IS_TOUCH && window.innerHeight > window.innerWidth * 1.05; $('rot').classList.toggle('hide', !bad); if (bad && G.state === 'play' && !G.paused) Game.pause(true); },
  /* ---------- screens ---------- */
  go(name, keep) { if (!keep) this.stack.push(name); const s = $('scr'); s.className = 's-' + name; s.innerHTML = this.scr[name].call(this); s.scrollTop = 0; Cam.shift = name === 'title' ? .3 : 0; if (this.after[name]) this.after[name].call(this); },
  back() { if (G.state === 'play' && !G.paused) return; if (this.stack.length < 2) return; this.stack.pop(); Aud.play('ui', .4); this.go(this.stack[this.stack.length - 1], true); },
  clear() { $('scr').innerHTML = ''; $('scr').className = ''; },
  seg(label, key, opts, cur, act = 'opt') { return `<div class="row"><label>${label}</label><div class="seg">${opts.map(([v, l]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" data-act="${act}:${key}:${v}">${l}</button>`).join('')}</div></div>`; },
  scr: {
    title() {
      const b = Save.d.best.surv; return `<div class="tw"><div class="logo"><small>A GIANT MONSTER BRAWLER</small><h1>THUNDER<br>DOMINION</h1></div>
<nav class="menu"><button data-act="mode:quick"><b>Quick Battle</b><span>One on one, any monster, any arena</span></button><button data-act="mode:survival"><b>Survival</b><span>Endless military waves${b ? ' · best ' + b.score : ''}</span></button><button data-act="mode:campaign"><b>Campaign</b><span>${Campaign.has() ? 'Continue your conquest of the world' : 'Conquer the world, region by region'}</span></button><div class="mrow"><button data-act="go:controls">Controls</button><button data-act="go:settings">Settings</button></div></nav>
<div class="foot">18 monsters · 4 arenas · drag to turn the monster${Save.d.wins ? ' · ' + Save.d.wins + ' quick battle wins' : ''}</div></div>`;
    },
    campgate() { const s = Save.d.camp; return `<div class="panel mid"><h2>Campaign</h2><p>You have a conquest in progress as <b>${MON[s.mon].name}</b>, turn ${s.turn}, holding ${s.owner.filter(o => o === 0).length} of ${REGIONS.length} regions.</p><div class="btns"><button class="pri" data-act="campCont">Continue</button><button data-act="campNew">Start over</button><button data-act="back">Back</button></div></div>`; },
    select() {
      return `<div class="sl scroll"><h3>${{ quick: 'Quick Battle', survival: 'Survival', campaign: 'Campaign' }[this.mode]} · choose your monster</h3><div class="grid">${ROSTER.map(id => `<button class="mb" data-id="${id}" data-act="pick:${id}"><i style="background:#${MON[id].glow.toString(16).padStart(6, '0')}"></i>${MON[id].name}</button>`).join('')}</div></div>
<div class="sr scroll" id="sr"></div><div class="sbtn"><button data-act="back">Back</button><button class="pri" data-act="confirm">Choose</button></div>`;
    },
    setup() {
      const o = this.opt, R = [['random', 'Random']], q = this.mode === 'quick';
      return `<div class="panel mid wide scroll"><h2>${q ? 'Quick Battle' : 'Survival'} · ${MON[this.sel].name}</h2>
${q ? `<div class="row"><label>Opponent</label><div class="cyc"><button data-act="cyc:-1">‹</button><span id="oppn">${o.enemy === 'random' ? 'Random' : MON[o.enemy].name}</span><button data-act="cyc:1">›</button></div></div>` : ''}
${this.seg('Arena', 'map', R.concat(MAP_IDS.map(i => [i, MAPS[i].name])), o.map)}
${this.seg('Time', 'time', R.concat(Object.keys(TIMES).map(i => [i, TIMES[i].name])), o.time)}
${this.seg('Weather', 'wx', R.concat(Object.keys(WEATHERS).map(i => [i, WEATHERS[i].name])), o.wx)}
${q ? this.seg('Difficulty', 'diff', DIFF.map((d, i) => [i, d.n]), o.diff) : ''}
<p class="note" id="note">${this.note()}</p><div class="btns"><button data-act="back">Back</button><button class="pri" data-act="fight">${q ? 'Fight' : 'Begin'}</button></div></div>`;
    },
    settings() {
      const sl = (label, key, min, max) => `<div class="row"><label>${label}</label><div class="sld"><input type="range" data-set="${key}" min="${min}" max="${max}" step="0.05" value="${SET[key]}"><output>${Math.round(SET[key] * 100)}%</output></div></div>`;
      return `<div class="panel mid wide scroll"><h2>Settings</h2>
${this.seg('Graphics', 'quality', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']], SET.quality, 'set')}
${sl('Volume', 'vol', 0, 1)}${sl('Music', 'music', 0, 1)}${sl('Aim sensitivity', 'sens', .3, 2.5)}${sl('Screen shake', 'shake', 0, 1.5)}
${this.seg('Difficulty', 'diff', DIFF.map((d, i) => [i, d.n]), SET.diff, 'set')}
${this.seg('Vertical aim', 'invY', [[0, 'Normal'], [1, 'Inverted']], SET.invY, 'set')}
${sl('Touch button size', 'btn', .7, 1.4)}
${this.seg('Move hints', 'hints', [[1, 'On'], [0, 'Off']], SET.hints, 'set')}
<p class="note">Auto picks a level for this device and lowers resolution by itself if the frame rate drops. Graphics changes apply fully at the start of the next battle.</p>
<div class="btns"><button class="pri" data-act="back">Done</button></div></div>`;
    },
    controls() {
      const pc = [['W A S D', 'Move'], ['Mouse', 'Aim (click the game to capture the pointer)'], ['Left click', 'Light attack'], ['Right click', 'Heavy attack'], ['Q', 'Ranged attack, fired at the crosshair'], ['E', 'Close-range move'], ['R', 'Area special (needs energy)'], ['F', 'Ultimate (needs full energy)'], ['Shift', 'Dodge'], ['Space', 'Unique movement'], ['Ctrl or C', 'Hold to guard'], ['Esc or P', 'Pause']];
      const tc = [['Left thumb', 'Drag anywhere on the left to move'], ['Right thumb', 'Drag on the right to aim'], ['LIGHT / HEAVY', 'Basic attacks'], ['RANGED', 'Fires at the crosshair'], ['CLOSE', 'Close-range move'], ['SPECIAL / ULT', 'Spend energy'], ['DODGE / MOVE', 'Evade, or use unique movement'], ['GUARD', 'Hold to defend'], ['II', 'Pause']];
      const T2 = (h, L) => `<div class="ctl"><h3>${h}</h3>${L.map(([k, v]) => `<div><kbd>${k}</kbd><span>${v}</span></div>`).join('')}</div>`;
      return `<div class="panel mid wide scroll"><h2>Controls</h2><div class="cols">${IS_TOUCH ? T2('Touch', tc) + T2('Keyboard and mouse', pc) : T2('Keyboard and mouse', pc) + T2('Touch', tc)}</div>
<p class="note">There is no lock-on. Attacks go where the crosshair points, and an arrow at the screen edge shows where an off-screen enemy is. Light attacks are fast, heavy attacks break poise, and a staggered monster takes extra damage. Keep C in mind for guarding: in some browsers Ctrl with W closes the tab.</p>
<div class="btns"><button class="pri" data-act="back">Done</button></div></div>`;
    },
    moves() {
      const id = (G.player && G.player.id) || this.sel, d = MON[id], K = { light: ['LMB', 'LIGHT'], heavy: ['RMB', 'HEAVY'], close: ['E', 'CLOSE'], ranged: ['Q', 'RANGED'], special: ['R', 'SPECIAL'], ult: ['F', 'ULT'], move: ['Space', 'MOVE'], defend: ['Ctrl', 'GUARD'] };
      return `<div class="panel mid wide scroll"><h2>${d.name} · moves</h2><div class="mvl">${TIP_KEYS.map(k => `<div><kbd>${K[k][IS_TOUCH ? 1 : 0]}</kbd><div><b>${esc(moveName(id, k))}</b>${TIP_KEYS.indexOf(k) < 6 && moveCost(id, k) ? `<i>${moveCost(id, k)}</i>` : ''}<span>${esc(moveTip(id, k))}</span></div></div>`).join('')}</div>
<p class="note">${d.weakTxt}. Heavy attacks and specials drain the enemy's poise bar; when it empties the enemy is staggered and takes extra damage. Energy fills as you deal and take damage.</p>
<div class="btns"><button class="pri" data-act="back">Done</button></div></div>`;
    },
    pause() { return `<div class="panel mid"><h2>Paused</h2><div class="btns col"><button class="pri" data-act="resume">Resume</button><button data-act="go:moves">Moves</button><button data-act="go:controls">Controls</button><button data-act="go:settings">Settings</button><button data-act="restart">Restart battle</button><button data-act="quit">${this.mode === 'campaign' ? 'Retreat to the map' : 'Quit to menu'}</button></div></div>`; },
    results() {
      const R = this.R, c = R.cfg, p = MON[c.player].name, surv = R.mode === 'survival', tt = surv ? 'OVERRUN' : R.how === 'time' ? (R.win ? 'VICTORY ON TIME' : 'DEFEAT ON TIME') : R.win ? 'VICTORY' : 'DEFEATED';
      const mmss = t => `${(t / 60) | 0}:${String((t % 60) | 0).padStart(2, '0')}`, rows = surv ? [['Waves cleared', Math.max(0, R.wave - 1)], ['Score', R.score], ['Units destroyed', R.st.kills], ['Buildings destroyed', R.st.wrecked], ['Time survived', mmss(R.t)], ['Best score', (R.best ? R.score + ' · new record' : R.prev.score)]] : [['Damage dealt', Math.round(R.st.dealt)], ['Damage taken', Math.round(R.st.taken)], ['Buildings destroyed', R.st.wrecked], ['Battle time', mmss(R.t)]];
      return `<div class="panel mid res ${R.win && !surv ? 'win' : 'loss'}"><small>${surv ? p + ' · ' + MAPS[c.map].name : p + ' vs ' + MON[c.enemy].name + (R.region ? ' · ' + R.region : '')}</small><h1>${tt}</h1><table>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>
<div class="btns">${R.mode === 'campaign' ? `<button class="pri" data-act="campNext">Continue</button>` : `<button class="pri" data-act="rematch">${surv ? 'Try again' : 'Rematch'}</button><button data-act="reselect">Change monster</button><button data-act="menu">Menu</button>`}</div></div>`;
    },
    story() { return `<div class="panel mid story"><div id="stx">${this.storyL.map(l => `<p>${esc(l)}</p>`).join('')}</div><div class="btns"><button class="pri" data-act="storyNext">Continue</button></div></div>`; },
    camp() {
      const s = Campaign.s, tg = s.pending ? [] : Campaign.targets(0), bon = Campaign.bonuses(), sel = this.creg, P = s.pending;
      let svg = `<svg viewBox="0 0 100 62" preserveAspectRatio="xMidYMid meet"><defs><filter id="gl"><feGaussianBlur stdDeviation=".8"/></filter></defs><path class="land" d="M4 9 Q12 2 26 5 T50 3 T76 5 T95 9 Q99 20 95 31 T96 52 Q90 60 76 57 T50 59 T24 57 T5 53 Q1 42 5 31 T4 9Z"/>`;
      REGIONS.forEach((r, i) => { for (const n of r.nb) if (n > i) { const q = REGIONS[n]; svg += `<line x1="${r.x}" y1="${r.y}" x2="${q.x}" y2="${q.y}" class="${(s.owner[i] === 0) !== (s.owner[n] === 0) ? 'front' : ''}"/>`; } });
      REGIONS.forEach((r, i) => { const o = s.owner[i], colr = o < 0 ? '#59606b' : OWN_COL[o], can = tg.includes(i), pend = P && P.i === i; svg += `<g class="rg ${can ? 'can' : ''} ${sel === i ? 'sel' : ''} ${pend ? 'pend' : ''}" data-act="reg:${i}"><circle cx="${r.x}" cy="${r.y}" r="7.5" class="hitc"/>${can || pend ? `<circle cx="${r.x}" cy="${r.y}" r="6.2" class="pulse"/>` : ''}<circle cx="${r.x}" cy="${r.y}" r="4.6" fill="${colr}" class="dot"/><text x="${r.x}" y="${r.y + 8.6}">${r.n}</text><text x="${r.x}" y="${r.y + 1.1}" class="ic">${{ city: 'C', harbor: 'H', base: 'M', volcano: 'V' }[r.map]}</text></g>`; });
      svg += '</svg>';
      let info;
      if (P) { const r = REGIONS[P.i]; info = `<h3 class="warn">${r.n} is under attack</h3><p><b>${Campaign.name(P.by)}</b> is marching on your territory. Defend it or lose it.</p><p class="dim">${MAPS[r.map].name} · ${TIMES[r.time].name} · ${WEATHERS[r.wx].name}</p><div class="btns"><button class="pri" data-act="campDefend">Defend ${r.n}</button></div>`; }
      else if (sel != null) { const r = REGIONS[sel], o = s.owner[sel], can = tg.includes(sel); info = `<h3>${r.n}</h3><p class="dim">${MAPS[r.map].name} · ${TIMES[r.time].name} · ${WEATHERS[r.wx].name}</p><p>${o === 0 ? 'Yours.' : `Held by <b style="color:${o < 0 ? '#b9bec8' : OWN_COL[o]}">${o < 0 ? 'a wild ' + MON[s.guard[sel]].name : Campaign.name(o)}</b>.`} Bonus when held: ${BONUS[r.bonus][0]}.</p><div class="btns">${can ? `<button class="pri" data-act="campAttack:${sel}">Attack</button>` : `<button disabled>${o === 0 ? 'Your territory' : 'Not adjacent'}</button>`}</div>`; }
      else info = `<h3>Choose a target</h3><p>Pulsing regions border your territory. Select one to see who holds it.</p><div class="btns"><button data-act="campSkip">Hold position this turn</button></div>`;
      const lg = [0, 1, 2, 3].map(o => { const n = Campaign.count(o); return `<span class="${n ? '' : 'out'}"><i style="background:${OWN_COL[o]}"></i>${Campaign.name(o)} ${n}</span>`; }).join('');
      return `<div class="cmap">${svg}<div class="lg">${lg}<span><i style="background:#59606b"></i>Wild</span><span class="dim">C city · H harbor · M mountain · V volcano</span></div></div>
<div class="cside scroll"><h2>Turn ${s.turn}</h2><p class="dim">${MON[s.mon].name} · health ×${bon.pHp.toFixed(2)} · damage ×${bon.pOut.toFixed(2)} · energy +${bon.pEn} · damage taken ×${bon.pInn.toFixed(2)}</p><div class="cinfo">${info}</div><ul class="log">${s.log.map(l => `<li>${esc(l)}</li>`).join('')}</ul><div class="btns"><button data-act="menu">Save and exit</button></div></div>`;
    }
  },
  after: {
    select() { this.panel(this.sel || Game.showId || ROSTER[0]); },
    title() { }
  },
  note() { const o = this.opt, n = []; if (o.wx !== 'random') n.push(WEATHERS[o.wx].name + ': ' + WEATHERS[o.wx].note + '.'); if (o.map !== 'random') n.push(MAPS[o.map].desc); return n.join(' ') || 'Random picks are rolled when the battle starts.'; },
  panel(id) {
    this.sel = id; const d = MON[id], A = d.atk, sr = $('sr'); if (!sr) return;
    document.querySelectorAll('.mb').forEach(b => b.classList.toggle('on', b.dataset.id === id));
    const mv = [['Light', A.light.n], ['Heavy', A.heavy.n], ['Close', A.close.n], ['Ranged', A.ranged.n], ['Special', A.special.n], ['Ultimate', A.ult.n], ['Movement', d.mv.n || 'Unique move'], ['Guard', d.def.n || (d.def.reflect ? 'Reflecting guard' : d.def.parry ? 'Parry' : d.def.heal ? 'Regenerating guard' : d.def.thorns ? 'Thorn guard' : 'Guard')]];
    const best = Save.d.best['surv_' + id];
    sr.innerHTML = `<small>${d.title}</small><h2>${d.name}</h2><p>${d.desc}</p><p class="wk">${d.weakTxt}</p><div class="stats">${d.stat.map((v, i) => `<div><label>${STAT_N[i]}</label><div class="sb"><b style="width:${v * 10}%"></b></div></div>`).join('')}</div><div class="mv">${mv.map((m, i) => `<div><span>${m[0]}</span><b>${m[1]}<em>${esc(moveTip(id, TIP_KEYS[i]))}</em></b></div>`).join('')}</div>${best ? `<p class="dim">Survival best: ${best}</p>` : ''}`;
    sr.scrollTop = 0;
  },
  act: {
    go(n) { this.go(n); }, back() { this.back(); },
    mode(m) { this.mode = m; if (m === 'campaign' && Campaign.has()) this.go('campgate'); else this.go('select'); },
    pick(id) { this.panel(id); Game.show(id).then(() => { if (Game.showId === id && G.state === 'menu') Aud.roar(id, .7); }); },
    confirm() { if (this.mode === 'campaign') { Campaign.create(this.sel, SET.diff); this.story(STORY.intro(MON[this.sel].name), () => this.toCamp()); } else this.go('setup'); },
    opt(k, v) { this.opt[k] = k === 'diff' ? +v : v; this.go('setup', true); },
    cyc(d) { const L = ['random'].concat(ROSTER); let i = L.indexOf(this.opt.enemy) + +d; i = (i + L.length) % L.length; this.opt.enemy = L[i]; $('oppn').textContent = L[i] === 'random' ? 'Random' : MON[L[i]].name; },
    set(k, v) { SET[k] = k === 'quality' ? v : +v; this.applySet(); if (k === 'quality') applyQuality(); if (k === 'diff') this.opt.diff = +v; if (k === 'hints') $('hud').classList.toggle('nohint', !SET.hints); this.go('settings', true); },
    fight() { this.clear(); this.stack = []; if (this.mode === 'quick') Game.quick(this.sel, this.opt); else Game.survival(this.sel, this.opt); },
    resume() { Game.pause(false); },
    restart() { const c = Game.cfg; G.paused = false; this.clear(); this.stack = []; Aud.setVol(); Game.start(Object.assign({}, c)); },
    quit() { G.paused = false; Aud.setVol(); if (this.mode === 'campaign') { Campaign.s.log.unshift('You withdrew from battle.'); if (Campaign.cur && Campaign.cur.defend) { Campaign.s.owner[Campaign.cur.i] = Campaign.cur.by; Campaign.s.pending = null; Campaign.s.log.unshift(`${REGIONS[Campaign.cur.i].n} was lost.`); if (Campaign.count(0) === 0) { Campaign.s.done = true; Campaign.save(); this.hud(false); this.story(STORY.lose(MON[Campaign.s.mon].name), () => this.toMenu()); Game.stage(Campaign.s.mon); return; } } else Campaign.rivalTurn(); Campaign.save(); this.toCamp(); } else this.toMenu(); },
    rematch() { const c = this.R.cfg; this.clear(); this.stack = []; Game.start(Object.assign({}, c)); },
    reselect() { this.toMenu('select'); }, menu() { this.toMenu(); },
    campCont() { Campaign.load(); this.mode = 'campaign'; this.toCamp(); },
    campNew() { Save.d.camp = null; Save.store(); this.go('select'); },
    reg(i) { this.creg = +i; this.go('camp', true); },
    campAttack(i) { this.clear(); this.stack = []; Campaign.attack(+i); }, campDefend() { this.clear(); this.stack = []; Campaign.defend(); },
    campSkip() { Campaign.skip(); this.creg = null; this.go('camp', true); },
    campNext() { const R = this.R, nx = () => R.final ? this.toMenu() : this.toCamp(); if (R.story) this.story(R.story, nx); else nx(); },
    storyNext() { const f = this.storyCb; this.storyCb = null; if (f) f(); }
  },
  story(lines, cb) { this.storyL = lines; this.storyCb = cb; this.stack = ['story']; this.go('story', true); Aud.play('uiBig', .6); },
  async toMenu(scr) { this.hud(false); this.clear(); await Game.stage(this.sel); this.stack = ['title']; if (scr) this.go(scr); else this.go('title', true); },
  async toCamp() { this.hud(false); this.clear(); this.creg = null; this.mode = 'campaign'; this.sel = Campaign.s.mon; await Game.stage(Campaign.s.mon); this.stack = ['title', 'camp']; this.go('camp', true); },
  /* ---------- overlays ---------- */
  loading(t, s, tip) { $('load').classList.remove('hide'); $('lt').textContent = t || 'THUNDER DOMINION'; $('ls').textContent = s || ''; $('ltip').textContent = tip || ''; $('lb').style.width = '4%'; $('lst').textContent = ''; },
  loadStep(f, t) { $('lb').style.width = (f * 100) + '%'; $('lst').textContent = t || ''; },
  loadDone() { $('load').classList.add('hide'); },
  summon(on) { $('sum').classList.toggle('hide', !on); },
  fatal(msg) { const f = $('fatal'); f.classList.remove('hide'); f.innerHTML = `<div class="panel mid"><h2>Something went wrong</h2><p>${esc(msg)}</p><div class="btns"><button class="pri" id="fb">Back to menu</button></div></div>`; $('fb').onclick = () => { f.classList.add('hide'); $('load').classList.add('hide'); this.toMenu(); }; },
  pause(on) { if (on) { this.stack = ['pause']; this.mode = Game.cfg.mode; this.go('pause', true); $('hud').classList.add('dimmed'); } else { this.clear(); this.stack = []; $('hud').classList.remove('dimmed'); } $('tc').classList.toggle('hide', on || !IS_TOUCH); },
  results(R) { this.R = R; this.mode = R.mode; this.stack = ['results']; this.go('results', true); },
  hud(on) {
    $('hud').classList.toggle('hide', !on); $('hud').classList.remove('dimmed'); $('tc').classList.toggle('hide', !on || !IS_TOUCH); this.last = {}; $('pops').innerHTML = ''; $('bn').className = ''; $('uf').className = ''; if (!on) return;
    const p = G.player, d = p.def, e = G.mons.find(m => m.team === 1), surv = !e; $('pnm').textContent = d.name; $('eb').classList.toggle('hide', surv); $('tm').classList.toggle('hide', surv); $('sv').classList.toggle('hide', !surv); if (e) $('enm').textContent = e.def.name;
    const nm = { light: d.atk.light.n, heavy: d.atk.heavy.n, ranged: d.atk.ranged.n, close: d.atk.close.n, special: d.atk.special.n, ult: d.atk.ult.n, dodge: 'Dodge', move: d.mv.n || 'Move', defend: 'Guard' };
    document.querySelectorAll('#ab .ac').forEach(c => { const a = c.dataset.a; c.querySelector('span').textContent = nm[a]; c.querySelector('em').textContent = a === 'dodge' ? 'Quick sidestep; briefly cannot be hit' : moveTip(p.id, a); });
    $('hud').classList.toggle('nohint', !SET.hints); const mc = $('mc'); mc.className = ''; mc.innerHTML = ''; this.mcKey = null;
  },
  /* callout naming the move the player just used and what it does */
  moveCall(key) {
    if (!SET.hints || G.state !== 'play') return; const p = G.player, mc = $('mc'); if (!p || !mc) return;
    const tip = moveTip(p.id, key); if (!tip) return; const now = G.rt;
    if (this.mcKey !== key || now - (this.mcT || 0) > 2.4) { const cost = TIP_KEYS.indexOf(key) < 6 ? moveCost(p.id, key) : ''; mc.innerHTML = `<b>${esc(moveName(p.id, key))}</b><span>${esc(tip)}${cost ? ' <i>' + cost + '</i>' : ''}</span>`; mc.className = ''; void mc.offsetWidth; mc.className = 'on' + (key === 'ult' ? ' ult' : ''); }
    this.mcKey = key; this.mcT = now;
  },
  stick(s, on) { const e = $('stk'); if (!e) return; e.style.display = on ? 'block' : 'none'; if (on) { e.style.left = s.ox + 'px'; e.style.top = s.oy + 'px'; e.firstChild.style.transform = `translate(${s.x * 40}px,${s.y * 40}px)`; } },
  banner(text, dur = 2.5) { const b = $('bn'); if (!b) return; b.textContent = text; b.className = ''; void b.offsetWidth; b.style.animationDuration = dur + 's'; b.className = 'on'; },
  ultFlash(m, name) { const u = $('uf'); if (!u || G.state !== 'play') return; u.innerHTML = `<small>${m.def.name}</small>${name}`; u.className = ''; void u.offsetWidth; u.className = m.isPlayer ? 'on me' : 'on foe'; },
  weakPop(m) { this.pop(m, 'WEAK POINT', 'wk'); },
  pop(m, text, cls = '') {
    if (G.state !== 'play') return; const now = G.rt, k = (m.id || m.type) + text, last = this.popT.get(k) || 0; if (now - last < .5) return; this.popT.set(k, now);
    const P = $('pops'); if (P.childElementCount > 10) return; const v = _v1.copy(m.center || m.pos); if (!m.center) v.y += 14; else v.y += m.def.ht * .35; v.project(G.cam); if (v.z > 1) return;
    const e = el('div', 'pop ' + cls, text, P); e.style.left = ((v.x * .5 + .5) * 100) + '%'; e.style.top = ((-v.y * .5 + .5) * 100) + '%'; setTimeout(() => e.remove(), 950);
  },
  set(id, key, v) { if (this.last[key] === v) return; this.last[key] = v; $(id).style.transform = `scaleX(${v})`; },
  txt(id, v) { if (this.last[id] === v) return; this.last[id] = v; $(id).textContent = v; },
  cls(id, c, on) { const k = id + c; if (this.last[k] === on) return; this.last[k] = on; $(id).classList.toggle(c, on); },
  // per-frame HUD refresh
  update() {
    if (G.state !== 'play') return; const p = G.player, M = G.match; if (!p || !M) return; const r3 = v => Math.round(sat(v) * 200) / 200;
    this.set('ph', 'ph', r3(p.hp / p.hpMax)); this.set('phg', 'phg', r3(p.hp / p.hpMax)); this.set('ps', 'ps', r3(p.stam / 100)); this.set('pe', 'pe', r3(p.en / 100));
    this.cls('pu', 'on', p.en >= (p.def.atk.ult.en || 100)); this.cls('pb', 'low', p.hp / p.hpMax < .25);
    this.txt('pst', p.pinT > 0 ? 'PINNED' : p.weakT > 0 ? 'EXPOSED' : p.st === 'stag' ? 'STAGGERED' : p.burnT > 0 ? 'BURNING' : p.slowT > 0 ? 'SLOWED' : p.flying ? 'AIRBORNE' : p.defOn > .5 ? 'GUARDING' : '');
    const e = G.mons.find(m => m.team === 1);
    if (e) { this.set('eh', 'eh', r3(e.hp / e.hpMax)); this.set('ehg', 'ehg', r3(e.hp / e.hpMax)); this.set('ep', 'ep', r3(e.poise / e.poiseMax)); this.txt('est', e.dead ? '' : e.pinT > 0 ? 'PINNED' : e.weakT > 0 ? 'EXPOSED' : e.st === 'stag' ? 'STAGGERED' : e.defOn > .5 ? 'GUARDING' : ''); const t = Math.max(0, Math.ceil(M.time)); this.txt('tm', `${(t / 60) | 0}:${String(t % 60).padStart(2, '0')}`); this.cls('tm', 'low', t <= 30); }
    else { let n = 0; for (const u of G.units) if (!u.dead) n++; this.txt('sv', M.phase === 'wave' ? `WAVE ${M.wave}  ·  ${n} LEFT  ·  SCORE ${M.score}` : `NEXT WAVE IN ${Math.max(0, Math.ceil(M.phT))}  ·  SCORE ${M.score}`); }
    // ability chips / touch buttons
    this.ft = (this.ft || 0) + 1; if (this.mcKey && G.rt - this.mcT > 2.6) { this.mcKey = null; $('mc').className = 'out'; } if (this.ft % 4 === 0) { const sel = IS_TOUCH ? '#tc .tb' : '#ab .ac'; if (!this.chips || this.chipSel !== sel) { this.chips = [...document.querySelectorAll(sel)]; this.chipSel = sel; } for (const c of this.chips) { const a = c.dataset.a; let ok = true; if (a === 'dodge') ok = p.stam >= p.def.dodge.st * .6 && !p.flying; else if (a === 'move') ok = (p.cd.move || 0) <= 0 && (p.stam >= (p.def.mv.st || 0) * .6 || p.flying); else if (a === 'defend') ok = p.stam > 4; else if (a === 'pause') ok = true; else { const at = p.def.atk[a]; ok = (p.cd[a] || 0) <= 0 && p.stam >= Math.min(at.st || 0, 12) && (at.en || 0) <= p.en && (!at.can || at.can(p)); } const k = 'c' + a; if (this.last[k] !== ok) { this.last[k] = ok; c.classList.toggle('no', !ok); } if (a === 'ult') { const rd = ok; if (this.last.ur !== rd) { this.last.ur = rd; c.classList.toggle('rdy', rd); } } } }
    this.cls('xh', 'hit', !!Cam.onEnemy);
    // edge arrow towards the nearest off-screen threat
    let tg = e && !e.dead ? e : null; if (!tg) { let bd = 1e9; for (const u of G.units) { if (u.dead) continue; const d = u.pos.distanceTo(p.pos); if (d < bd) { bd = d; tg = u; } } }
    const ar = $('ar'); let show = false;
    if (tg && !M.over && Cam.introT <= 0) { const v = _v1.copy(tg.center || tg.pos).project(G.cam); const behind = v.z > 1; if (behind) { v.x = -v.x; v.y = -v.y; } if (behind || Math.abs(v.x) > .96 || Math.abs(v.y) > .96) { show = true; if (behind && Math.abs(v.x) < .3 && Math.abs(v.y) < .3) v.y = -1; const a = Math.atan2(v.x * G.W, v.y * G.H), m = Math.max(Math.abs(v.x), Math.abs(v.y)) || 1, x = clamp(v.x / m, -1, 1) * .44 + .5, y = -clamp(v.y / m, -1, 1) * .42 + .5; ar.style.transform = `translate(${x * G.W}px,${y * G.H}px) rotate(${a}rad)`; } }
    this.cls('ar', 'on', show);
  }
};

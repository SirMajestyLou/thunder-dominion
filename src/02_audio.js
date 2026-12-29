/* =====================================================================
   AUDIO — everything synthesised with WebAudio: roars, impacts, weather,
   and a generative orchestral score (taiko, low brass, strings)
   ===================================================================== */
const Aud = {
  ctx: null, ok: false, inten: .2, tgtInten: .2, step: 0, nextT: 0, musicOn: false, loops: {},
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => { }); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = SET.vol;
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = .004; comp.release.value = .22;
      this.master.connect(comp); comp.connect(c.destination);
      this.sfx = c.createGain(); this.sfx.connect(this.master);
      this.mus = c.createGain(); this.mus.gain.value = SET.music * .8; this.mus.connect(this.master);
      // noise buffer
      const nb = this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0);
      let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = (b + .04 * w) / 1.04; d[i] = w * .55 + b * 6; }
      // reverb impulse (big hall)
      const len = c.sampleRate * 2.6, ir = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { lp += ((Math.random() * 2 - 1) - lp) * .22; x[i] = lp * 2.2 * Math.pow(1 - i / len, 3.2); } }
      this.rev = c.createConvolver(); this.rev.buffer = ir;
      const rg = c.createGain(); rg.gain.value = .2; this.rev.connect(rg); rg.connect(this.master); this.mrev = c.createGain(); this.mrev.gain.value = .35; this.mrev.connect(this.rev);
      this.sfx.connect(this.rev);
      this.brassF = c.createBiquadFilter(); this.brassF.type = 'lowpass'; this.brassF.frequency.value = 900; this.brassF.connect(this.mus); this.brassF.connect(this.mrev);
      this.strF = c.createBiquadFilter(); this.strF.type = 'lowpass'; this.strF.frequency.value = 1900; this.strF.connect(this.mus); this.strF.connect(this.mrev);
      this.ok = true; this.nextT = c.currentTime + .1;
      if (c.state === 'suspended') c.resume().catch(() => { });
    } catch (e) { this.ok = false; }
  },
  setVol() { if (!this.ok) return; this.master.gain.value = SET.vol; this.mus.gain.value = SET.music * .8; },
  // generic synth voice. o: {w,f:[..],d,g,a,lp:[..],bp:[f,q],hp,am,fm:[ratio,depth],t,det,bus}
  v(o, vol = 1) {
    if (!this.ok || vol < .004) return; const c = this.ctx, t0 = c.currentTime + Math.max(0, o.t || 0), d = o.d || .5;
    try {
      let src;
      if (o.w === 'noise') { src = c.createBufferSource(); src.buffer = this.nb; src.loop = true; src.playbackRate.value = o.rate || 1; if (o.f) this.env(src.playbackRate, o.f.map(x => x / 400), t0, d); }
      else { src = c.createOscillator(); src.type = o.w === 'sq' ? 'square' : o.w === 'tri' ? 'triangle' : o.w === 'sine' ? 'sine' : 'sawtooth'; this.env(src.frequency, o.f, t0, d); if (o.det) src.detune.value = o.det; }
      let node = src;
      if (o.fm && o.w !== 'noise') { const m = c.createOscillator(), mg = c.createGain(); m.frequency.value = o.f[0] * o.fm[0]; mg.gain.value = o.fm[1]; m.connect(mg); mg.connect(src.frequency); m.start(t0); m.stop(t0 + d + .1); }
      if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = o.q || 1; this.env(f.frequency, o.lp, t0, d); node.connect(f); node = f; }
      if (o.bp) { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = o.bp[1] || 2; this.env(f.frequency, o.bp.length > 2 ? [o.bp[0], o.bp[2]] : [o.bp[0]], t0, d); node.connect(f); node = f; }
      if (o.hp) { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = o.hp; node.connect(f); node = f; }
      const g = c.createGain(), pk = (o.g || .3) * vol, a = Math.min(o.a || .01, d * .6);
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(pk, t0 + a);
      if (o.hold) g.gain.setValueAtTime(pk, t0 + d * o.hold);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      if (o.am) { const l = c.createOscillator(), lg = c.createGain(), g2 = c.createGain(); l.type = o.amw || 'sine'; l.frequency.value = o.am; lg.gain.value = o.amd || .5; g2.gain.value = 1 - (o.amd || .5); l.connect(lg); lg.connect(g2.gain); node.connect(g2); node = g2; l.start(t0); l.stop(t0 + d + .1); }
      node.connect(g); g.connect(o.bus || this.sfx);
      src.start(t0); src.stop(t0 + d + .05);
    } catch (e) { }
  },
  env(p, pts, t0, d) { p.setValueAtTime(Math.max(pts[0], .001), t0); for (let i = 1; i < pts.length; i++) p.exponentialRampToValueAtTime(Math.max(pts[i], .001), t0 + d * i / (pts.length - 1)); },
  dist(pos) { if (!pos || !G.cam) return 1; const d = G.cam.position.distanceTo(pos); return 1 / (1 + (d / 420) * (d / 420)); },
  // ---------- sound effects ----------
  play(name, vol = 1, pos) {
    if (!this.ok) return; vol *= this.dist(pos); if (vol < .01) return; const R = Math.random;
    switch (name) {
      case 'step': this.v({ w: 'sine', f: [70, 28], d: .5, g: .7 }, vol); this.v({ w: 'noise', f: [300, 120], lp: [500, 90], d: .45, g: .5 }, vol); break;
      case 'stepLight': this.v({ w: 'noise', f: [500, 300], lp: [1200, 200], d: .14, g: .3 }, vol); this.v({ w: 'sine', f: [120, 60], d: .14, g: .3 }, vol); break;
      case 'hit': this.v({ w: 'sine', f: [110, 32], d: .5, g: .9 }, vol); this.v({ w: 'noise', lp: [3000, 150], d: .35, g: .7 }, vol); this.v({ w: 'sq', f: [180, 50], d: .14, g: .25, lp: [900, 200] }, vol); break;
      case 'hitHeavy': this.v({ w: 'sine', f: [90, 22], d: 1.1, g: 1.1 }, vol); this.v({ w: 'noise', lp: [4500, 90], d: .9, g: .9 }, vol); this.v({ w: 'saw', f: [140, 35], d: .5, g: .35, lp: [700, 120] }, vol); this.v({ w: 'noise', f: [200, 90], lp: [240, 60], d: 1.6, g: .6, t: .08 }, vol); break;
      case 'weak': this.v({ w: 'tri', f: [1400, 500], d: .28, g: .28 }, vol); this.v({ w: 'tri', f: [2100, 900], d: .22, g: .16, t: .03 }, vol); break;
      case 'block': this.v({ w: 'sq', f: [320, 180], d: .16, g: .3, lp: [2000, 500] }, vol); this.v({ w: 'noise', bp: [1800, 3], d: .12, g: .4 }, vol); break;
      case 'whoosh': this.v({ w: 'noise', bp: [300, 1.2, 1500], d: .38, g: .4, a: .12 }, vol); break;
      case 'whooshBig': this.v({ w: 'noise', bp: [140, 1, 900], d: .8, g: .6, a: .3 }, vol); break;
      case 'explode': this.v({ w: 'noise', lp: [5000, 60], d: 1.5, g: 1.1 }, vol); this.v({ w: 'sine', f: [95, 20], d: 1.3, g: 1 }, vol); this.v({ w: 'noise', f: [260, 80], lp: [300, 50], d: 2.4, g: .5, t: .1 }, vol); break;
      case 'shot': this.v({ w: 'noise', lp: [3500, 300], d: .22, g: .5 }, vol); this.v({ w: 'sine', f: [160, 50], d: .2, g: .5 }, vol); break;
      case 'thunder': this.v({ w: 'noise', lp: [6000, 400], d: .12, g: 1 }, vol); this.v({ w: 'noise', f: [220, 70], lp: [900, 50], d: 3.4, g: 1, a: .05 }, vol); this.v({ w: 'sine', f: [60, 24], d: 2.4, g: .7 }, vol); break;
      case 'zap': this.v({ w: 'saw', f: [2400, 200], d: .22, g: .28, fm: [7.3, 900] }, vol); this.v({ w: 'noise', hp: 2500, d: .16, g: .4 }, vol); break;
      case 'charge': this.v({ w: 'saw', f: [60, 240], d: 1.1, g: .28, lp: [200, 2400], a: .5, am: 22, amd: .4 }, vol); this.v({ w: 'sine', f: [200, 900], d: 1.1, g: .12, a: .6 }, vol); break;
      case 'beam': this.v({ w: 'saw', f: [300, 280], d: .9, g: .25, fm: [2.01, 300], lp: [3000, 900] }, vol); this.v({ w: 'sine', f: [1200, 1800, 900], d: .9, g: .12 }, vol); break;
      case 'sonic': this.v({ w: 'sine', f: [420, 60], d: .9, g: .6 }, vol); this.v({ w: 'sine', f: [840, 120], d: .7, g: .25 }, vol); this.v({ w: 'noise', bp: [600, 2, 100], d: .8, g: .35 }, vol); break;
      case 'bell': for (const [m, g] of [[1, .5], [2.01, .3], [2.76, .25], [5.4, .12], [.5, .4]]) this.v({ w: 'sine', f: [82 * m, 81 * m], d: 3.2 / Math.sqrt(m), g: g }, vol); this.v({ w: 'noise', bp: [900, 4], d: .1, g: .5 }, vol); break;
      case 'crystal': for (let i = 0; i < 5; i++) this.v({ w: 'sine', f: [1200 + R() * 2600, 1100 + R() * 2400], d: .5 + R() * .7, g: .13, t: i * .035 }, vol); this.v({ w: 'noise', hp: 4000, d: .25, g: .35 }, vol); break;
      case 'magma': this.v({ w: 'noise', f: [160, 70], lp: [700, 80], d: 1.4, g: .8, am: 13, amd: .35 }, vol); this.v({ w: 'sine', f: [70, 30], d: 1.2, g: .7 }, vol); break;
      case 'splash': this.v({ w: 'noise', bp: [900, .8, 300], d: .9, g: .55, a: .03 }, vol); this.v({ w: 'noise', hp: 3000, d: .5, g: .2, t: .05 }, vol); break;
      case 'collapse': this.v({ w: 'noise', f: [240, 60], lp: [1400, 60], d: 4.2, g: 1, a: .25, am: 9, amd: .25 }, vol); this.v({ w: 'sine', f: [55, 22], d: 3.5, g: .7, a: .3 }, vol); for (let i = 0; i < 6; i++) this.v({ w: 'noise', lp: [2500, 200], d: .3, g: .4, t: .2 + R() * 2.5 }, vol); break;
      case 'crack': this.v({ w: 'noise', hp: 1800, d: .2, g: .45 }, vol); this.v({ w: 'noise', lp: [900, 100], d: .5, g: .5, t: .04 }, vol); for (let i = 0; i < 4; i++) this.v({ w: 'tri', f: [2500 + R() * 3000, 1500], d: .08, g: .12, t: R() * .3 }, vol); break;
      case 'drain': this.v({ w: 'sine', f: [900, 300, 1200], d: .9, g: .2, am: 14, amd: .5 }, vol); this.v({ w: 'tri', f: [450, 150, 600], d: .9, g: .15 }, vol); break;
      case 'squelch': this.v({ w: 'noise', bp: [500, 3, 150], d: .35, g: .5, am: 30, amd: .5 }, vol); break;
      case 'metal': this.v({ w: 'sq', f: [520, 500], d: .7, g: .16, fm: [1.41, 700] }, vol); this.v({ w: 'sq', f: [1310, 1290], d: .5, g: .1, fm: [2.7, 900] }, vol); this.v({ w: 'noise', bp: [2400, 5], d: .2, g: .4 }, vol); break;
      case 'wind': this.v({ w: 'noise', bp: [200, .7, 1200, 300], d: 1.5, g: .65, a: .5 }, vol); break;
      case 'spore': this.v({ w: 'noise', bp: [1500, 1.5, 500], d: .6, g: .35, a: .1 }, vol); this.v({ w: 'sine', f: [200, 90], d: .4, g: .3 }, vol); break;
      case 'siren': for (let i = 0; i < 3; i++) this.v({ w: 'tri', f: [520, 780, 520], d: 1.7, g: .05, t: i * 1.7, lp: [1500] }, vol); break;
      case 'warn': this.v({ w: 'sq', f: [660, 660], d: .12, g: .12, lp: [2000] }, vol); this.v({ w: 'sq', f: [880, 880], d: .16, g: .12, t: .14, lp: [2000] }, vol); break;
      case 'ui': this.v({ w: 'tri', f: [520, 700], d: .09, g: .16 }, vol); break;
      case 'uiBig': this.v({ w: 'sine', f: [90, 45], d: .7, g: .7 }, vol); this.v({ w: 'saw', f: [147, 146], d: 1.2, g: .2, lp: [300, 900, 300], a: .2 }, vol); break;
      case 'win': [147, 185, 220, 294].forEach((f, i) => { this.v({ w: 'saw', f: [f, f], d: 2.4 - i * .3, g: .16, lp: [400, 1600, 600], a: .15, t: i * .28 }, vol); }); this.v({ w: 'sine', f: [73, 73], d: 3, g: .5 }, vol); break;
      case 'lose': [220, 196, 165, 110].forEach((f, i) => { this.v({ w: 'saw', f: [f, f * .98], d: 2.2, g: .15, lp: [900, 250], a: .2, t: i * .5 }, vol); }); break;
      case 'heli': for (let i = 0; i < 6; i++) this.v({ w: 'noise', lp: [260, 120], d: .09, g: .3, t: i * .1 }, vol); break;
      case 'jet': this.v({ w: 'noise', bp: [500, .8, 2600, 400], d: 2.4, g: .5, a: 1.1 }, vol); break;
    }
  },
  // ---------- monster roars: layered recipes, one per monster ----------
  roars: {
    tempestrox: [{ w: 'saw', f: [95, 150, 70], d: 2.4, g: .5, lp: [300, 1700, 300], am: 31, amd: .45, a: .15 }, { w: 'saw', f: [190, 310, 120], d: 2.2, g: .25, lp: [600, 2600, 400], fm: [.5, 60], a: .2 }, { w: 'noise', bp: [900, 1.4, 2800, 500], d: 2.2, g: .4, a: .3 }, { w: 'saw', f: [2600, 300], d: .25, g: .2, fm: [7.1, 1200], t: 1.2 }, { w: 'noise', f: [200, 60], lp: [800, 60], d: 2.6, g: .6, t: 1.3 }],
    cindermaul: [{ w: 'saw', f: [48, 62, 34], d: 3, g: .7, lp: [160, 600, 120], am: 17, amd: .5, a: .3 }, { w: 'noise', f: [150, 80], lp: [500, 1300, 200], d: 3, g: .55, am: 11, amd: .4, a: .4 }, { w: 'sq', f: [96, 124, 66], d: 2.6, g: .2, lp: [400, 900, 200], a: .4 }, { w: 'noise', hp: 3000, d: 1.6, g: .14, am: 40, amd: .8, t: .6 }],
    vespermaw: [{ w: 'saw', f: [240, 520, 180], d: 2.2, g: .3, bp: [700, 4, 1800], am: 52, amd: .6, a: .1 }, { w: 'sine', f: [60, 45], d: 2.4, g: .7, a: .3 }, { w: 'noise', bp: [2400, 6, 900], d: 1.8, g: .3, am: 24, amd: .7 }, { w: 'sine', f: [900, 1900, 600], d: 1.2, g: .1, t: .8, am: 9, amd: .5 }],
    prismarch: [{ w: 'sine', f: [392, 396], d: 3.4, g: .3, a: .5 }, { w: 'sine', f: [588, 580], d: 3.2, g: .22, a: .7, am: 5, amd: .4 }, { w: 'sine', f: [1568, 1590], d: 2.6, g: .12, a: .9, am: 7.3, amd: .6 }, { w: 'sine', f: [98, 97], d: 3.4, g: .6, a: .4 }, { w: 'noise', hp: 5000, d: 1.2, g: .2, t: 1.6, am: 60, amd: .9 }, { w: 'tri', f: [3100, 2300], d: .5, g: .12, t: 1.8 }],
    coilgrave: [{ w: 'noise', bp: [1900, 5, 3600, 1200], d: 2, g: .5, am: 70, amd: .9, amw: 'square' }, { w: 'saw', f: [130, 90, 170, 80], d: 2.2, g: .4, lp: [500, 1400, 300], am: 44, amd: .6 }, { w: 'sq', f: [65, 45], d: 2.2, g: .3, lp: [300] }, { w: 'noise', hp: 4000, d: .08, g: .3, t: .3 }, { w: 'noise', hp: 4000, d: .08, g: .3, t: .5 }, { w: 'noise', hp: 4000, d: .08, g: .3, t: .65 }],
    palestrider: [{ w: 'sine', f: [110, 108], d: 4, g: .5 }, { w: 'sine', f: [221, 218], d: 3.4, g: .32 }, { w: 'sine', f: [304, 300], d: 2.8, g: .22 }, { w: 'sine', f: [594, 588], d: 1.8, g: .12 }, { w: 'noise', bp: [1200, 5], d: .08, g: .5 }, { w: 'saw', f: [55, 82, 50], d: 3, g: .3, lp: [200, 500, 150], a: 1, t: .5 }],
    nimbelle: [{ w: 'sine', f: [700, 1300, 900, 1500], d: 2.6, g: .2, am: 6, amd: .6, a: .4 }, { w: 'sine', f: [1050, 1950, 1350, 2250], d: 2.6, g: .1, am: 6.6, amd: .6, a: .5 }, { w: 'tri', f: [350, 520, 300], d: 2.4, g: .16, a: .6 }, { w: 'noise', bp: [3000, 8, 6000, 2000], d: 2.2, g: .14, a: .5 }],
    quintarch: [{ w: 'saw', f: [170, 85, 170, 85, 170], d: 2.4, g: .4, lp: [1200], am: 5, amd: .8, amw: 'square' }, { w: 'sq', f: [255, 127, 255, 127, 255], d: 2.4, g: .18, lp: [1600] }, { w: 'noise', bp: [600, 2, 2400, 600], d: 2.2, g: .3, a: .3 }, { w: 'sine', f: [56, 40], d: 2.6, g: .6 }],
    murmur: [{ w: 'noise', bp: [3000, 3, 5200, 1800, 4400], d: 2.6, g: .5, am: 38, amd: .8, a: .4 }, { w: 'noise', bp: [900, 2, 400, 1600], d: 2.6, g: .4, am: 19, amd: .7, a: .5 }, { w: 'saw', f: [82, 78], d: 2.6, g: .25, lp: [240], am: 3, amd: .5, a: .6 }, { w: 'tri', f: [1800, 2400, 1400], d: 1.5, g: .08, am: 90, amd: .9, t: .6 }],
    gloamwing: [{ w: 'saw', f: [900, 1700, 500], d: 1.8, g: .2, bp: [1500, 3, 2600, 800], a: .1 }, { w: 'saw', f: [450, 850, 250], d: 1.9, g: .25, lp: [2400, 700], am: 27, amd: .4 }, { w: 'noise', bp: [300, .8, 1600, 200], d: 2.4, g: .5, a: .7 }, { w: 'sine', f: [70, 50], d: 2, g: .4 }],
    oldcairn: [{ w: 'saw', f: [38, 50, 30], d: 4, g: .7, lp: [120, 380, 90], a: .8, am: 7, amd: .3 }, { w: 'noise', f: [110, 60], lp: [300, 600, 120], d: 4, g: .6, a: 1, am: 5, amd: .4 }, { w: 'noise', bp: [700, 6], d: .35, g: .3, t: 1.4 }, { w: 'noise', bp: [500, 6], d: .4, g: .3, t: 2.2 }, { w: 'sine', f: [150, 110], d: 3, g: .12, a: 1.2, am: 2, amd: .5 }],
    boghammer: [{ w: 'saw', f: [60, 110, 55], d: 1.3, g: .6, lp: [240, 900, 180], am: 24, amd: .7, amw: 'square', a: .08 }, { w: 'sine', f: [80, 150, 70], d: 1.3, g: .5 }, { w: 'saw', f: [60, 120, 50], d: 1.6, g: .6, lp: [240, 1000, 160], am: 20, amd: .7, amw: 'square', t: 1.1 }, { w: 'noise', bp: [400, 2, 900, 300], d: 1.4, g: .3, t: 1.1 }],
    twintusk: [{ w: 'saw', f: [180, 520, 640, 300], d: 2.3, g: .35, bp: [700, 2, 1900, 900], a: .15 }, { w: 'saw', f: [176, 500, 600, 280], d: 2.3, g: .3, lp: [900, 3000, 800], det: 30, a: .25, t: .12 }, { w: 'sq', f: [90, 260, 320, 150], d: 2.3, g: .18, lp: [1200] }, { w: 'noise', bp: [1200, 2, 2600, 700], d: 2, g: .3, a: .3 }, { w: 'sine', f: [58, 44], d: 2.6, g: .6 }],
    hollowchoir: [{ w: 'sine', f: [146.8, 146.8], d: 4.5, g: .22, a: 1.2, am: 5.1, amd: .25 }, { w: 'sine', f: [174.6, 174.6], d: 4.5, g: .2, a: 1.4, am: 4.7, amd: .25 }, { w: 'sine', f: [220, 207.6], d: 4.5, g: .2, a: 1.6, am: 5.6, amd: .25 }, { w: 'tri', f: [293.6, 277.2], d: 4.2, g: .12, a: 1.8, am: 6, amd: .3 }, { w: 'saw', f: [73.4, 73.4], d: 4.5, g: .25, lp: [200, 500, 200], a: 1.5 }, { w: 'noise', bp: [800, 9, 1100, 700], d: 4.2, g: .3, a: 1.5 }],
    bristlemoon: [{ w: 'noise', bp: [2600, 7, 5200], d: .9, g: .5, am: 55, amd: .9, amw: 'square' }, { w: 'saw', f: [210, 420, 160], d: 1.7, g: .3, lp: [900, 2400, 500], fm: [3.01, 260] }, { w: 'sq', f: [105, 70], d: 1.8, g: .3, lp: [500] }, { w: 'noise', hp: 5000, d: .5, g: .3, t: 1.1, am: 80, amd: .9 }],
    mycelarch: [{ w: 'saw', f: [72, 58, 80, 50], d: 3.4, g: .5, lp: [260, 700, 180], a: .9, am: 3.2, amd: .5 }, { w: 'noise', bp: [500, 1.5, 1500, 300], d: 3.2, g: .4, a: 1.1 }, { w: 'sine', f: [432, 380, 470], d: 2.8, g: .1, am: 11, amd: .7, a: 1 }, { w: 'noise', hp: 3500, d: 2, g: .12, a: 1, t: 1 }],
    halberd: [{ w: 'saw', f: [1400, 2600, 900], d: .7, g: .28, bp: [2200, 3], a: .03 }, { w: 'sq', f: [700, 1300, 450], d: .7, g: .2, lp: [3000] }, { w: 'saw', f: [1200, 2400, 700], d: .9, g: .28, bp: [2000, 3], t: .6, am: 33, amd: .6 }, { w: 'noise', bp: [3000, 3], d: .6, g: .3, t: .6 }, { w: 'saw', f: [200, 120], d: 1.2, g: .2, lp: [800], t: .3 }],
    lodestar: [{ w: 'sq', f: [110, 110], d: 3, g: .3, fm: [1.41, 240], lp: [500, 1800, 400], a: .5 }, { w: 'saw', f: [55, 55.6], d: 3.2, g: .5, lp: [200, 600, 150], am: 60, amd: .3, a: .4 }, { w: 'sq', f: [733, 720], d: 1.6, g: .08, fm: [2.76, 1400], t: .7 }, { w: 'noise', bp: [3200, 12, 1800], d: 2.2, g: .35, a: .6 }, { w: 'sine', f: [1760, 220], d: 1.2, g: .1, t: 1.6 }]
  },
  roar(id, vol = 1, pos) { if (!this.ok) return; vol *= this.dist(pos); const r = this.roars[id]; if (r) for (const l of r) this.v(l, vol * 1.25); },
  // ---------- ambience loops (rain / wind / fire) ----------
  loop(name, gain) {
    if (!this.ok) return; let L = this.loops[name];
    if (!L) {
      if (gain <= 0) return; const c = this.ctx, s = c.createBufferSource(); s.buffer = this.nb; s.loop = true;
      const f = c.createBiquadFilter(), g = c.createGain(); g.gain.value = 0;
      if (name === 'rain') { f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = .5; s.playbackRate.value = 1.3; } else if (name === 'wind') { f.type = 'bandpass'; f.frequency.value = 260; f.Q.value = 1.2; s.playbackRate.value = .5; } else { f.type = 'lowpass'; f.frequency.value = 260; s.playbackRate.value = .5; }
      s.connect(f); f.connect(g); g.connect(this.master); s.start(); L = this.loops[name] = { s, g, f };
    }
    L.g.gain.setTargetAtTime(gain, this.ctx.currentTime, .6);
  },
  stopLoops() { for (const k in this.loops) this.loop(k, 0); },
  // ---------- generative score ----------
  // D minor, 4-bar cycle of chords; layers enter as intensity rises
  chords: [[0, 3, 7], [-4, 0, 3], [-7, -4, 0], [-5, -1, 2], [0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -1, 4]],
  melody: [12, null, 10, 7, null, 8, 7, 3, 5, null, 7, 3, null, 2, 0, null, 12, null, 14, 15, null, 14, 10, 12, 8, null, 7, 5, 3, null, 2, -1],
  note(n) { return 73.42 * Math.pow(2, n / 12); },
  music() {
    if (!this.ok || !this.musicOn) return; const c = this.ctx;
    if (c.state !== 'running') return;
    if (this.nextT < c.currentTime - .3) this.nextT = c.currentTime + .06;
    this.inten = lerp(this.inten, this.tgtInten, .03);
    const I = this.inten, bpm = 72 + I * 40, s16 = 60 / bpm / 4, M = this.mus;
    while (this.nextT < c.currentTime + .25) {
      const st = this.step++, t = Math.max(0, this.nextT - c.currentTime), bar = (st >> 4) % 8, b = st & 15, ch = this.chords[bar], barLen = s16 * 16;
      if (b === 0) {
        // bass: a saw an octave below the chord plus a triangle on the root, so it is heard on small speakers too
        this.v({ w: 'saw', f: [this.note(ch[0]), this.note(ch[0])], d: barLen * 1.02, g: .085, a: .12, hold: .75, lp: [420 + I * 300], t, bus: M }, 1);
        this.v({ w: 'tri', f: [this.note(ch[0] + 12), this.note(ch[0] + 12)], d: barLen * 1.02, g: .1, a: .15, hold: .75, t, bus: M }, 1);
        // low brass pad on the chord tones
        for (let i = 0; i < 3; i++) { const n = ch[i] + 12; this.v({ w: 'saw', f: [this.note(n), this.note(n)], d: barLen * 1.03, g: .11 + I * .06, a: barLen * .22, hold: .7, det: i * 5 - 5, t, bus: this.brassF }, 1); }
        this.brassF.frequency.setTargetAtTime(650 + I * 1100, c.currentTime, .4);
        // high tremolo strings when the fight is hot
        if (I > .65) { const n = ch[2] + 36; this.v({ w: 'saw', f: [this.note(n), this.note(n)], d: barLen, g: .035, a: barLen * .25, hold: .8, am: 10, amd: .4, t, bus: this.strF }, 1); }
      }
      // war drums: pitched thump with a short click so the hit reads on any speaker
      const big = b === 0 || (I > .4 && b === 10) || (I > .7 && (b === 6 || b === 8));
      if (big && I > .22) { this.v({ w: 'sine', f: [130, 46], d: .5, g: .4, t, bus: M }, 1); this.v({ w: 'tri', f: [300, 90], d: .09, g: .3, t, bus: M }, 1); }
      if (I > .5 && (b % 4 === 2 || (I > .8 && b % 2 === 1 && b > 8))) { this.v({ w: 'sine', f: [210, 110], d: .16, g: .26, t, bus: M }, 1); this.v({ w: 'tri', f: [420, 200], d: .05, g: .12, t, bus: M }, 1); }
      // string ostinato
      if (I > .14 && b % 2 === 0) { const n = ch[(b >> 1) % 3] + 24 + (((b >> 1) % 4) === 3 ? 12 : 0); this.v({ w: 'saw', f: [this.note(n), this.note(n)], d: s16 * 1.8, g: .1 + I * .07, a: .02, t, bus: this.strF }, 1); this.v({ w: 'saw', f: [this.note(n), this.note(n)], d: s16 * 1.8, g: .05 + I * .04, a: .025, t, det: 12, bus: this.strF }, 1); }
      // brass theme
      if (I > .35 && b % 4 === 0) { const m = this.melody[(st >> 2) % 32]; if (m != null) { const f = this.note(m + 24); this.v({ w: 'saw', f: [f, f], d: s16 * 5, g: .16 * I, a: .07, hold: .6, t, bus: this.brassF }, 1); this.v({ w: 'tri', f: [f / 2, f / 2], d: s16 * 5, g: .1 * I, a: .08, t, bus: this.brassF }, 1); } }
      this.nextT += s16;
    }
  }
};

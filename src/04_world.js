/* =====================================================================
   WORLD — sky, time of day, weather, terrain, staged destruction of
   pre-divided structures, props, traffic, and the four arenas
   ===================================================================== */
const ARENA_R = 540;
function groundH(x, z) { return G.world ? G.world.h(x, z) : 0; }
const TIMES = {
  dawn: { name: 'Dawn', sun: [-.75, .2, -.5], sunC: 0xffb38a, sunI: 2.2, top: 0x39507e, hor: 0xf0a585, hemiS: 0x8fa2cc, hemiG: 0x4a3f3a, hemiI: 1.1, night: .45, stars: .15, exp: 1 },
  day: { name: 'Day', sun: [.45, .8, .35], sunC: 0xfff3dd, sunI: 3.4, top: 0x2f6fcf, hor: 0xb9d6f2, hemiS: 0xb5d0ff, hemiG: 0x5a5648, hemiI: 1.5, night: 0, stars: 0, exp: 1 },
  sunset: { name: 'Sunset', sun: [.8, .16, .35], sunC: 0xff7a3a, sunI: 2.6, top: 0x2b2f66, hor: 0xff8a4d, hemiS: 0x8a7fb0, hemiG: 0x4a352c, hemiI: 1.05, night: .55, stars: .2, exp: 1.02 },
  night: { name: 'Night', sun: [-.35, .7, .45], sunC: 0x8fa8ff, sunI: 1.7, top: 0x05070f, hor: 0x1a2440, hemiS: 0x5a6ea8, hemiG: 0x23232c, hemiI: 1.5, night: 1, stars: 1, exp: 1.3 }
};
const WEATHERS = {
  clear: { name: 'Clear', fog: .00042, cloud: .32, light: 1, rain: 0, wet: 0, storm: 0, note: 'No effects' },
  rain: { name: 'Rain', fog: .0011, cloud: .85, light: .72, rain: .6, wet: .75, storm: 0, note: 'Fire is weaker' },
  fog: { name: 'Fog', fog: .0034, cloud: .7, light: .8, rain: 0, wet: .25, storm: 0, note: 'Short sight lines, ranged attacks drift' },
  storm: { name: 'Thunderstorm', fog: .0015, cloud: 1, light: .7, rain: 1, wet: 1, storm: 1, note: 'Lightning is stronger, fire is weaker' }
};
function mergeGeos(list) { // list of [geometry, colorHex] -> one non-indexed geometry with vertex colors
  const P = [], N = [], C = []; for (const [g0, c] of list) { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position.array, n = g.attributes.normal.array; _c1.set(c); for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); C.push(_c1.r, _c1.g, _c1.b); } g0.dispose(); if (g !== g0) g.dispose(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
}
const tr = (g, x, y, z) => { g.translate(x, y, z); return g; };

class World {
  constructor(mapId, timeId, wxId) {
    this.id = mapId; this.def = MAPS[mapId]; this.time = TIMES[timeId]; this.wx = WEATHERS[wxId]; this.wxId = wxId; this.timeId = timeId;
    this.grp = new T.Group(); G.scene.add(this.grp); this.structs = []; this.chunks = []; this.grid = new Map(); this.trees = []; this.cars = []; this.lanes = []; this.trains = [];
    this.wind = new V3(rnd(-4, 4), 0, rnd(-4, 4)); this.water = this.def.water; this.lava = []; this.erupt = 0; this.t = 0; this.flash = 0; this.nextBolt = rnd(3, 7); this.smokeT = 0; this.sirenT = rnd(10, 20); this.msg = null; this.dmgDone = 0;
    this.spawns = this.def.spawns || [[0, 0, 230], [0, 0, -230]];
  }
  h(x, z) { return this.def.h(x, z, this); }
  build() {
    const tm = this.time, wx = this.wx, sc = G.scene, g = this.grp;
    // --- lights
    const L = wx.light; this.hemi = new T.HemisphereLight(tm.hemiS, tm.hemiG, tm.hemiI * (.55 + .45 * L)); g.add(this.hemi);
    const sun = this.sun = new T.DirectionalLight(tm.sunC, tm.sunI * L * (wx.cloud > .8 ? .55 : 1)); this.sunDir = new V3(...tm.sun).normalize(); sun.castShadow = G.q.sh > 0;
    if (G.q.sh) { sun.shadow.mapSize.set(G.q.sh, G.q.sh); const c = sun.shadow.camera; c.left = c.bottom = -460; c.right = c.top = 460; c.near = 50; c.far = 2200; sun.shadow.bias = -.0006; sun.shadow.normalBias = 1.6; }
    g.add(sun, sun.target); this.baseHemi = this.hemi.intensity; this.baseSun = sun.intensity;
    G.ren.toneMappingExposure = tm.exp;
    // --- sky + fog
    const top = col(tm.top), hor = col(tm.hor); if (wx.cloud > .6) { const grey = (hor.r + hor.g + hor.b) / 3 * .8; top.lerp(_c1.setScalar(grey * .55), .65 * wx.cloud); hor.lerp(_c1.setScalar(grey), .55 * wx.cloud); }
    if (this.id === 'volcano') { hor.lerp(_c1.set(0x6a3a2a), .25); }
    this.fogCol = hor.clone().lerp(top, .25); sc.fog = new T.FogExp2(this.fogCol, wx.fog); sc.background = this.fogCol;
    this.skyU = { uTop: { value: top }, uHor: { value: hor }, uSun: { value: this.sunDir }, uSunCol: { value: col(tm.sunC).multiplyScalar(wx.cloud > .8 ? .25 : 1) }, uStars: { value: tm.stars * (1 - wx.cloud * .8) }, uCloud: { value: wx.cloud }, uTime: { value: 0 }, uFlash: { value: 0 }, uCT: { value: Tex.get('slime') } };
    this.sky = new T.Mesh(new T.SphereGeometry(3600, 24, 14), new T.ShaderMaterial({
      uniforms: this.skyU, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 vD; uniform vec3 uTop,uHor,uSun,uSunCol; uniform float uStars,uCloud,uTime,uFlash; uniform sampler2D uCT;
void main(){ vec3 d=normalize(vD); float h=max(d.y,0.0); vec3 c=mix(uHor,uTop,pow(h,0.5)); float s=max(dot(d,uSun),0.0);
c+=uSunCol*(pow(s,700.0)*8.0+pow(s,14.0)*0.4+pow(s,3.0)*0.14);
vec3 q=floor(d*190.0); float st=step(0.9982,fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453)); c+=st*uStars*smoothstep(0.0,0.3,d.y);
vec2 uv=d.xz/(abs(d.y)+0.2)*0.3+uTime*0.003; float cl=texture2D(uCT,uv).r*0.62+texture2D(uCT,uv*2.7+0.37).r*0.38;
float cm=smoothstep(1.02-uCloud*0.75,1.3-uCloud*0.75,cl+0.25)*smoothstep(-0.01,0.14,d.y);
vec3 cc=mix(uHor*1.1+uSunCol*0.3*pow(s,2.0),uTop*0.45+uHor*0.35,smoothstep(0.3,0.8,cl));
c=mix(c,cc*(1.0+uFlash*4.0),cm*0.93); c+=uFlash*0.22; if(d.y<0.0) c=mix(c,uHor*0.8,smoothstep(0.0,-0.06,d.y));
gl_FragColor=vec4(c,1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
    this.sky.frustumCulled = false; this.sky.renderOrder = -10; g.add(this.sky);
    // environment for reflections
    try { const es = new T.Scene(); const sk2 = this.sky.clone(); es.add(sk2); const rt = G.pmrem.fromScene(es, .04, 10, 5000); this.envRT = rt; sc.environment = rt.texture; } catch (e) { }
    // --- terrain
    this.buildGround();
    // --- water
    if (this.water != null) {
      const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d'), im = cx.createImageData(N, N); const H = (x, y) => fbm(x / N * 6, y / N * 6, 2.2, 4, 6);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, dx = (H(x + 1, y) - H(x - 1, y)) * 6, dy = (H(x, y + 1) - H(x, y - 1)) * 6; im.data[i] = 128 + dx * 127; im.data[i + 1] = 128 + dy * 127; im.data[i + 2] = 255; im.data[i + 3] = 255; }
      cx.putImageData(im, 0, 0); const nt = this.waterN = new T.CanvasTexture(cv); nt.wrapS = nt.wrapT = T.RepeatWrapping; nt.repeat.set(60, 60);
      const wm = new T.MeshStandardMaterial({ color: this.id === 'volcano' ? 0x0d3a40 : this.id === 'city' ? 0x1a3038 : 0x12323e, roughness: .12, metalness: .1, normalMap: nt, normalScale: new T.Vector2(.5, .5), transparent: true, opacity: .86, envMapIntensity: 1.3 });
      const wg = new T.PlaneGeometry(6400, 6400); wg.rotateX(-PI / 2); this.waterM = new T.Mesh(wg, wm); this.waterM.position.y = this.water; this.waterM.receiveShadow = true; g.add(this.waterM);
    }
    // --- content
    this.def.populate(this); this.finalizeStructs(); this.buildProps(); this.buildRain();
    FX.smoke.mat.uniforms.uTint.value.setScalar(lerp(1, .35, tm.night) * (.6 + .4 * L));
    G.wxMul = { lightning: wx.storm ? 1.3 : 1, fire: wx.rain ? .82 : 1, drift: this.wxId === 'fog' ? 1 : 0 };
    Aud.loop('rain', wx.rain * .07); Aud.loop('wind', wx.storm * .05 + (this.wxId === 'fog' ? .02 : 0));
  }
  buildGround() {
    const d = this.def, N = G.qName === 'low' ? 1024 : 2048, cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d'), S = N / 1400;
    cx.setTransform(S, 0, 0, S, N / 2, N / 2); // draw in world metres
    const lv = document.createElement('canvas'); lv.width = lv.height = 512; const lx = lv.getContext('2d'); lx.fillStyle = '#000'; lx.fillRect(0, 0, 512, 512); lx.setTransform(512 / 1400, 0, 0, 512 / 1400, 256, 256); lx.globalCompositeOperation = 'lighter';
    d.paint(cx, this, lx);
    cx.setTransform(1, 0, 0, 1, 0, 0); const gr = cx.createRadialGradient(N / 2, N / 2, N * .43, N / 2, N / 2, N * .5); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); cx.fillStyle = gr; cx.fillRect(0, 0, N, N);
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.flipY = false; tex.anisotropy = 8;
    const ltex = this.lavaTex = new T.CanvasTexture(lv); ltex.flipY = false;
    const seg = G.qName === 'low' ? 110 : 170, size = 3200, geo = new T.PlaneGeometry(size, size, seg, seg); geo.rotateX(-PI / 2);
    const P = geo.attributes.position.array, UV = geo.attributes.uv.array, C = new Float32Array(P.length);
    // non-uniform grid: denser near the arena
    for (let i = 0, j = 0; i < P.length; i += 3, j += 2) { let x = P[i] / (size / 2), z = P[i + 2] / (size / 2); x = Math.sign(x) * Math.pow(Math.abs(x), 1.6) * size / 2; z = Math.sign(z) * Math.pow(Math.abs(z), 1.6) * size / 2; const y = d.h(x, z, this); P[i] = x; P[i + 1] = y; P[i + 2] = z; UV[j] = x / 1400 + .5; UV[j + 1] = z / 1400 + .5; const r = hyp(x, z), k = sstep(600, 700, Math.max(Math.abs(x), Math.abs(z)) * 1.0 > 600 ? Math.max(Math.abs(x), Math.abs(z)) : r * .9); d.tint(x, z, y, _c1, this); C[i] = lerp(1, _c1.r, k); C[i + 1] = lerp(1, _c1.g, k); C[i + 2] = lerp(1, _c1.b, k); }
    geo.setAttribute('color', new T.BufferAttribute(C, 3)); geo.computeVertexNormals();
    this.gU = { uLava: { value: ltex }, uErupt: { value: 0 }, uTime: { value: 0 }, uDet: { value: Tex.get('rock') }, uWet: { value: this.wx.wet } };
    const m = new T.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: .95, metalness: 0, envMapIntensity: .5 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.gU);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGW = (modelMatrix * vec4(position,1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uLava, uDet; uniform float uErupt, uTime, uWet; varying vec3 vGW;')
        .replace('#include <color_fragment>', '#include <color_fragment>\nvec4 gD = texture2D(uDet, vGW.xz*0.012); vec4 gD2 = texture2D(uDet, vGW.xz*0.0021+0.3); diffuseColor.rgb *= (0.72 + 0.5*gD.g) * (0.8+0.4*gD2.r);')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat gPud = smoothstep(0.45,0.7,gD2.g)*uWet; roughnessFactor = mix(roughnessFactor, 0.12, clamp(uWet*0.55 + gPud*0.5,0.0,0.95)); diffuseColor.rgb *= 1.0 - uWet*0.3;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec4 gL = texture2D(uLava, vMapUv); float gLv = gL.r + gL.g*uErupt; float gFl = 0.7+0.3*sin(uTime*1.7 + vGW.x*0.05 + gD.r*6.0); totalEmissiveRadiance += vec3(3.2,0.75,0.12) * smoothstep(0.25,0.9,gLv) * gFl * (0.6+0.8*gD.g) + vec3(1.5,0.2,0.02)*smoothstep(0.02,0.4,gLv)*0.5;');
    };
    this.ground = new T.Mesh(geo, m); this.ground.receiveShadow = true; this.grp.add(this.ground);
  }
  /* ---------------- structures ---------------- */
  // generic: boxes = [[lx,ly,lz,sx,sy,sz,style,color,hpMul]] (ly = centre height above base)
  addStruct(x, z, rot, w, d, H, boxes, o = {}) {
    for (const sp of this.spawns) if (hyp(x - sp[0], z - sp[2]) - Math.min(hyp(w, d) / 2, Math.max(w, d) / 2) < SPAWN_CLEAR) return null; // nothing is ever built on a spawn point
    const y0 = o.y != null ? o.y : Math.min(this.h(x, z), this.h(x + w * .3, z), this.h(x - w * .3, z));
    const s = { x, z, y0, rot, c: Math.cos(rot), s: Math.sin(rot), w, d, H, r: hyp(w, d) / 2, chunks: [], state: 0, tilt: 0, tiltT: 0, tax: 0, sink: 0, ct: 0, kind: o.kind || 'tower', explosive: o.explosive || 0, core: null, top: H, seed: Math.random(), smoke: 0, float: !!o.float, total: 0, alive: 0 };
    for (const b of boxes) { const hp = 46 * (b[8] || 1) * (o.hp || 1); const c = { s, lx: b[0], ly: b[1], lz: b[2], sx: b[3], sy: b[4], sz: b[5], style: b[6], color: b[7], hp, max: hp, on: true, i: this.chunks.length, core: b[6] === 5 }; if (c.core) s.core = c; else { s.total++; s.alive++; } s.chunks.push(c); this.chunks.push(c); }
    s.rub = []; if (!o.noRubble) for (let i = 0; i < 5; i++) { const c = { s, lx: rnd(-.35, .35) * w, ly: rnd(1, 6), lz: rnd(-.35, .35) * d, sx: rnd(.25, .5) * w, sy: rnd(5, 12), sz: rnd(.25, .5) * d, style: 6, color: 0x77726b, on: false, rub: true, i: this.chunks.length, rx: rnd(-.4, .4), rz: rnd(-.4, .4) }; s.rub.push(c); this.chunks.push(c); }
    this.structs.push(s); const k0 = Math.floor((x - s.r) / 100), k1 = Math.floor((x + s.r) / 100), j0 = Math.floor((z - s.r) / 100), j1 = Math.floor((z + s.r) / 100);
    for (let i = k0; i <= k1; i++) for (let j = j0; j <= j1; j++) { const k = i * 1000 + j; let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(s); }
    return s;
  }
  tower(x, z, w, d, H, rot = 0, color = 0x8fa3b8, style = 0, o = {}) {
    const nx = w > 46 ? 3 : 2, nz = d > 46 ? 3 : 2, ny = Math.max(2, Math.round(H / (G.qName === 'low' ? 36 : 25))), bx = [], cw = w / nx, cd = d / nz, ch = H / ny;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) bx.push([(i + .5) * cw - w / 2, (j + .5) * ch, (k + .5) * cd - d / 2, cw, ch, cd, style, color, o.tough || 1]);
    if (!o.noCore) bx.push([0, H / 2 - .5, 0, w - 5, H - 1, d - 5, 5, 0x9a9a98, 1]);
    return this.addStruct(x, z, rot, w, d, H, bx, o);
  }
  finalizeStructs() {
    const n = this.chunks.length; if (!n) return; const geo = new T.BoxGeometry(1, 1, 1);
    const aOff = new Float32Array(n * 3), aSize = new Float32Array(n * 3), aInfo = this.aInfo = new Float32Array(n * 4);
    this.uC = { uNight: { value: this.time.night }, uCrk: { value: Tex.get('crack') }, uFadeB: { value: new V3() }, uFadeR: { value: 0 }, uWet: { value: this.wx.wet }, uTime: { value: 0 } };
    const m = new T.MeshStandardMaterial({ roughness: .85, metalness: 0, envMapIntensity: .9 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, this.uC);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aOff; attribute vec3 aSize; attribute vec4 aInfo; varying vec3 vPL; varying vec3 vNL; varying vec4 vInfo; varying vec3 vWP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPL = aOff + position*aSize; vNL = normal; vInfo = aInfo; vWP = (modelMatrix * instanceMatrix * vec4(position,1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uNight, uFadeR, uWet, uTime; uniform sampler2D uCrk; uniform vec3 uFadeB; varying vec3 vPL; varying vec3 vNL; varying vec4 vInfo; varying vec3 vWP;
float bHash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
vec3 bEmis; float bRough;`)
        .replace('#include <color_fragment>', `#include <color_fragment>
{ if(uFadeR>0.0){ vec3 ab=uFadeB-cameraPosition; float tt=clamp(dot(vWP-cameraPosition,ab)/dot(ab,ab),0.0,0.93); float dd=length(vWP-(cameraPosition+ab*tt)); float fk=dd/uFadeR; if(fk<1.0){ float dth=fract(dot(floor(gl_FragCoord.xy),vec2(0.5,0.25))+fract(floor(gl_FragCoord.y)*0.5)*0.5); if(fk*fk<dth+0.08) discard; } }
  vec3 an=abs(vNL); bool wall=an.y<0.5; vec2 uv=an.x>0.5?vPL.zy:(an.z>0.5?vPL.xy:vPL.xz);
  float st=vInfo.x, seed=vInfo.y, dmg=vInfo.z; vec3 base=diffuseColor.rgb; bEmis=vec3(0.0); bRough=0.85;
  float crk=texture2D(uCrk, uv*0.035+seed).r; float crkM=(1.0-smoothstep(0.0,0.05+dmg*0.22,crk))*step(0.04,dmg);
  if(st<0.5){ vec2 g=uv/vec2(4.2,3.7); vec2 f=fract(g); vec2 id=floor(g); float win=wall?step(0.1,f.x)*step(f.x,0.9)*step(0.2,f.y)*step(f.y,0.88):0.0; float h=bHash(id+seed*37.0);
    float broke=step(h*0.9+0.08, dmg*1.15); float lit=step(1.0-uNight*0.5-0.06,bHash(id*1.7+seed*11.0))*(1.0-broke);
    vec3 glass=mix(vec3(0.05,0.08,0.11),base*0.35,0.4)*(0.7+0.6*h); base=mix(base*(0.82+0.18*bHash(floor(uv/vec2(8.4,3.7)))),glass,win); base=mix(base,vec3(0.015),win*broke);
    base=mix(base,vec3(0.85,0.9,0.95),crkM*win*(1.0-broke)*0.8); base=mix(base,vec3(0.05),crkM*(1.0-win)*0.8);
    bRough=mix(0.9,0.12,win*(1.0-broke)); bEmis=win*lit*mix(vec3(1.0,0.78,0.45),vec3(0.75,0.88,1.0),step(0.72,h))*(0.25+uNight*1.6)*(0.6+0.4*h);
  } else if(st<1.5){ vec2 g=uv/vec2(5.5,4.4); vec2 f=fract(g); vec2 id=floor(g); float win=wall?step(0.3,f.x)*step(f.x,0.7)*step(0.35,f.y)*step(f.y,0.75):0.0; float h=bHash(id+seed*19.0);
    base*=0.86+0.14*bHash(floor(uv/3.0)+seed); base=mix(base,vec3(0.04,0.05,0.06),win); base=mix(base,vec3(0.03),crkM*0.9); bEmis=win*step(1.0-uNight*0.35-0.03,h)*step(dmg,0.3)*vec3(1.0,0.8,0.5)*(0.2+uNight*1.3); bRough=mix(0.92,0.3,win);
  } else if(st<2.5){ float rib=step(0.9,fract(uv.x*0.25))+step(0.9,fract(uv.y*0.25)); base*=0.8+0.2*bHash(floor(uv*0.5)+seed)-rib*0.12; base=mix(base,vec3(0.2,0.09,0.04),crkM*0.7); bRough=0.55;
  } else if(st<3.5){ float wl=smoothstep(4.0,3.0,vPL.y); base=mix(base,vec3(0.32,0.07,0.05),wl*(wall?1.0:0.0)); base*=0.85+0.15*bHash(floor(uv/vec2(9.0,2.5))+seed); base=mix(base,vec3(0.1,0.05,0.03),crkM*0.8); bRough=0.6;
  } else if(st<4.5){ base*=0.75+0.35*bHash(floor(uv*0.35)+seed); base=mix(base,vec3(0.03),crkM); bRough=0.95;
  } else if(st<5.5){ float slab=step(fract(vPL.y/3.7),0.2); float colm=step(fract(uv.x/7.0),0.12); base=mix(vec3(0.025,0.022,0.02),vec3(0.5,0.48,0.45),max(slab,colm*0.8)); if(!wall) base=vec3(0.3); bEmis=vec3(1.0,0.35,0.05)*step(0.985,bHash(floor(uv/vec2(7.0,3.7))+seed+floor(uTime*3.0)))*0.9; bRough=1.0;
  } else if(st<6.5){ base*=0.55+0.6*bHash(floor(uv*0.6)+seed*7.0); bRough=1.0;
  } else if(st<7.5){ base*=0.82+0.18*sin(uv.x*2.2); base=mix(base,vec3(0.06),crkM); float door=wall?step(abs(fract(uv.x/30.0)-0.5),0.3)*step(vPL.y,12.0)*step(0.5,an.z):0.0; base=mix(base,vec3(0.12,0.13,0.14),door); bRough=0.5;
  } else { base*=0.8+0.2*step(0.5,fract(uv.x*0.45)); base=mix(base,vec3(0.07),crkM); bRough=0.6; }
  base*=1.0-dmg*0.35; diffuseColor.rgb=base; }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(bRough, bRough*0.6, uWet);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += bEmis;');
    };
    const im = this.cm = new T.InstancedMesh(geo, m, n); im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true;
    for (const c of this.chunks) { const i = c.i; aOff[i * 3] = c.lx; aOff[i * 3 + 1] = c.ly; aOff[i * 3 + 2] = c.lz; aSize[i * 3] = c.sx; aSize[i * 3 + 1] = c.sy; aSize[i * 3 + 2] = c.sz; aInfo[i * 4] = c.style; aInfo[i * 4 + 1] = c.s.seed + (c.rub ? i * .13 : 0); aInfo[i * 4 + 2] = 0; im.setColorAt(i, _c1.set(c.color)); this.setChunk(c); }
    geo.setAttribute('aOff', new T.InstancedBufferAttribute(aOff, 3)); geo.setAttribute('aSize', new T.InstancedBufferAttribute(aSize, 3)); this.infoAttr = new T.InstancedBufferAttribute(aInfo, 4); this.infoAttr.setUsage(T.DynamicDrawUsage); geo.setAttribute('aInfo', this.infoAttr);
    this.grp.add(im);
  }
  setChunk(c) {
    const s = c.s; if (!c.on) { this.cm.setMatrixAt(c.i, _m1.makeScale(0, 0, 0)); this.cm.instanceMatrix.needsUpdate = true; return; }
    _q1.setFromAxisAngle(_v1.set(0, 1, 0), s.rot);
    if (c.rub) { _q2.setFromEuler(new T.Euler(c.rx, c.i, c.rz)); _q1.multiply(_q2); _v2.set(c.lx, c.ly, c.lz).applyAxisAngle(_v1, s.rot); }
    else { let ly = c.ly, sy = c.sy; if (c.core) { sy = Math.max(1, s.top - 1); ly = sy / 2; } _v2.set(c.lx, ly - s.sink, c.lz); if (s.tilt) { _q2.setFromAxisAngle(_v3.set(Math.cos(s.tax), 0, Math.sin(s.tax)), s.tilt); _v2.applyQuaternion(_q2); _q1.multiply(_q2); } _v2.applyAxisAngle(_v1, s.rot); _v4.set(c.sx, sy, c.sz); }
    if (c.rub) _v4.set(c.sx, c.sy, c.sz);
    _v2.x += s.x; _v2.y += s.y0; _v2.z += s.z; this.cm.setMatrixAt(c.i, _m1.compose(_v2, _q1, _v4)); this.cm.instanceMatrix.needsUpdate = true;
  }
  refresh(s) { for (const c of s.chunks) this.setChunk(c); }
  near(x, z, r, out = []) { out.length = 0; const k0 = Math.floor((x - r) / 100), k1 = Math.floor((x + r) / 100), j0 = Math.floor((z - r) / 100), j1 = Math.floor((z + r) / 100); for (let i = k0; i <= k1; i++) for (let j = j0; j <= j1; j++) { const a = this.grid.get(i * 1000 + j); if (a) for (const s of a) if (s.state < 3 && out.indexOf(s) < 0 && hyp(s.x - x, s.z - z) < r + s.r) out.push(s); } return out; }
  // world -> structure local
  toLocal(s, x, z, o) { const dx = x - s.x, dz = z - s.z; o.x = dx * s.c - dz * s.s; o.z = dx * s.s + dz * s.c; return o; }
  // is a point inside a standing structure? returns structure
  pointIn(p) { const a = this.near(p.x, p.z, 4, this._pn || (this._pn = [])); for (const s of a) { if (s.state >= 2) continue; if (p.y > s.y0 + s.top || p.y < s.y0 - 4) continue; this.toLocal(s, p.x, p.z, _v4); if (Math.abs(_v4.x) < s.w / 2 && Math.abs(_v4.z) < s.d / 2) { if (s.kind === 'open') { let hit = false; for (const c of s.chunks) if (c.on && !c.core && Math.abs(_v4.x - c.lx) < c.sx / 2 + 2 && Math.abs(_v4.z - c.lz) < c.sz / 2 + 2 && Math.abs(p.y - s.y0 - c.ly) < c.sy / 2 + 2) { hit = true; break; } if (!hit) continue; } return s; } } return null; }
  // circle overlap with standing structures (for body collision); cb(struct)
  overlap(x, z, r, topY, cb) { const a = this.near(x, z, r, this._ov || (this._ov = [])); for (const s of a) { if (s.state >= 2 || topY < s.y0 - 2) continue; this.toLocal(s, x, z, _v4); const dx = Math.max(Math.abs(_v4.x) - s.w / 2, 0), dz = Math.max(Math.abs(_v4.z) - s.d / 2, 0); if (dx * dx + dz * dz < r * r) cb(s); } }
  // damage chunks near a world point. returns chunks destroyed
  hit(p, radius, dmg, src) {
    const a = this.near(p.x, p.z, radius, this._hn || (this._hn = [])); let killed = 0;
    for (const s of a) {
      if (s.state >= 2) continue; this.toLocal(s, p.x, p.z, _v4); const lx = _v4.x, lz = _v4.z, ly = p.y - s.y0; let changed = false, any = false;
      for (const c of s.chunks) {
        if (!c.on || c.core) continue; const dx = Math.max(Math.abs(lx - c.lx) - c.sx * .5, 0), dy = Math.max(Math.abs(ly - c.ly) - c.sy * .5, 0), dz = Math.max(Math.abs(lz - c.lz) - c.sz * .5, 0), dd = hyp(dx, dy, dz); if (dd > radius) continue;
        any = true; c.hp -= dmg * (1 - .6 * dd / radius);
        if (c.hp <= 0) { c.on = false; s.alive--; killed++; changed = true; this.setChunk(c); this.chunkFx(c, p); }
        else { this.aInfo[c.i * 4 + 2] = 1 - c.hp / c.max; this.infoAttr.needsUpdate = true; }
      }
      if (any && !changed && Math.random() < .3) { _v1.set(p.x, p.y, p.z); FX.sparks(_v1, 0xcfe6ff, 4, 30, 1.5); }
      if (changed) this.assess(s, lx, lz);
    }
    if (killed) { this.dmgDone += killed; if (src && src.gain) src.gain(killed * .6); }
    return killed;
  }
  chunkW(c, o) { const s = c.s; o.set(c.lx, c.ly - s.sink, c.lz).applyAxisAngle(_v1.set(0, 1, 0), s.rot); o.x += s.x; o.y += s.y0; o.z += s.z; return o; }
  chunkFx(c, p) { const w = this.chunkW(c, new V3()), sz = Math.min(c.sx, c.sy, c.sz); FX.debris(w, sz * .5, G.qName === 'low' ? 3 : 6, c.style === 0 ? 0x8ea0b0 : c.color, 45); FX.dust(w, sz * .9, 5); if (c.style === 0) FX.sparks(w, 0xd8f0ff, 10, 50, 1.6, 90); Aud.play(c.style === 0 ? 'crack' : 'hit', .45, w); if (c.s.explosive) { FX.fire(w, sz, 6); } }
  assess(s, lx = 0, lz = 0) {
    // recompute top + support
    let top = 0, bottomOn = 0, bottomTot = 0, minLy = 1e9; for (const c of s.chunks) if (!c.core) minLy = Math.min(minLy, c.ly - c.sy / 2);
    for (const c of s.chunks) { if (c.core) continue; const base = c.ly - c.sy / 2 - minLy < 2; if (base) bottomTot++; if (c.on) { top = Math.max(top, c.ly + c.sy / 2); if (base) bottomOn++; } }
    s.top = top; if (s.core) this.setChunk(s.core);
    const f = s.alive / s.total, sup = bottomTot ? bottomOn / bottomTot : 1;
    if (f < .42 || sup <= .26 || s.alive <= 1) return this.collapse(s);
    if ((f < .75 || sup < .76) && s.state === 0) { s.state = 1; s.tax = Math.atan2(lz, lx) + PI / 2; s.tiltT = (s.float ? .16 : .05 + .07 * (1 - f)) * (Math.random() < .5 ? 1 : -1); if (s.kind === 'tower') Aud.play('crack', .7, _v1.set(s.x, s.y0, s.z)); }
    else if (s.state === 1) s.tiltT = Math.sign(s.tiltT) * Math.min(.2, Math.abs(s.tiltT) + .02);
  }
  collapse(s) {
    if (s.state >= 2) return; s.state = 2; s.ct = 0; const p = new V3(s.x, s.y0 + 10, s.z); Aud.play('collapse', clamp(s.H / 120, .4, 1), p); FX.shake(.25, p); this.dmgDone += 4;
    if (s.explosive) { p.y = s.y0 + s.H * .4; FX.blast(p, s.explosive, 0xff9a3a); areaDamage(p, s.explosive, 70, 'fire', null, { kb: 60 }); this.hit(p, s.explosive * .8, 90); }
    if (G.match) G.match.onCollapse && G.match.onCollapse(s);
  }
  updateStructs(dt) {
    for (const s of this.structs) {
      if (s.state === 1 && Math.abs(s.tilt - s.tiltT) > .0005) { s.tilt = damp(s.tilt, s.tiltT, 1.2, dt); this.refresh(s); }
      else if (s.state === 2) {
        s.ct += dt; const dur = 1.6 + s.H / 90, f = s.ct / dur; s.sink = (s.H + 6) * easeIn(sat(f)); s.tilt += Math.sign(s.tiltT || 1) * dt * .1; _v1.set(s.x + rnd(-s.w, s.w) * .5, s.y0 + 4, s.z + rnd(-s.d, s.d) * .5);
        if (s.float) { if (Math.random() < .4) FX.puff(_v1, 0xcfe6f0, 3, s.w * .2, 14, 1.2, false); } else { FX.dust(_v1, s.r * .9, 2); if (Math.random() < .25) { _v1.y += rnd(s.H * (1 - f)); FX.debris(_v1, 5, 2, 0x8a8a88, 30); FX.fire(_v1, 8, 2); } }
        FX.shake(dt * .5, _v1);
        if (f >= 1) { s.state = 3; for (const c of s.chunks) c.on = false; if (!s.float) { for (const c of s.rub) c.on = true; s.smoke = rnd(14, 30); } _v1.set(s.x, s.y0 + 6, s.z); FX.dust(_v1, s.r * 1.6, 18); FX.shake(.3, _v1); }
        this.refresh(s); if (s.state === 3) for (const c of s.rub) this.setChunk(c);
      }
    }
    // smouldering wounds and rubble fires
    this.smokeT -= dt; if (this.smokeT <= 0) { this.smokeT = .12; for (let k = 0; k < 3; k++) { const s = pick(this.structs); if (!s) break; if (s.state === 3 && s.smoke > 0) { s.smoke -= .5; _v1.set(s.x + rnd(-.3, .3) * s.w, s.y0 + 6, s.z + rnd(-.3, .3) * s.d); FX.smokeAt(_v1, 12, 1); if (Math.random() < .5) FX.fire(_v1, 9, 2); } else if (s.state < 2 && s.alive < s.total) { const c = pick(s.chunks); if (!c.on && !c.core && !c.rub) { this.chunkW(c, _v1); FX.smokeAt(_v1, 9, 1, .16); if (Math.random() < .35) FX.fire(_v1, 6, 1); } } } }
  }
  /* ---------------- props: trees, vehicles, trains ---------------- */
  addTree(x, z, s = 1, kind = 0) { if (Math.random() > G.q.tree) return; this.trees.push({ x, z, s, kind, on: true }); }
  addLane(ax, az, bx, bz, n = 3, speed = 20) { const L = { ax, az, bx, bz, len: hyp(bx - ax, bz - az) }; this.lanes.push(L); for (let i = 0; i < n; i++) this.cars.push({ L, t: Math.random(), sp: speed * rnd(.7, 1.2) / L.len, on: true, kind: Math.random() < .2 ? 1 : 0, col: pick([0xc9c9c9, 0x2b2b30, 0xd8b23a, 0x8f1f1f, 0x23457a, 0xffffff, 0x444a52]), p: new V3() }); }
  addParked(x, z, rot, kind = 1, color = 0x4f5a3a) { this.cars.push({ L: null, on: true, kind, col: color, p: new V3(x, this.h(x, z), z), rot }); }
  addTrain(pts, y, n = 5) { let len = 0; const segs = []; for (let i = 0; i < pts.length - 1; i++) { const l = hyp(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); segs.push(l); len += l; } const t = { pts, segs, len, y, s: rnd(len), cars: [], sp: 34, on: true }; for (let i = 0; i < n; i++) { const c = { L: null, train: t, k: i, on: true, kind: 2, col: i ? 0xb8bcc2 : 0xd24a2a, p: new V3() }; t.cars.push(c); this.cars.push(c); } this.trains.push(t); }
  buildProps() {
    if (this.trees.length) {
      const g0 = mergeGeos([[tr(new T.CylinderGeometry(.6, .9, 6, 5), 0, 3, 0), 0x4a3524], [tr(new T.IcosahedronGeometry(4.6, 0), 0, 9, 0), 0x2f6a2e], [tr(new T.IcosahedronGeometry(3.4, 0), 2, 11.5, 1), 0x3b7d34], [tr(new T.IcosahedronGeometry(3.2, 0), -2, 10.6, -1.5), 0x275a2a]]);
      const g1 = mergeGeos([[tr(new T.CylinderGeometry(.5, .8, 5, 5), 0, 2.5, 0), 0x3a2a20], [tr(new T.ConeGeometry(4.2, 9, 6), 0, 8, 0), 0x1f4a34], [tr(new T.ConeGeometry(3, 7, 6), 0, 13, 0), 0x2a5a40], [tr(new T.ConeGeometry(1.8, 5, 6), 0, 17, 0), 0x356a4c]]);
      const g2 = mergeGeos([[tr(new T.CylinderGeometry(.5, .8, 14, 5), 0, 7, 0), 0x6a5a3a], [tr(new T.ConeGeometry(6.5, 2.5, 7), 0, 15, 0), 0x2f7a35], [tr(new T.ConeGeometry(5, 3.5, 7), 0, 16.4, 0), 0x3f8f3a]]);
      this.treeM = [g0, g1, g2].map((g, k) => { const list = this.trees.filter(t => t.kind === k); if (!list.length) { g.dispose(); return null; } const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, flatShading: true }), list.length); m.castShadow = G.qName !== 'low'; m.frustumCulled = false; list.forEach((t, i) => { t.m = m; t.i = i; _q1.setFromAxisAngle(_v1.set(0, 1, 0), rnd(TAU)); m.setMatrixAt(i, _m1.compose(_v2.set(t.x, this.h(t.x, t.z) - .5, t.z), _q1, _v3.setScalar(t.s * 1.7))); }); this.grp.add(m); return m; });
      this.treeGrid = new Map(); for (const t of this.trees) { const k = Math.floor(t.x / 60) * 1000 + Math.floor(t.z / 60); let a = this.treeGrid.get(k); if (!a) this.treeGrid.set(k, a = []); a.push(t); }
    }
    if (this.cars.length) {
      const car = mergeGeos([[tr(new T.BoxGeometry(1, .5, 1), 0, .3, 0), 0xffffff], [tr(new T.BoxGeometry(.9, .36, .55), 0, .72, -.05), 0x9aa4ad]]);
      const m = this.carM = new T.InstancedMesh(car, new T.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .3, emissive: 0x1c1a14, emissiveIntensity: this.time.night }), this.cars.length); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = G.qName !== 'low';
      this.cars.forEach((c, i) => { c.i = i; m.setColorAt(i, _c1.set(c.col)); c.sz = c.kind === 2 ? [5.2, 6.5, 26] : c.kind === 1 ? [4.6, 5.5, 13] : [3.6, 3.6, 8]; if (!c.L && !c.train) { _q1.setFromAxisAngle(_v1.set(0, 1, 0), c.rot); m.setMatrixAt(i, _m1.compose(c.p, _q1, _v3.set(...c.sz))); } }); this.grp.add(m);
    }
  }
  updateProps(dt) {
    if (!this.carM) return; const m = this.carM, up = _v1.set(0, 1, 0);
    for (const t of this.trains) { if (!t.on) continue; t.s = (t.s + t.sp * dt) % t.len; for (const c of t.cars) { if (!c.on) continue; let s = (t.s - c.k * 28 + t.len * 4) % t.len, i = 0; while (s > t.segs[i]) { s -= t.segs[i]; i++; } const a = t.pts[i], b = t.pts[i + 1], f = s / t.segs[i]; c.p.set(lerp(a[0], b[0], f), t.y, lerp(a[1], b[1], f)); _q1.setFromAxisAngle(up, Math.atan2(b[0] - a[0], b[1] - a[1])); m.setMatrixAt(c.i, _m1.compose(c.p, _q1, _v3.set(...c.sz))); } if (t.sup) { const c = t.cars[0]; _v2.copy(c.p); _v2.y -= 4; if (!this.pointIn(_v2)) { t.on = false; for (const k of t.cars) this.killCar(k, true); } } }
    for (const c of this.cars) { if (!c.on || !c.L) continue; const L = c.L; c.t += c.sp * dt; if (c.t > 1) c.t -= 1; c.p.set(lerp(L.ax, L.bx, c.t), 0, lerp(L.az, L.bz, c.t)); c.p.y = this.h(c.p.x, c.p.z); if (this.water != null && c.p.y < this.water) c.p.y = -100; _q1.setFromAxisAngle(up, Math.atan2(L.bx - L.ax, L.bz - L.az)); m.setMatrixAt(c.i, _m1.compose(c.p, _q1, _v3.set(...c.sz))); }
    m.instanceMatrix.needsUpdate = true;
  }
  killCar(c, boom) { if (!c.on) return; c.on = false; this.carM.setMatrixAt(c.i, _m1.makeScale(0, 0, 0)); this.carM.instanceMatrix.needsUpdate = true; if (boom) { FX.fire(c.p, 6, 4); FX.sparks(c.p, 0xffb060, 6, 40); FX.debris(c.p, 2.5, 3, c.col, 35); FX.smokeAt(c.p, 6, 2); Aud.play('shot', .35, c.p); } }
  // crush trees + vehicles under a footprint
  crush(x, z, r, y) {
    if (this.treeGrid) { const k0 = Math.floor((x - r) / 60), k1 = Math.floor((x + r) / 60), j0 = Math.floor((z - r) / 60), j1 = Math.floor((z + r) / 60); for (let i = k0; i <= k1; i++) for (let j = j0; j <= j1; j++) { const a = this.treeGrid.get(i * 1000 + j); if (a) for (const t of a) if (t.on && hyp(t.x - x, t.z - z) < r) { t.on = false; t.m.setMatrixAt(t.i, _m1.makeScale(0, 0, 0)); t.m.instanceMatrix.needsUpdate = true; if (Math.random() < .5) { _v2.set(t.x, this.h(t.x, t.z) + 5, t.z); FX.puff(_v2, 0x3a6a30, 3, 5, 12, 1, false); } } } }
    for (const c of this.cars) if (c.on && Math.abs(c.p.x - x) < r && Math.abs(c.p.z - z) < r && (y == null || Math.abs(c.p.y - y) < r) && hyp(c.p.x - x, c.p.z - z) < r) this.killCar(c, true);
  }
  grabCar(p, r) { let best = null, bd = r; for (const c of this.cars) { if (!c.on) continue; const d = c.p.distanceTo(p); if (d < bd) { bd = d; best = c; } } if (best) { const o = { p: best.p.clone(), col: best.col, sz: best.sz }; this.killCar(best, false); return o; } return null; }
  /* ---------------- weather ---------------- */
  buildRain() {
    if (!this.wx.rain) return; const n = Math.round(G.q.rain * this.wx.rain), P = new Float32Array(n * 6), E = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const x = rnd(-1, 1), y = rnd(0, 1), z = rnd(-1, 1); P.set([x, y, z, x, y, z], i * 6); E[i * 2] = 0; E[i * 2 + 1] = 1; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aE', new T.BufferAttribute(E, 1));
    this.rainU = { uTime: { value: 0 }, uWind: { value: new V3(this.wind.x * 2.5, -170, this.wind.z * 2.5) }, uCol: { value: col(0xaec4d8).multiplyScalar(lerp(1, .5, this.time.night)) } };
    this.rain = new T.LineSegments(g, new T.ShaderMaterial({ uniforms: this.rainU, transparent: true, depthWrite: false, vertexShader: 'attribute float aE; uniform float uTime; uniform vec3 uWind; varying float vA; void main(){ vec3 b = position*vec3(260.0,240.0,260.0); vec3 p = b + uWind*uTime; p.xz = mod(p.xz + cameraPosition.xz + 260.0, 520.0) - 260.0 + cameraPosition.xz; p.y = mod(p.y + 0.0, 240.0) - 60.0 + cameraPosition.y; p += normalize(uWind)*aE*-7.0; vA = 0.5 - aE*0.3; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.0); }', fragmentShader: 'uniform vec3 uCol; varying float vA; void main(){ gl_FragColor = vec4(uCol, vA*0.55); }' }));
    this.rain.frustumCulled = false; this.rain.renderOrder = 9; this.grp.add(this.rain);
  }
  strike(p, far) { // lightning from the sky
    const a = new V3(p.x + rnd(-80, 80), p.y + 900, p.z + rnd(-80, 80)); FX.bolt(a, p, 0xcfe4ff, far ? 9 : 7, .3, 4); this.flash = 1; Aud.play('thunder', far ? .5 : 1, far ? null : p);
  }
  say(text, dur = 3.5) { this.msg = { text, t: dur }; if (typeof UI !== 'undefined') UI.banner(text, dur); }
  update(dt) {
    this.t += dt; const cam = G.cam.position;
    this.sky.position.copy(cam); this.skyU.uTime.value = this.t; this.gU.uTime.value = this.t; if (this.uC) this.uC.uTime.value = this.t;
    if (this.waterN) { this.waterN.offset.x = this.t * .012; this.waterN.offset.y = this.t * .019; }
    if (this.rain) this.rainU.uTime.value = this.t;
    // sun follows the action for stable shadows
    const f = G.player ? G.player.pos : _v1.set(0, 0, 0); this.sun.target.position.set(f.x, 0, f.z); this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 1100);
    // thunderstorm
    if (this.wx.storm) { this.nextBolt -= dt; if (this.nextBolt <= 0) { this.nextBolt = rnd(5, 12); const a = rnd(TAU), r = rnd(250, 1100); let p = new V3(Math.cos(a) * r, 0, Math.sin(a) * r); const tall = this.structs.filter(s => s.state < 2 && s.H > 120); if (tall.length && Math.random() < .35) { const s = pick(tall); p.set(s.x, s.y0 + s.top, s.z); this.hit(p, 22, 40); FX.sparks(p, 0xcfe4ff, 20, 80); } else p.y = this.h(p.x, p.z); this.strike(p, r > 600); } }
    if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 3.2); const k = this.flash * this.flash; this.hemi.intensity = this.baseHemi + k * 5; this.skyU.uFlash.value = k; }
    this.updateStructs(dt); this.updateProps(dt);
    if (this.def.update) this.def.update(this, dt);
    // distant sirens once the damage starts
    if (this.id === 'city' || this.id === 'harbor') { this.sirenT -= dt; if (this.sirenT <= 0 && this.dmgDone > 3) { this.sirenT = rnd(14, 30); Aud.play('siren', .7); } }
  }
  // lava test
  inLava(x, z) { for (const L of this.lava) { const w = L.w * (L.set ? this.erupt : 1); if (w < 2) continue; const p = L.pts; for (let i = 0; i < p.length - 1; i++) { const ax = p[i][0], az = p[i][1], bx = p[i + 1][0] - ax, bz = p[i + 1][1] - az, t = sat(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)); if (hyp(x - ax - bx * t, z - az - bz * t) < w * .5) return true; } } return false; }
  dispose() { Aud.stopLoops(); if (this.envRT) { G.scene.environment = null; this.envRT.dispose(); } G.scene.fog = null; disposeTree(this.grp); if (this.lavaTex) this.lavaTex.dispose(); if (this.waterN) this.waterN.dispose(); }
}

/* ---------------- the four arenas ---------------- */
const roadRect = (cx, x, z, w, d, c) => { cx.fillStyle = c; cx.fillRect(x - w / 2, z - d / 2, w, d); };
const SPAWN_CLEAR = 78;
const MAPS = {
  /* 1 — MERIDIAN CITY: dense towers, river bridges, elevated rail */
  city: {
    name: 'Meridian City', desc: 'Towers on wide avenues flanking an open central mall and park, with river bridges and an elevated railway.', water: -5, spawns: [[-75, 0, 262], [-75, 0, -262]],
    h(x, z) { const r = sstep(408, 432, x) * (1 - sstep(540, 566, x)); return -16 * r + (x > 566 ? 2 : 0); },
    tint(x, z, y, c) { c.set(0x4a4d50); },
    paint(cx, W) {
      cx.fillStyle = '#3b3d40'; cx.fillRect(-700, -700, 1400, 1400);
      const P = 150; // block pitch: 88 m blocks on 62 m avenues, wide enough for a titan
      for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const x = i * P, z = j * P; if (x > 370 || MAPS.city.park(i, j)) continue; if (MAPS.city.plaza(i, j)) { cx.fillStyle = '#7d7a72'; cx.fillRect(x - 44, z - 44, 88, 88); cx.strokeStyle = '#96928a'; cx.lineWidth = 1; for (let k = -33; k <= 33; k += 22) { cx.beginPath(); cx.moveTo(x + k, z - 44); cx.lineTo(x + k, z + 44); cx.moveTo(x - 44, z + k); cx.lineTo(x + 44, z + k); cx.stroke(); } cx.fillStyle = '#4a6a40'; cx.fillRect(x - 40, z - 40, 80, 9); cx.fillRect(x - 40, z + 31, 80, 9); continue; } cx.fillStyle = '#6c6a66'; cx.fillRect(x - 44, z - 44, 88, 88); cx.strokeStyle = '#8b8882'; cx.lineWidth = 2; cx.strokeRect(x - 44, z - 44, 88, 88); }
      // the central park: lawns, paths and a pond-coloured plaza
      cx.fillStyle = '#3f5c38'; cx.fillRect(-194, -194, 238, 238); for (let k = 0; k < 160; k++) { cx.fillStyle = `rgba(${40 + rnd(40) | 0},${80 + rnd(50) | 0},${40 + rnd(30) | 0},.35)`; cx.beginPath(); cx.ellipse(-75 + rnd(-112, 112), -75 + rnd(-112, 112), rnd(6, 22), rnd(5, 16), rnd(3), 0, TAU); cx.fill(); }
      cx.strokeStyle = '#b9b29c'; cx.lineWidth = 5; cx.beginPath(); cx.moveTo(-194, -194); cx.lineTo(44, 44); cx.moveTo(-194, 44); cx.lineTo(44, -194); cx.stroke(); cx.lineWidth = 4; cx.beginPath(); cx.arc(-75, -75, 46, 0, TAU); cx.stroke(); cx.fillStyle = '#a8a290'; cx.beginPath(); cx.arc(-75, -75, 20, 0, TAU); cx.fill();
      cx.strokeStyle = '#8b8882'; cx.lineWidth = 2; cx.strokeRect(-194, -194, 238, 238);
      for (const sp of MAPS.city.spawns) { cx.fillStyle = '#77746e'; cx.beginPath(); cx.arc(sp[0], sp[2], 92, 0, TAU); cx.fill(); cx.strokeStyle = '#a39f96'; cx.lineWidth = 1.5; for (const r of [92, 60, 28]) { cx.beginPath(); cx.arc(sp[0], sp[2], r, 0, TAU); cx.stroke(); } }
      cx.strokeStyle = '#d8c66a'; cx.lineWidth = .9; cx.setLineDash([7, 9]); for (let i = -5; i <= 5; i++) { const v = i * P + P / 2; cx.beginPath(); cx.moveTo(v, -700); cx.lineTo(v, 700); cx.moveTo(-700, v); cx.lineTo(400, v); cx.stroke(); } cx.setLineDash([]);
      cx.fillStyle = '#e9e9e2'; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const x = i * P + P / 2, z = j * P + P / 2; if (x > 380) continue; for (let k = -10; k <= 10; k++) { cx.fillRect(x + k * 2.6 - .6, z - 38, 1.2, 6); cx.fillRect(x - 38, z + k * 2.6 - .6, 6, 1.2); } }
      cx.fillStyle = '#5a564e'; cx.fillRect(396, -700, 16, 1400); cx.fillRect(560, -700, 140, 1400); cx.fillStyle = '#22343a'; cx.fillRect(412, -700, 148, 1400);
    },
    park(i, j) { return (i === -1 || i === 0) && (j === -1 || j === 0); },
    plaza(i, j) { return (i === -1 || i === 0) && (j === -2 || j === 1 || j === 2); }, // paved squares: with the park they form an open mall from spawn to spawn
    populate(W) {
      const P = 150, rng = mulberry(77), pal = [0x8fa3b8, 0x9c9488, 0x6f8196, 0xa89f93, 0x7d8c8f, 0xb3a58f, 0x5f6e80, 0x8a7f78];
      for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
        const x = i * P, z = j * P; if (x > 370 || hyp(x, z) > 640) continue;
        if (this.park(i, j)) { for (let k = 0; k < 14; k++) { const tx = x + (rng() - .5) * 130, tz = z + (rng() - .5) * 130; if (hyp(tx + 75, tz + 75) > 52 && Math.abs(Math.abs(tx + 75) - Math.abs(tz + 75)) > 9) W.addTree(tx, tz, .9 + rng() * .7, 0); } continue; }
        if (this.plaza(i, j)) { for (const oz of [-35, 35]) for (let k = 0; k < 4; k++) W.addTree(x - 33 + k * 22, z + oz, .7 + rng() * .3, 0); continue; }
        const core = 1 - sat(hyp(x + 60, z) / 520), n = rng() < .35 ? 1 : rng() < .6 ? 2 : 4;
        const mk = (ox, oz, w, d) => { const H = Math.round((34 + rng() * 60 + core * core * 200 * (0.4 + rng())) / 5) * 5; W.tower(x + ox, z + oz, w, d, Math.min(H, 290), 0, pal[(rng() * pal.length) | 0], rng() < .72 ? 0 : 1); };
        if (n === 1) mk(0, 0, 70 + rng() * 10, 70 + rng() * 10); else if (n === 2) { if (rng() < .5) { mk(-21, 0, 38, 78); mk(21, 0, 38, 78); } else { mk(0, -21, 78, 38); mk(0, 21, 78, 38); } } else for (const a of [-21, 21]) for (const b of [-21, 21]) mk(a, b, 36, 36);
        if (rng() < .5) for (let k = 0; k < 3; k++) W.addTree(x - 50 + k * 30, z + 49, .6, 0);
      }
      // river bridges (suspension towers + deck sections)
      for (const bz of [-225, 225]) { const bx = []; for (let k = 0; k < 9; k++) bx.push([-96 + k * 24, 27, 0, 24, 5, 26, 2, 0x6b7076, 2.2]); for (const tx of [-58, 58]) { for (let k = 0; k < 4; k++) for (const s of [-10.5, 10.5]) bx.push([tx, 11 + k * 22, s, 8, 22, 5, 1, 0x8d8478, 2.5]); bx.push([tx, 86, 0, 8, 6, 26, 1, 0x8d8478, 2.5]); } for (const tx of [-102, 102]) bx.push([tx, 12, 0, 12, 24, 26, 1, 0x7a7469, 3]); W.addStruct(486, bz, 0, 216, 26, 92, bx, { kind: 'open', y: -6, noRubble: true }); W.addLane(380, bz - 6, 600, bz - 6, 3); W.lanes[W.lanes.length - 1].y = 24; }
      // elevated railway
      const ty = 30, tz = 75; for (let k = -5; k <= 3; k++) { const x = k * 100 + 20; W.addStruct(x, tz, 0, 100, 12, ty, [[0, ty - 2, 0, 100, 4, 12, 2, 0x5f666c, 2], [-30, (ty - 4) / 2, 0, 6, ty - 4, 7, 1, 0x8a857c, 2.5], [30, (ty - 4) / 2, 0, 6, ty - 4, 7, 1, 0x8a857c, 2.5]], { kind: 'open', noRubble: true }); }
      W.addTrain([[-520, tz], [360, tz]], ty + 3.4, 6); W.trains[0].sup = true;
      // traffic
      for (let i = -4; i <= 3; i++) { const v = i * P + P / 2; if (v < 380) { W.addLane(v - 9, -560, v - 9, 560, 4); W.addLane(v + 9, 560, v + 9, -560, 4); } W.addLane(-560, v - 9, 390, v - 9, 3); W.addLane(390, v + 9, -560, v + 9, 3); }
      for (const c of W.cars) if (c.L && c.L.y) c.yy = c.L.y;
    },
    update(W, dt) { for (const c of W.cars) if (c.on && c.yy) { c.p.y = c.yy; _v2.copy(c.p); _v2.y -= 3; if (!W.pointIn(_v2)) W.killCar(c, false); else { _q1.setFromAxisAngle(_v1.set(0, 1, 0), PI / 2); W.carM.setMatrixAt(c.i, _m1.compose(c.p, _q1, _v3.set(...c.sz))); } } }
  },
  /* 2 — GREYWATER HARBOR: cranes, ships, docks, shallows */
  harbor: {
    name: 'Greywater Harbor', desc: 'Cranes, freighters and docks over shallow water.', water: 0, spawns: [[-120, 0, -150], [120, 0, 170]],
    h(x, z) { const coast = 40 + 34 * Math.sin(x * .006) + 22 * Math.sin(x * .017 + 2); let d = z - coast; for (const px of [-300, -90, 150, 360]) if (Math.abs(x - px) < 30 && z < coast + 190) d = Math.min(d, -1); const land = 4.5 + 9 * sstep(260, 700, -z) * (0.5 + noise3(x * .004, z * .004, 4)); return d < 0 ? land : Math.max(-22, -3 - d * .05 - 5 * sstep(0, 60, d)); },
    tint(x, z, y, c) { if (y < 0) c.set(0x3a4038); else c.set(0x55584f); },
    paint(cx, W) {
      cx.fillStyle = '#4d4f4a'; cx.fillRect(-700, -700, 1400, 1400);
      for (let x = -700; x < 700; x += 8) for (let z = -100; z < 700; z += 8) { const y = MAPS.harbor.h(x + 4, z + 4); if (y < 0) { cx.fillStyle = y < -6 ? '#2a3a3a' : '#5a5a48'; cx.fillRect(x, z, 8, 8); } }
      cx.fillStyle = '#77756c'; for (const px of [-300, -90, 150, 360]) cx.fillRect(px - 30, 0, 60, 250); cx.fillStyle = '#6b6961'; cx.fillRect(-700, -40, 1400, 70);
      cx.strokeStyle = '#d6c25a'; cx.lineWidth = 1.2; cx.setLineDash([8, 8]); cx.beginPath(); cx.moveTo(-700, -5); cx.lineTo(700, -5); cx.stroke(); cx.setLineDash([]);
      cx.fillStyle = '#3c3e40'; cx.fillRect(-700, -212, 1400, 24); cx.fillRect(-12, -700, 24, 500); cx.fillStyle = '#5f5d55'; for (let i = -5; i <= 5; i++) cx.fillRect(i * 110 - 42, -170, 84, 110);
    },
    populate(W) {
      const rng = mulberry(5), cc = [0xb5452a, 0x2a5f8f, 0x3d7a4a, 0xc9a227, 0x8a8f96, 0x7a3b6b];
      // gantry cranes on the piers
      for (const [px, pz] of [[-300, 150], [-90, 170], [150, 120], [360, 160], [-300, 60], [150, 200]]) { const c = px % 4 ? 0xc9541f : 0xd9a514, bx = []; for (const a of [-13, 13]) for (const b of [-9, 9]) for (let k = 0; k < 3; k++) bx.push([a, 11 + k * 22, b, 4, 22, 4, 2, c, 1.6]); bx.push([0, 69, 0, 32, 6, 24, 2, c, 1.6], [0, 78, 22, 7, 7, 80, 2, c, 1.3], [0, 78, -24, 7, 7, 30, 2, c, 1.3], [0, 60, 6, 9, 9, 9, 8, 0xdcdcdc, 1]); W.addStruct(px, pz, rng() < .5 ? 0 : PI / 2, 40, 110, 84, bx, { kind: 'open', y: MAPS.harbor.h(px, pz), noRubble: true }); }
      // ships
      const ship = (x, z, rot, len, color, tank) => { const bx = [], n = 5, sl = len / n; for (let k = 0; k < n; k++) bx.push([0, 5, (k + .5) * sl - len / 2, k === 0 || k === n - 1 ? 22 : 30, 16, sl, 3, color, 2.4]); bx.push([0, 24, -len / 2 + sl * .6, 22, 22, sl * .7, 1, 0xe8e6df, 1.2], [0, 39, -len / 2 + sl * .6, 6, 9, 6, 2, 0x333333, 1]); if (tank) for (let k = 1; k < 4; k++) bx.push([0, 17, (k + .7) * sl - len / 2, 22, 9, sl * .8, 2, 0xb8b8b0, 1.5]); else for (let k = 1; k < 4; k++) for (const a of [-8, 8]) for (let l = 0; l < 2; l++) bx.push([a, 16.5 + l * 7, (k + .7) * sl - len / 2, 13, 7, sl * .85, 8, cc[(rng() * 6) | 0], .8]); W.addStruct(x, z, rot, 30, len, 44, bx, { float: true, y: -5, kind: 'open', noRubble: true, explosive: tank ? 70 : 0 }); };
      ship(-195, 150, 0, 170, 0x26323d, false); ship(255, 170, 0, 150, 0x5a2a22, true); ship(40, 370, 1.1, 190, 0x1e3a4a, false); ship(-380, 400, -.5, 130, 0x444a3a, false); ship(430, 380, .35, 120, 0x3a3f4a, true);
      // warehouses + container yards
      for (let i = -5; i <= 5; i++) { const x = i * 110; if (Math.abs(i) % 2 === 0) { const bx = []; for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) bx.push([(a - 1) * 26, 9, (b - .5) * 48, 26, 18, 48, 7, 0x8d9499, 1.3]); W.addStruct(x, -118, 0, 78, 96, 18, bx, {}); } else { const bx = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) { const hN = 1 + ((rng() * 3) | 0); for (let l = 0; l < hN; l++) bx.push([(a - 1.5) * 18, 3.6 + l * 7.2, (b - 1) * 30, 14, 7, 26, 8, cc[(rng() * 6) | 0], .6]); } W.addStruct(x, -118, 0, 74, 92, 22, bx, { kind: 'open' }); } }
      // fuel tanks + town behind
      for (const [x, z] of [[-470, -110], [-430, -70], [470, -100], [500, -60]]) W.tower(x, z, 30, 30, 26, .4, 0xd8d8d2, 2, { explosive: 75, noCore: true });
      for (let i = 0; i < 26; i++) { const x = -520 + rng() * 1040, z = -260 - rng() * 250; if (Math.abs(x) < 26 || hyp(x, z) > 590) continue; W.tower(x, z, 32 + rng() * 22, 32 + rng() * 22, 30 + rng() * 90, rng() * .3, [0x9c9488, 0x8fa3b8, 0xa89f93, 0x7d6a5f][(rng() * 4) | 0], rng() < .5 ? 0 : 1); }
      W.tower(560, 60, 16, 16, 96, 0, 0xe8e2d6, 1, { tough: 2 }); // lighthouse
      W.addLane(-600, -205, 600, -205, 7); W.addLane(600, -195, -600, -195, 7); W.addLane(-5, -640, -5, -215, 3); W.addLane(5, -215, 5, -640, 3); W.addLane(-600, -8, 600, -8, 5, 12);
      for (let i = 0; i < 30; i++) W.addTree(-600 + rng() * 1200, -470 - rng() * 150, 1, 0);
    }
  },
  /* 3 — IRONSPINE BASE: mountain airfield, hangars, bunkers, avalanches */
  base: {
    name: 'Ironspine Base', desc: 'A mountain airfield ringed by cliffs. Loud impacts bring avalanches.', water: null, spawns: [[-210, 0, 60], [210, 0, -60]],
    h(x, z) { const r = hyp(x, z), a = Math.atan2(z, x); const rim = 575 + 40 * Math.sin(a * 3 + 1) + 26 * Math.sin(a * 7); const up = sstep(rim, rim + 420, r); const n = ridge(x * .0016, z * .0016, 3.3, 4); return up * (140 + 520 * n) * (.55 + .45 * sstep(rim, rim + 900, r)) + sstep(rim - 40, rim + 30, r) * 60 * n + 3 * noise3(x * .01, z * .01, 1) * sstep(300, 560, r); },
    tint(x, z, y, c) { const s = sstep(150, 330, y + 80 * noise3(x * .004, z * .004, 9)); c.set(0x5d5a55).lerp(_c1.set(0xe9eef5), s); if (y < 30) c.set(0x6a6f63); },
    paint(cx, W) {
      cx.fillStyle = '#6b6f66'; cx.fillRect(-700, -700, 1400, 1400);
      for (let i = 0; i < 500; i++) { cx.fillStyle = `rgba(${220 + rnd(30) | 0},${228 + rnd(20) | 0},235,${rnd(.05, .22)})`; const a = rnd(TAU), r = rnd(250, 700); cx.beginPath(); cx.ellipse(Math.cos(a) * r, Math.sin(a) * r, rnd(10, 60), rnd(8, 30), rnd(3), 0, TAU); cx.fill(); }
      cx.save(); cx.rotate(.32); cx.fillStyle = '#2f3134'; cx.fillRect(-470, -34, 940, 68); cx.fillStyle = '#e8e8e0'; for (let i = -11; i <= 11; i++) cx.fillRect(i * 40 - 9, -1.2, 18, 2.4); for (let k = -4; k <= 4; k++) { cx.fillRect(-455, k * 6.5 - 1.5, 26, 3); cx.fillRect(430, k * 6.5 - 1.5, 26, 3); } cx.fillStyle = '#3a3c3f'; cx.fillRect(-300, 34, 44, 150); cx.fillRect(150, -190, 44, 156); cx.fillRect(-320, 180, 420, 40); cx.restore();
      cx.fillStyle = '#4a4c4a'; for (const [x, z] of MAPS.base.pads) { cx.beginPath(); cx.arc(x, z, 34, 0, TAU); cx.fill(); } cx.strokeStyle = '#d6c25a'; cx.lineWidth = 1.5; for (const [x, z] of MAPS.base.pads) { cx.beginPath(); cx.arc(x, z, 24, 0, TAU); cx.stroke(); }
    },
    pads: [[250, 250], [330, 190], [-330, -230]],
    populate(W) {
      const rng = mulberry(11), R = (x, z) => [x * Math.cos(.32) - z * Math.sin(.32), x * Math.sin(.32) + z * Math.cos(.32)];
      // hangars along the apron
      for (let i = 0; i < 6; i++) { const [x, z] = R(-250 + i * 82, 270), bx = []; for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) bx.push([(a - 1) * 23, 13, (b - .5) * 36, 23, 26, 36, 7, 0x7b8478, 1.6]); bx.push([0, 29, 0, 56, 6, 60, 7, 0x69726a, 1.4]); W.addStruct(x, z, -.32, 69, 72, 32, bx, {}); }
      // bunkers
      for (const [x, z] of [[-380, 40], [-340, -120], [380, -60], [300, -260], [60, -330], [-140, -300], [430, 120], [-60, 420]]) W.tower(x, z, 46, 40, 16, rng() * 3, 0x5c6158, 4, { tough: 6, noCore: true });
      // control tower, radar, barracks, fuel depot
      const [cx, cz] = R(60, 160); W.tower(cx, cz, 18, 18, 66, -.32, 0x9aa39a, 1, { tough: 2 }); W.addStruct(cx, cz, -.32, 30, 30, 80, [[0, 72, 0, 30, 12, 30, 0, 0x6f8196, 1.2]], { kind: 'open', noRubble: true });
      for (const [x, z] of [[-430, 250], [200, 380]]) W.addStruct(x, z, rng() * 3, 30, 30, 58, [[0, 15, 0, 14, 30, 14, 1, 0x8a8f88, 2], [0, 38, 0, 6, 16, 6, 2, 0x9a9a9a, 2], [0, 50, 4, 34, 22, 5, 2, 0xd8dcd8, 1.2]], { kind: 'open' });
      for (let i = 0; i < 5; i++) { const [x, z] = R(-300 + i * 60, -150); W.tower(x, z, 46, 22, 14, -.32, 0x6d7466, 1, { tough: 1.4, noCore: true }); }
      for (let i = 0; i < 6; i++) { const [x, z] = R(260 + (i % 3) * 38, -150 - ((i / 3) | 0) * 38); W.tower(x, z, 26, 26, 22, 0, 0xcfd2cc, 2, { explosive: 70, noCore: true }); }
      for (let i = 0; i < 26; i++) { const [x, z] = R(-240 + (i % 13) * 22, 196 + ((i / 13) | 0) * 16); W.addParked(x, z, -.32 + PI / 2, 1, i % 3 ? 0x4f5a3a : 0x5c5a48); }
      for (let i = 0; i < 16; i++) { const [x, z] = R(-420 + rng() * 840, -24 + rng() * 48); if (rng() < .4) W.addParked(x, z, rng() * 6, 0, 0x4f5a3a); }
      W.addLane(...R(-460, 52), ...R(460, 52), 3, 14); W.addLane(...R(460, -52), ...R(-460, -52), 3, 14);
      for (let i = 0; i < 420; i++) { const a = rng() * TAU, r = 470 + rng() * 420, x = Math.cos(a) * r, z = Math.sin(a) * r; if (W.h(x, z) < 230) W.addTree(x, z, 1 + rng() * .8, 1); }
      W.av = { t: rnd(32, 46), st: 0, stress: 0 };
    },
    update(W, dt) {
      const A = W.av; A.stress += G.shake * dt * 2;
      if (A.st === 0) { A.t -= dt * (1 + A.stress); if (A.t <= 0) { A.st = 1; A.t = 3.2; A.a = rnd(TAU); A.stress = 0; W.say('AVALANCHE WARNING', 3); Aud.loop('rumble', .5); A.dir = new V3(-Math.cos(A.a), 0, -Math.sin(A.a)); A.p = new V3(Math.cos(A.a) * 640, 0, Math.sin(A.a) * 640); for (let k = 0; k < 4; k++) FX.tele(_v2.copy(A.p).addScaledVector(A.dir, 140 + k * 130), 110, 3.2, 0xbfe6ff); } }
      else if (A.st === 1) { A.t -= dt; FX.shake(dt * .25); _v2.copy(A.p); _v2.y = W.h(_v2.x, _v2.z) + 30; if (Math.random() < .5) FX.dust(_v2, 60, 2, .95); if (A.t <= 0) { A.st = 2; A.d = 0; Aud.play('collapse', 1); } }
      else { A.d += 150 * dt; _v2.copy(A.p).addScaledVector(A.dir, A.d); _v2.y = W.h(_v2.x, _v2.z) + 14; for (let k = 0; k < 3; k++) { _v3.set(_v2.x + rnd(-100, 100), _v2.y + rnd(30), _v2.z + rnd(-100, 100)); FX.smoke.spawn(_v3.x, _v3.y, _v3.z, A.dir.x * 60 + rnd(-20, 20), rnd(4, 26), A.dir.z * 60 + rnd(-20, 20), rnd(50, 95), rnd(1.6, 3), .95, .97, 1, .7, 30, 0, .6); } FX.shake(dt * .6, _v2); A.tick = (A.tick || 0) - dt; if (A.tick <= 0) { A.tick = .2; areaDamage(_v2, 105, 16, 'area', null, { kb: 70, dir: A.dir, slow: 1.5 }); W.hit(_v2, 90, 22); W.crush(_v2.x, _v2.z, 100); } if (A.d > 1050) { A.st = 0; A.t = rnd(40, 60); Aud.loop('rumble', 0); } }
    }
  },
  /* 4 — CALDERA ISLE: jungle, lava channels, eruption */
  volcano: {
    name: 'Caldera Isle', desc: 'Jungle island under a restless volcano. The eruption redraws the arena.', water: 0, spawns: [[-190, 0, 150], [190, 0, 150]],
    h(x, z) { const r = hyp(x, z), vx = x, vz = z + 880, vr = hyp(vx, vz); const isl = 14 * sstep(660, 520, r + 60 * noise3(x * .004, z * .004, 2)) - 9 * sstep(540, 760, r); const cone = Math.max(0, 560 - vr * .82) * sstep(900, 300, vr) - Math.max(0, 150 - vr) * 1.1; return Math.max(isl + 7 * fbm(x * .006, z * .006, 5, 3) + cone * sstep(-250, -520, z), -24) + (r > 900 && vr > 700 ? -20 : 0); },
    tint(x, z, y, c) { if (y < 1) c.set(0x8a7f5a); else if (y > 120) c.set(0x2a2422).lerp(_c1.set(0x4a3a30), noise3(x * .01, z * .01, 3)); else c.set(0x2f5a2c); },
    paint(cx, W, lx) {
      cx.fillStyle = '#2c5229'; cx.fillRect(-700, -700, 1400, 1400);
      for (let x = -700; x < 700; x += 10) for (let z = -700; z < 700; z += 10) { const y = MAPS.volcano.h(x + 5, z + 5); if (y < 2.5) { cx.fillStyle = y < 0 ? '#5d6a4a' : '#b3a273'; cx.fillRect(x, z, 10, 10); } else if (y > 60) { cx.fillStyle = '#3a302a'; cx.fillRect(x, z, 10, 10); } else if (noise3(x * .02, z * .02, 8) > .62) { cx.fillStyle = '#3e6b33'; cx.fillRect(x, z, 10, 10); } }
      const draw = (L) => { for (const [c, w, col, ctx] of [[cx, L.w + 26, '#241c18', cx], [cx, L.w + 8, '#3a1a10', cx]]) { if (L.set) continue; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); L.pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); } lx.strokeStyle = L.set ? '#00ff00' : '#ff0000'; lx.lineWidth = L.w; lx.lineCap = 'round'; lx.lineJoin = 'round'; lx.shadowBlur = 14; lx.shadowColor = lx.strokeStyle; lx.beginPath(); L.pts.forEach((p, i) => i ? lx.lineTo(p[0], p[1]) : lx.moveTo(p[0], p[1])); lx.stroke(); };
      W.lava = [{ pts: [[-40, -700], [-70, -420], [-150, -250], [-120, -60], [-260, 120], [-330, 330], [-420, 560]], w: 30 }, { pts: [[60, -700], [110, -400], [240, -260], [300, -40], [430, 120], [560, 260]], w: 26 }, { pts: [[0, -700], [10, -380], [40, -160], [-10, 60], [60, 260], [30, 600]], w: 44, set: 1 }, { pts: [[240, -260], [120, -120], [150, 80], [280, 300], [330, 600]], w: 36, set: 1 }, { pts: [[-150, -250], [-320, -180], [-470, -60], [-620, 40]], w: 34, set: 1 }];
      W.lava.forEach(draw); cx.fillStyle = '#6a5a40'; cx.fillRect(-300, 300, 600, 9); cx.fillRect(-4, 150, 9, 160);
    },
    populate(W) {
      const rng = mulberry(31);
      for (let i = 0; i < 1500; i++) { const a = rng() * TAU, r = 60 + rng() * 620, x = Math.cos(a) * r, z = Math.sin(a) * r, y = W.h(x, z); if (y < 3 || y > 110 || W.inLava(x, z) || W.spawns.some(sp => hyp(x - sp[0], z - sp[2]) < 80) || hyp(x, z - 150) < 95) continue; W.addTree(x, z, .9 + rng() * .9, rng() < .55 ? 2 : 0); }
      // research outpost + radio mast + jetty
      for (const [x, z, w, d, h] of [[-60, 330, 50, 30, 18], [40, 340, 40, 34, 24], [120, 330, 34, 30, 14], [-150, 340, 30, 30, 16], [0, 220, 36, 36, 30]]) W.tower(x, z, w, d, h, rng() * .2, 0xcfd3cc, 1, { tough: 1.2 });
      W.addStruct(220, 250, 0, 22, 22, 120, [[0, 20, 0, 10, 40, 10, 2, 0xc8402a, 1.5], [0, 60, 0, 7, 40, 7, 2, 0xe8e8e8, 1.3], [0, 100, 0, 4, 40, 4, 2, 0xc8402a, 1.1]], { kind: 'open' });
      for (const [x, z] of [[-230, 330], [-205, 352]]) W.tower(x, z, 24, 24, 20, 0, 0xd0d0c8, 2, { explosive: 60, noCore: true });
      W.addLane(-290, 304, 290, 304, 4, 12); for (let i = 0; i < 6; i++) W.addParked(-40 + i * 16, 286, PI / 2, i % 2, 0x7a6a4a);
      W.ev = { st: 0, t: 38, bomb: 0 }; W.crater = new V3(0, MAPS.volcano.h(0, -880) + 60, -880);
    },
    update(W, dt) {
      const E = W.ev, c = W.crater; E.t -= dt;
      if (Math.random() < .3) { _v2.set(c.x + rnd(-40, 40), c.y, c.z + rnd(-40, 40)); FX.smoke.spawn(_v2.x, _v2.y, _v2.z, rnd(-8, 8) + W.wind.x * 3, rnd(20, 40) * (1 + W.erupt), rnd(-8, 8), rnd(70, 130), rnd(5, 9), .14, .12, .12, .6, 26, 0, .1); }
      if (E.st === 0 && E.t <= 0) { E.st = 1; E.t = 16; W.say('THE MOUNTAIN STIRS', 3); FX.shake(.5); Aud.play('collapse', .8); }
      else if (E.st === 1) { FX.shake(dt * .12); if (E.t <= 0) { E.st = 2; E.t = 9999; W.say('ERUPTION — NEW LAVA FLOWS', 4); Aud.play('explode', 1); Aud.play('thunder', 1); FX.shake(1.2); W.flash = .8; } }
      else if (E.st === 2) {
        if (W.erupt < 1) { W.erupt = Math.min(1, W.erupt + dt / 14); W.gU.uErupt.value = W.erupt; W.hemi.intensity = W.baseHemi * (1 - .3 * W.erupt); W.baseHemiE = W.hemi.intensity; G.scene.fog.color.lerp(_c1.set(0x3a1f18), dt * .05); G.scene.background = G.scene.fog.color; }
        for (let k = 0; k < 2; k++) FX.glow.spawn(c.x + rnd(-30, 30), c.y, c.z + rnd(-30, 30), rnd(-60, 60), rnd(120, 300), rnd(-60, 60), rnd(18, 40), rnd(1.5, 3), 1, .45, .1, 1, 0, 120, 0);
        E.bomb -= dt; if (E.bomb <= 0) { E.bomb = rnd(1.6, 3.2); const tgt = G.mons.length && Math.random() < .6 ? pick(G.mons).pos : null; const p = new V3((tgt ? tgt.x : 0) + rnd(-150, 150), 0, (tgt ? tgt.z : 0) + rnd(-150, 150)); if (hyp(p.x, p.z) > ARENA_R) p.multiplyScalar(.6); p.y = W.h(p.x, p.z); FX.tele(p, 46, 1.9, 0xff5a1a); W.bombs = W.bombs || []; W.bombs.push({ p, t: 1.9 }); }
      }
      if (W.bombs) for (let i = W.bombs.length - 1; i >= 0; i--) { const b = W.bombs[i]; b.t -= dt; _v2.copy(b.p).lerp(c, sat(b.t / 1.9)); _v2.y += Math.sin(sat(b.t / 1.9) * PI) * 500; FX.glow.spawn(_v2.x, _v2.y, _v2.z, 0, 0, 0, 26, .5, 1, .5, .1, 1, -20, 0, 0); if (b.t <= 0) { W.bombs.splice(i, 1); FX.blast(b.p, 46, 0xff6a1a); areaDamage(b.p, 46, 52, 'fire', null, { kb: 50 }); W.hit(b.p, 40, 70); W.crush(b.p.x, b.p.z, 40); } }
    }
  }
};
const MAP_IDS = ['city', 'harbor', 'base', 'volcano'];

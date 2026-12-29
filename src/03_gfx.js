/* =====================================================================
   GFX — renderer, procedural detail textures, the Sculpt system
   (signed-distance blending -> surface nets -> auto-skinned mesh),
   layered monster material, pooled particles / ribbons / decals / debris
   ===================================================================== */
function initRenderer() {
  const cv = $('c');
  const r = G.ren = new T.WebGLRenderer({ canvas: cv, antialias: !IS_TOUCH, powerPreference: 'high-performance', alpha: false });
  r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = true;
  G.scene = new T.Scene(); G.cam = new T.PerspectiveCamera(58, 1, 2, 4000);
  G.pmrem = new T.PMREMGenerator(r);
  window.addEventListener('resize', resize); window.addEventListener('orientationchange', () => setTimeout(resize, 250));
  resize();
}
function resize() {
  if (!G.ren) return; const w = window.innerWidth, h = window.innerHeight, dpr = window.devicePixelRatio || 1;
  const scale = { low: .6, medium: .8, high: 1, ultra: 1 }[G.qName] * (IS_TOUCH ? .8 : 1);
  let pr = Math.min(dpr, G.qName === 'ultra' ? 3 : 2) * scale * G.dyn;
  pr = Math.min(pr, 3840 / Math.max(w, 1)); pr = Math.max(pr, .4);
  G.ren.setPixelRatio(pr); G.ren.setSize(w, h, false); G.cam.aspect = w / h; G.cam.updateProjectionMatrix(); G.W = w; G.H = h; G.pr = pr;
  if (G.parts) for (const p of G.parts) p.mat.uniforms.uScale.value = h * pr * .9;
}
function applyQuality() {
  resolveQuality(); if (!G.ren) return;
  G.ren.shadowMap.enabled = G.q.sh > 0; resize();
  if (G.world && G.world.sun) { const s = G.world.sun; s.castShadow = G.q.sh > 0; if (G.q.sh) { s.shadow.mapSize.set(G.q.sh, G.q.sh); if (s.shadow.map) { s.shadow.map.dispose(); s.shadow.map = null; } } }
  G.scene.traverse(o => { if (o.material && o.material.isMaterial) o.material.needsUpdate = true; });
}

/* ---------- procedural tiling detail textures: R=height G=albedo B=roughness ---------- */
const Tex = {
  cache: {},
  gen(type) {
    const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d'), im = cx.createImageData(N, N), d = im.data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N; let h = .5, a = .5, r = .5;
      switch (type) {
        case 'rock': h = ridge(u * 4, v * 4, 1.3, 5, 4); a = fbm(u * 8, v * 8, 7, 4, 8); r = .5 + .5 * h; break;
        case 'scale': { const w = worley(u * 9, v * 9, .5, 9); h = sat(1 - w[0] * 1.1) * sat(w[1] * 5); a = .45 + .55 * sat(w[1] * 3) * (0.7 + .3 * noise3(u * 32, v * 32, 2, 32)); r = 1 - h * .6; break; }
        case 'skin': h = ridge(u * 6, v * 14, 3.1, 4, 2) * .7 + fbm(u * 24, v * 24, 9, 2, 8) * .3; a = .55 + .45 * fbm(u * 5, v * 5, 4, 4, 5); r = .4 + .6 * h; break;
        case 'chitin': { const w = worley(u * 4, v * 4, 2.5, 4); h = sat(w[1] * 4) * (0.75 + .25 * fbm(u * 16, v * 16, 3, 3, 16)); a = .5 + .5 * sat(w[1] * 2.5); r = .25 + .5 * (1 - h) + .25 * noise3(u * 40, v * 40, 1, 40); break; }
        case 'crystal': { const w = worley(u * 5, v * 5, 1.5, 5); h = sat(w[1] * 2.2); a = .6 + .4 * hash3(Math.floor(w[0] * 7), 3, 1) * h; r = .15 + .3 * (1 - h); break; }
        case 'metal': { const p = worley(u * 3, v * 3, 4.5, 3); h = sat(p[1] * 9) * .7 + .3 * noise3(u * 3, v * 60, 5, 3); a = .45 + .55 * fbm(u * 6, v * 30, 2, 3, 6); r = .25 + .6 * fbm(u * 10, v * 10, 8, 3, 10); break; }
        case 'fur': h = ridge(u * 40, v * 3, 6.6, 3, 1) * .6 + noise3(u * 80, v * 5, 1, 5) * .4; a = .5 + .5 * noise3(u * 50, v * 4, 2, 2); r = .7 + .3 * h; break;
        case 'fungus': { const w = worley(u * 11, v * 11, 3.5, 11); h = sat(w[0] * 1.6); a = .5 + .5 * h * (0.6 + .4 * fbm(u * 6, v * 6, 2, 3, 6)); r = .5 + .4 * h; break; }
        case 'slime': h = fbm(u * 5, v * 5, 5.5, 4, 5); a = .6 + .4 * fbm(u * 9, v * 9, 1.5, 3, 9); r = .1 + .3 * h; break;
        case 'bark': h = ridge(u * 14, v * 3, 2.2, 4, 1); a = .5 + .5 * fbm(u * 20, v * 5, 4, 3, 5); r = .7 + .3 * h; break;
        case 'bone': h = fbm(u * 6, v * 22, 4.2, 4, 2) * .6 + sat(worley(u * 14, v * 14, 1, 14)[0] * 1.5) * .4; a = .65 + .35 * fbm(u * 4, v * 9, 8, 4, 1); r = .45 + .4 * h; break;
        case 'crack': { const w = worley(u * 5, v * 5, 7.5, 5), w2 = worley(u * 12, v * 12, 1.5, 12); h = sat(Math.min(w[1] * 2.2, w2[1] * 2.8 + .12)); a = fbm(u * 3, v * 3, 3, 3, 3); r = sat(w2[1] * 3); break; }
      }
      const i = (y * N + x) * 4; d[i] = sat(h) * 255; d[i + 1] = sat(a) * 255; d[i + 2] = sat(r) * 255; d[i + 3] = 255;
    }
    cx.putImageData(im, 0, 0);
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true; return t;
  },
  get(type) { return this.cache[type] || (this.cache[type] = this.gen(type)); }
};

/* ---------- layered monster material (triplanar detail + bump + damage cracks + glow + rim) ---------- */
function monUniforms(o = {}) {
  return { uDet: { value: Tex.get(o.tex || 'skin') }, uCrk: { value: Tex.get('crack') }, uTri: { value: o.tri || .06 }, uBump: { value: o.bump == null ? .8 : o.bump }, uDmg: { value: 0 }, uFlash: { value: 0 }, uGlow: { value: 1 }, uTime: { value: 0 }, uGlowCol: { value: col(o.glow || 0xffffff) }, uCrkCol: { value: col(o.crack || 0xff5a1a) }, uRim: { value: col(o.rim || 0x1a2230) } };
}
function monMat(U, o = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: o.rough == null ? .75 : o.rough, metalness: o.metal || 0, flatShading: !!o.flat, transparent: !!o.transparent, opacity: o.opacity == null ? 1 : o.opacity, side: o.side || T.FrontSide, envMapIntensity: o.env == null ? .6 : o.env, depthWrite: o.depthWrite !== false });
  const bump = G.q.bump && !o.noBump;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aFx; varying vec3 vBP; varying vec3 vBN; varying vec2 vFx;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBP = position; vBN = normal; vFx = aFx;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D uDet, uCrk; uniform float uTri, uBump, uDmg, uFlash, uGlow, uTime; uniform vec3 uGlowCol, uCrkCol, uRim;
varying vec3 vBP; varying vec3 vBN; varying vec2 vFx;
vec4 tdTri(sampler2D t, vec3 p, vec3 w){ return texture2D(t,p.zy)*w.x + texture2D(t,p.xz)*w.y + texture2D(t,p.xy)*w.z; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 tdW = pow(abs(normalize(vBN)), vec3(4.0)); tdW /= (tdW.x+tdW.y+tdW.z);
vec3 tdP = vBP * uTri; vec4 tdD = tdTri(uDet, tdP, tdW);
diffuseColor.rgb *= mix(0.55, 1.25, tdD.g);
vec4 tdC = tdTri(uCrk, vBP*uTri*0.42, tdW);
float tdPatch = smoothstep(uDmg*1.25, uDmg*1.25-0.25, tdC.g);
float tdCrk = (1.0 - smoothstep(uDmg*0.10, uDmg*0.22+0.01, tdC.r)) * tdPatch * step(0.02, uDmg);
float tdScorch = tdPatch * uDmg * 0.55;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03,0.025,0.02), max(tdCrk*0.92, tdScorch));`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor * mix(0.6,1.3,tdD.b) * (0.4 + vFx.y*1.2), 0.04, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
${bump ? `{ float h0 = tdD.r - tdCrk*1.5; float hx = tdTri(uDet, tdP + dFdx(tdP), tdW).r, hy = tdTri(uDet, tdP + dFdy(tdP), tdW).r;
  vec2 dH = vec2(hx - tdD.r, hy - tdD.r) * uBump + vec2(dFdx(tdCrk), dFdy(tdCrk)) * -0.6;
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 R1 = cross(sy, normal), R2 = cross(normal, sx);
  float fD = dot(sx, R1) * faceDirection; vec3 gr = sign(fD) * (dH.x*R1 + dH.y*R2);
  normal = normalize(abs(fD)*normal - gr * 9.0); }` : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float tdRim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
totalEmissiveRadiance += uGlowCol * vFx.x * uGlow + uCrkCol * tdCrk * (1.3 + 0.7*sin(uTime*4.0 + vBP.y*0.3)) + uRim * tdRim + vec3(1.0,0.93,0.8) * uFlash;`);
  };
  m.customProgramCacheKey = () => 'tdmon' + (bump ? 1 : 0);
  return m;
}

/* ---------- Sculpt: blended SDF primitives -> surface nets -> skinned mesh ---------- */
class Sculpt {
  constructor(cell) { this.cell = cell; this.bones = []; this.bi = {}; this.prims = []; this.grp = ''; this.grpBone = {}; this.disp = null; this.band = 0; this.paint = null; }
  bone(name, parent, p) { const b = { name, parent: parent == null ? -1 : this.bi[parent], p: p.slice() }; if (b.parent === undefined) throw new Error('no bone ' + parent); this.bi[name] = this.bones.length; this.bones.push(b); return name; }
  bp(name) { return this.bones[this.bi[name]].p; }
  group(name, bone) { this.grp = name || ''; if (name) this.grpBone[name] = bone; return this; }
  _add(o) { o.grp = this.grp; o.bi = this.bi[o.bone]; if (o.bi === undefined) throw new Error('no bone ' + o.bone); this.prims.push(o); return this; }
  // round cone / capsule a->b with radii ra, rb ; k = blend radius
  cap(bone, a, b, ra, rb = ra, k = 0, neg = false) { const R = Math.max(ra, rb); return this._add({ t: 0, bone, a, b, ra, rb, k, neg, mn: [Math.min(a[0], b[0]) - R, Math.min(a[1], b[1]) - R, Math.min(a[2], b[2]) - R], mx: [Math.max(a[0], b[0]) + R, Math.max(a[1], b[1]) + R, Math.max(a[2], b[2]) + R] }); }
  // ellipsoid centre c radii r, optional euler rotation
  ell(bone, c, r, k = 0, rot, neg = false) { const o = { t: 1, bone, c, r, k, neg }; this._rot(o, rot); const R = Math.max(r[0], r[1], r[2]); o.mn = [c[0] - R, c[1] - R, c[2] - R]; o.mx = [c[0] + R, c[1] + R, c[2] + R]; return this._add(o); }
  // rounded box
  box(bone, c, h, rd = 0, k = 0, rot, neg = false) { const o = { t: 2, bone, c, r: h, rd, k, neg }; this._rot(o, rot); const R = hyp(h[0], h[1], h[2]) + rd; o.mn = [c[0] - R, c[1] - R, c[2] - R]; o.mx = [c[0] + R, c[1] + R, c[2] + R]; return this._add(o); }
  _rot(o, rot) { if (rot) { const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rot[0], rot[1], rot[2])).elements; o.m = [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]; } }
  // chain of capsules through pts with radii, each segment bound to bones[i] (or one bone)
  chain(bones, pts, rad, k = 0) { for (let i = 0; i < pts.length - 1; i++) this.cap(Array.isArray(bones) ? bones[Math.min(i, bones.length - 1)] : bones, pts[i], pts[i + 1], rad[i], rad[i + 1], k); return this; }
  // limb: creates a bone at each point (except the tip) + capsules. returns bone names
  limb(prefix, parent, pts, rad, k = 0) { const names = []; for (let i = 0; i < pts.length - 1; i++) { names.push(this.bone(prefix + i, i ? prefix + (i - 1) : parent, pts[i])); this.cap(prefix + i, pts[i], pts[i + 1], rad[i], rad[i + 1], k); } return names; }
  sd(o, x, y, z) {
    if (o.t === 0) { const a = o.a, b = o.b, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]; const h = sat((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-9)); return hyp(px - bx * h, py - by * h, pz - bz * h) - (o.ra + (o.rb - o.ra) * h); }
    let px = x - o.c[0], py = y - o.c[1], pz = z - o.c[2];
    if (o.m) { const m = o.m, qx = m[0] * px + m[1] * py + m[2] * pz, qy = m[3] * px + m[4] * py + m[5] * pz, qz = m[6] * px + m[7] * py + m[8] * pz; px = qx; py = qy; pz = qz; }
    const r = o.r;
    if (o.t === 1) { const k0 = hyp(px / r[0], py / r[1], pz / r[2]), k1 = hyp(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2])); return k1 < 1e-9 ? -Math.min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1; }
    const qx = Math.abs(px) - r[0], qy = Math.abs(py) - r[1], qz = Math.abs(pz) - r[2];
    return hyp(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - o.rd;
  }
  // mesh one group of prims; returns geometry data
  _mesh(prims, cell) {
    const pos = prims.filter(p => !p.neg), neg = prims.filter(p => p.neg); if (!pos.length) return null;
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; let kmax = 0;
    for (const p of pos) { for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], p.mn[i]); mx[i] = Math.max(mx[i], p.mx[i]); } kmax = Math.max(kmax, p.k); }
    const pad = cell * 2.5 + this.band; for (let i = 0; i < 3; i++) { mn[i] -= pad; mx[i] += pad; }
    const nx = Math.ceil((mx[0] - mn[0]) / cell) + 1, ny = Math.ceil((mx[1] - mn[1]) / cell) + 1, nz = Math.ceil((mx[2] - mn[2]) / cell) + 1, sy = nx, sz = nx * ny;
    const F = new Float32Array(nx * ny * nz).fill(1e3);
    for (const p of pos.concat(neg)) {
      const e = p.k + cell * 1.5, k = p.k;
      const i0 = Math.max(0, Math.floor((p.mn[0] - e - mn[0]) / cell)), i1 = Math.min(nx - 1, Math.ceil((p.mx[0] + e - mn[0]) / cell));
      const j0 = Math.max(0, Math.floor((p.mn[1] - e - mn[1]) / cell)), j1 = Math.min(ny - 1, Math.ceil((p.mx[1] + e - mn[1]) / cell));
      const k0 = Math.max(0, Math.floor((p.mn[2] - e - mn[2]) / cell)), k1 = Math.min(nz - 1, Math.ceil((p.mx[2] + e - mn[2]) / cell));
      for (let kk = k0; kk <= k1; kk++) for (let j = j0; j <= j1; j++) {
        let idx = i0 + j * sy + kk * sz; const y = mn[1] + j * cell, z = mn[2] + kk * cell;
        for (let i = i0; i <= i1; i++, idx++) {
          const d = this.sd(p, mn[0] + i * cell, y, z), f = F[idx];
          if (p.neg) { if (k > 0) { const h = Math.max(k - Math.abs(f + d), 0) / k; F[idx] = Math.max(f, -d) + h * h * k * .25; } else F[idx] = Math.max(f, -d); }
          else if (k > 0) { const h = Math.max(k - Math.abs(f - d), 0) / k; F[idx] = Math.min(f, d) - h * h * k * .25; } else if (d < f) F[idx] = d;
        }
      }
    }
    if (this.disp) { const band = this.band + cell * 2; for (let kk = 0, idx = 0; kk < nz; kk++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, idx++) { const f = F[idx]; if (f < band && f > -band) F[idx] = f - this.disp(mn[0] + i * cell, mn[1] + j * cell, mn[2] + kk * cell, f); } }
    // surface nets
    const cidx = new Int32Array(nx * ny * nz).fill(-1), P = [], co = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1];
    const cx = [0, 1, 0, 1, 0, 1, 0, 1], cy = [0, 0, 1, 1, 0, 0, 1, 1], cz = [0, 0, 0, 0, 1, 1, 1, 1], E = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7], f8 = new Float32Array(8);
    for (let kk = 0; kk < nz - 1; kk++) for (let j = 0; j < ny - 1; j++) { let base = j * sy + kk * sz; for (let i = 0; i < nx - 1; i++, base++) {
      let neg = 0; for (let c = 0; c < 8; c++) { const f = F[base + co[c]]; f8[c] = f; if (f < 0) neg++; }
      if (neg === 0 || neg === 8) continue;
      let px = 0, py = 0, pz = 0, n = 0;
      for (let e = 0; e < 24; e += 2) { const a = E[e], b = E[e + 1], fa = f8[a], fb = f8[b]; if ((fa < 0) !== (fb < 0)) { const t = fa / (fa - fb); px += cx[a] + (cx[b] - cx[a]) * t; py += cy[a] + (cy[b] - cy[a]) * t; pz += cz[a] + (cz[b] - cz[a]) * t; n++; } }
      cidx[base] = P.length / 3; P.push(mn[0] + (i + px / n) * cell, mn[1] + (j + py / n) * cell, mn[2] + (kk + pz / n) * cell);
    } }
    const I = [];
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
    for (let kk = 1; kk < nz - 1; kk++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const idx = i + j * sy + kk * sz, f0 = F[idx] < 0;
      if (f0 !== (F[idx + 1] < 0)) quad(cidx[idx - sy - sz], cidx[idx - sz], cidx[idx], cidx[idx - sy], !f0);
      if (f0 !== (F[idx + sy] < 0)) quad(cidx[idx - sz - 1], cidx[idx - 1], cidx[idx], cidx[idx - sz], !f0);
      if (f0 !== (F[idx + sz] < 0)) quad(cidx[idx - 1 - sy], cidx[idx - sy], cidx[idx], cidx[idx - 1], !f0);
    }
    const field = (x, y, z) => { const gx = clamp((x - mn[0]) / cell, 0, nx - 1.001), gy = clamp((y - mn[1]) / cell, 0, ny - 1.001), gz = clamp((z - mn[2]) / cell, 0, nz - 1.001); const i = gx | 0, j = gy | 0, k = gz | 0, fx = gx - i, fy = gy - j, fz = gz - k, b = i + j * sy + k * sz; return lerp(lerp(lerp(F[b], F[b + 1], fx), lerp(F[b + sy], F[b + sy + 1], fx), fy), lerp(lerp(F[b + sz], F[b + sz + 1], fx), lerp(F[b + sz + sy], F[b + sz + sy + 1], fx), fy), fz); };
    return { P, I, field, pos };
  }
  // build -> { root, bones{}, skin, parts{} }
  build(matFor) {
    const cell = this.cell / G.q.sc, root = new T.Group(), bones = {}, blist = [];
    for (const b of this.bones) { const o = new T.Bone(); o.name = b.name; const pp = b.parent >= 0 ? this.bones[b.parent].p : [0, 0, 0]; o.position.set(b.p[0] - pp[0], b.p[1] - pp[1], b.p[2] - pp[2]); (b.parent >= 0 ? blist[b.parent] : root).add(o); blist.push(o); bones[b.name] = o; o.userData.bind = new V3(b.p[0], b.p[1], b.p[2]); }
    const out = { root, bones, parts: {}, skin: null }, groups = {};
    for (const p of this.prims) (groups[p.grp] = groups[p.grp] || []).push(p);
    const po = { r: 1, g: 1, b: 1, glow: 0, rough: .5 };
    for (const gname in groups) {
      const M = this._mesh(groups[gname], gname ? cell * .85 : cell); if (!M || !M.I.length) continue;
      const nv = M.P.length / 3, g = new T.BufferGeometry(), P = new Float32Array(M.P);
      g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(nv > 65535 ? new T.BufferAttribute(new Uint32Array(M.I), 1) : new T.BufferAttribute(new Uint16Array(M.I), 1)); g.computeVertexNormals();
      const Nn = g.attributes.normal.array, C = new Float32Array(nv * 3), Fx = new Float32Array(nv * 2), aoD = cell * 3.2;
      for (let v = 0; v < nv; v++) {
        const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], nx = Nn[v * 3], ny = Nn[v * 3 + 1], nz = Nn[v * 3 + 2];
        po.r = po.g = po.b = .6; po.glow = 0; po.rough = .5; if (this.paint) this.paint(x, y, z, nx, ny, nz, po, gname);
        const ao = .38 + .62 * sat(M.field(x + nx * aoD, y + ny * aoD, z + nz * aoD) / aoD);
        C[v * 3] = po.r * ao; C[v * 3 + 1] = po.g * ao; C[v * 3 + 2] = po.b * ao; Fx[v * 2] = po.glow; Fx[v * 2 + 1] = po.rough;
      }
      g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('aFx', new T.BufferAttribute(Fx, 2));
      const mat = matFor(gname);
      if (!gname) {
        const SI = new Uint16Array(nv * 4), SW = new Float32Array(nv * 4), acc = new Float32Array(this.bones.length);
        for (let v = 0; v < nv; v++) {
          const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; acc.fill(0);
          for (const p of M.pos) { const e = p.k * .9 + cell * 2; if (x < p.mn[0] - e || x > p.mx[0] + e || y < p.mn[1] - e || y > p.mx[1] + e || z < p.mn[2] - e || z > p.mx[2] + e) continue; const w = 1 - this.sd(p, x, y, z) / e; if (w > 0) acc[p.bi] += w * w * w; }
          let tot = 0; for (let s = 0; s < 4; s++) { let bi = 0, bw = 0; for (let b = 0; b < acc.length; b++) if (acc[b] > bw) { bw = acc[b]; bi = b; } SI[v * 4 + s] = bi; SW[v * 4 + s] = bw; tot += bw; acc[bi] = 0; }
          if (tot <= 0) { SW[v * 4] = 1; tot = 1; SI[v * 4] = M.pos[0].bi; } for (let s = 0; s < 4; s++) SW[v * 4 + s] /= tot;
        }
        g.setAttribute('skinIndex', new T.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(SW, 4));
        const sm = new T.SkinnedMesh(g, mat); sm.frustumCulled = false; sm.castShadow = true; sm.receiveShadow = true; root.add(sm);
        root.updateMatrixWorld(true); sm.bind(new T.Skeleton(blist)); out.skin = sm;
      } else {
        const bn = this.grpBone[gname], bp = this.bp(bn); for (let v = 0; v < nv; v++) { P[v * 3] -= bp[0]; P[v * 3 + 1] -= bp[1]; P[v * 3 + 2] -= bp[2]; }
        g.computeBoundingSphere(); const me = new T.Mesh(g, mat); me.castShadow = true; me.frustumCulled = false; bones[bn].add(me); out.parts[gname] = me; me.userData.bone = bn;
      }
    }
    return out;
  }
}
// rigid one-off sculpt (returns geometry centred as authored). used for instanced pieces
function sculptGeo(cell, fn, paint, disp, band) { const S = new Sculpt(cell); S.bone('r', null, [0, 0, 0]); S.paint = paint; S.disp = disp; S.band = band || 0; fn(S); const M = S._mesh(S.prims, cell / G.q.sc); const g = new T.BufferGeometry(), P = new Float32Array(M.P), nv = P.length / 3; g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(M.I); g.computeVertexNormals(); const N = g.attributes.normal.array, C = new Float32Array(nv * 3), Fx = new Float32Array(nv * 2), po = { r: .6, g: .6, b: .6, glow: 0, rough: .5 }, aoD = cell * 3; for (let v = 0; v < nv; v++) { po.r = po.g = po.b = .6; po.glow = 0; po.rough = .5; if (paint) paint(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], N[v * 3], N[v * 3 + 1], N[v * 3 + 2], po, ''); const ao = .4 + .6 * sat(M.field(P[v * 3] + N[v * 3] * aoD, P[v * 3 + 1] + N[v * 3 + 1] * aoD, P[v * 3 + 2] + N[v * 3 + 2] * aoD) / aoD); C[v * 3] = po.r * ao; C[v * 3 + 1] = po.g * ao; C[v * 3 + 2] = po.b * ao; Fx[v * 2] = po.glow; Fx[v * 2 + 1] = po.rough; } g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('aFx', new T.BufferAttribute(Fx, 2)); g.computeBoundingSphere(); return g; }
// two-bone IK on bind-identity bones: hip -> knee -> tip(bind position tipBind)
const _ik = { h: new V3(), u: new V3(), p: new V3(), k: new V3(), d1: new V3(), d2: new V3(), q: new T.Quaternion(), pq: new T.Quaternion(), t: new V3() };
function ik2(hip, knee, tipBind, target, pole) {
  const hb = hip.userData.bind, kb = knee.userData.bind, I = _ik;
  I.d1.subVectors(kb, hb); const l1 = I.d1.length(); I.d1.divideScalar(l1); I.d2.subVectors(tipBind, kb); const l2 = I.d2.length(); I.d2.divideScalar(l2);
  hip.parent.updateWorldMatrix(true, false); hip.parent.getWorldQuaternion(I.pq); I.h.copy(hip.position).applyMatrix4(hip.parent.matrixWorld);
  I.u.subVectors(target, I.h); let dist = I.u.length(); I.u.divideScalar(dist || 1); dist = clamp(dist, Math.abs(l1 - l2) + .01, l1 + l2 - .01);
  const ca = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1), sa = Math.sqrt(1 - ca * ca);
  I.p.copy(pole).addScaledVector(I.u, -pole.dot(I.u)); if (I.p.lengthSq() < 1e-6) I.p.set(0, 1, 0); I.p.normalize();
  I.k.copy(I.u).multiplyScalar(ca).addScaledVector(I.p, sa); // knee direction (world)
  I.q.copy(I.pq).invert(); I.t.copy(I.k).applyQuaternion(I.q); hip.quaternion.setFromUnitVectors(I.d1, I.t);
  // knee: direction from knee to clamped target
  I.t.copy(I.u).multiplyScalar(dist).addScaledVector(I.k, -l1).normalize();
  I.pq.multiply(hip.quaternion).invert(); I.t.applyQuaternion(I.pq); knee.quaternion.setFromUnitVectors(I.d2, I.t);
}

/* ---------- pooled particles (two buffers: alpha-blended + additive) ---------- */
class Particles {
  constructor(max, additive) {
    this.max = max; this.n = 0; this.cur = 0; this.add = additive;
    this.p = new Float32Array(max * 3); this.v = new Float32Array(max * 3); this.c = new Float32Array(max * 4); this.s = new Float32Array(max);
    this.life = new Float32Array(max); this.ml = new Float32Array(max); this.gr = new Float32Array(max); this.gv = new Float32Array(max); this.dr = new Float32Array(max); this.a0 = new Float32Array(max);
    const g = this.geo = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('aCol', new T.BufferAttribute(this.c, 4).setUsage(T.DynamicDrawUsage)); g.setAttribute('aSize', new T.BufferAttribute(this.s, 1).setUsage(T.DynamicDrawUsage));
    this.mat = new T.ShaderMaterial({
      uniforms: { uScale: { value: 600 }, uTint: { value: col(0xffffff) } }, transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending,
      vertexShader: 'attribute vec4 aCol; attribute float aSize; varying vec4 vC; uniform float uScale; void main(){ vC=aCol; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=min(aSize*uScale/max(-mv.z,1.0), 700.0); }',
      fragmentShader: `varying vec4 vC; uniform vec3 uTint; void main(){ vec2 d=gl_PointCoord-0.5; float r=length(d)*2.0; float a=${additive ? 'pow(max(1.0-r,0.0),1.6)' : 'smoothstep(1.0,0.25,r)'}; if(a<0.01) discard; gl_FragColor=vec4(vC.rgb${additive ? '' : '*uTint'}, vC.a*a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`
    });
    this.mesh = new T.Points(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 11 : 10;
  }
  spawn(x, y, z, vx, vy, vz, size, life, r, g, b, a = 1, grow = 0, grav = 0, drag = 0) {
    const i = this.cur; this.cur = (this.cur + 1) % this.max; const i3 = i * 3, i4 = i * 4;
    this.p[i3] = x; this.p[i3 + 1] = y; this.p[i3 + 2] = z; this.v[i3] = vx; this.v[i3 + 1] = vy; this.v[i3 + 2] = vz;
    this.c[i4] = r; this.c[i4 + 1] = g; this.c[i4 + 2] = b; this.c[i4 + 3] = a; this.a0[i] = a; this.s[i] = size; this.life[i] = this.ml[i] = life; this.gr[i] = grow; this.gv[i] = grav; this.dr[i] = drag;
  }
  update(dt) {
    const { p, v, c, s, life, ml, gr, gv, dr, a0, max } = this;
    for (let i = 0; i < max; i++) {
      if (life[i] <= 0) continue; const l = life[i] -= dt, i3 = i * 3;
      if (l <= 0) { s[i] = 0; c[i * 4 + 3] = 0; continue; }
      const k = 1 - dr[i] * dt; v[i3] *= k; v[i3 + 1] = v[i3 + 1] * k - gv[i] * dt; v[i3 + 2] *= k;
      p[i3] += v[i3] * dt; p[i3 + 1] += v[i3 + 1] * dt; p[i3 + 2] += v[i3 + 2] * dt; s[i] += gr[i] * dt;
      const f = l / ml[i]; c[i * 4 + 3] = a0[i] * (f < .7 ? f / .7 : Math.min(1, (1 - f) / .12 + .2));
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.aCol.needsUpdate = this.geo.attributes.aSize.needsUpdate = true;
  }
  clear() { this.life.fill(0); this.s.fill(0); this.c.fill(0); }
}

/* ---------- FX: pooled effects shared by every monster and the world ---------- */
const FX = {
  init() {
    const sc = G.scene; this.smoke = new Particles(G.q.pt, false); this.glow = new Particles(G.q.pt, true); G.parts = [this.smoke, this.glow]; sc.add(this.smoke.mesh, this.glow.mesh);
    // decals: rings / cracks / telegraphs
    this.dec = []; const ringTex = this.mkRingTex(), crackTex = this.mkCrackTex(), teleTex = this.mkTeleTex(), pg = new T.PlaneGeometry(2, 2); pg.rotateX(-PI / 2);
    this.texs = { ring: ringTex, crack: crackTex, tele: teleTex };
    for (let i = 0; i < 40; i++) { const m = new T.Mesh(pg, new T.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, blending: T.AdditiveBlending, fog: false })); m.visible = false; m.renderOrder = 5; sc.add(m); this.dec.push({ m, t: 0, d: 0 }); }
    // ribbons (bolts and beams)
    this.rib = []; for (let i = 0; i < 26; i++) { const g = new T.BufferGeometry(), N = 40; g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 4 * 3), 3).setUsage(T.DynamicDrawUsage)); const ix = []; for (let s = 0; s < N; s++) { const b = s * 4; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } g.setIndex(ix); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); m.frustumCulled = false; m.visible = false; m.renderOrder = 12; sc.add(m); this.rib.push({ m, t: 0, d: 0, N }); }
    // lights
    this.lights = []; for (let i = 0; i < (G.qName === 'low' ? 1 : 3); i++) { const l = new T.PointLight(0xffffff, 0, 900, 1.6); sc.add(l); this.lights.push({ l, t: 0, d: 1, i0: 0 }); }
    // debris
    const n = this.dbN = G.q.db; this.dbm = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: .9 }), n); this.dbm.instanceMatrix.setUsage(T.DynamicDrawUsage); this.dbm.frustumCulled = false; this.dbm.castShadow = G.qName !== 'low';
    this.db = []; for (let i = 0; i < n; i++) { this.db.push({ on: 0, p: new V3(), v: new V3(), r: new T.Euler(), w: new V3(), s: new V3(), life: 0 }); this.dbm.setMatrixAt(i, _m1.makeScale(0, 0, 0)); this.dbm.setColorAt(i, _c1.set(0x888888)); } this.dbc = 0; sc.add(this.dbm);
  },
  mkRingTex() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 60, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.72, 'rgba(255,255,255,.18)'); g.addColorStop(.9, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new T.CanvasTexture(c); },
  mkTeleTex() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.arc(128, 128, 124, 0, TAU); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 7; x.beginPath(); x.arc(128, 128, 122, 0, TAU); x.stroke(); x.lineWidth = 3; x.setLineDash([14, 12]); x.beginPath(); x.arc(128, 128, 96, 0, TAU); x.stroke(); for (let i = 0; i < 8; i++) { x.save(); x.translate(128, 128); x.rotate(i * PI / 4); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -122); x.lineTo(7, -104); x.lineTo(-7, -104); x.fill(); x.restore(); } return new T.CanvasTexture(c); },
  mkCrackTex() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineCap = 'round'; const br = (px, py, a, len, w, dep) => { let cx = px, cy = py; x.lineWidth = w; x.beginPath(); x.moveTo(cx, cy); const n = 5; for (let i = 0; i < n; i++) { a += rnd(-.5, .5); cx += Math.cos(a) * len / n; cy += Math.sin(a) * len / n; x.lineTo(cx, cy); if (dep > 0 && Math.random() < .5) { x.stroke(); br(cx, cy, a + rnd(.4, 1.1) * rsign(), len * .55, w * .6, dep - 1); x.lineWidth = w; x.beginPath(); x.moveTo(cx, cy); } } x.stroke(); }; for (let i = 0; i < 9; i++) br(128, 128, i / 9 * TAU + rnd(.3), rnd(70, 118), 4.5, 2); const g = x.createRadialGradient(128, 128, 0, 128, 128, 50); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new T.CanvasTexture(c); },
  // decal: kind ring|crack|tele ; grows r0->r1 over dur
  decal(kind, x, z, r0, r1, dur, color, opacity = 1, y) {
    let best = this.dec[0]; for (const d of this.dec) { if (d.t >= d.d) { best = d; break; } if (d.d - d.t < best.d - best.t) best = d; }
    const m = best.m; m.material.map = this.texs[kind]; m.material.color.set(color); m.material.blending = kind === 'crack' ? T.NormalBlending : T.AdditiveBlending; if (kind === 'crack') m.material.color.set(0x050505);
    m.position.set(x, (y == null ? groundH(x, z) : y) + .6 + Math.random() * .3, z); m.rotation.y = Math.random() * TAU; m.visible = true; best.t = 0; best.d = dur; best.r0 = r0; best.r1 = r1; best.op = opacity; best.kind = kind; m.scale.setScalar(r0); return best;
  },
  ring(p, r0, r1, dur = .6, color = 0xffffff, op = 1) { return this.decal('ring', p.x, p.z, r0, r1, dur, color, op, p.y > groundH(p.x, p.z) + 6 ? p.y : undefined); },
  crack(p, r) { return this.decal('crack', p.x, p.z, r, r, 26, 0, .85); },
  tele(p, r, dur, color = 0xff3b2e) { Aud.play('warn', .5, p); return this.decal('tele', p.x, p.z, r, r, dur, color, .9); },
  ribbon(pts, width, color, dur) {
    let best = this.rib[0]; for (const r of this.rib) { if (r.t >= r.d) { best = r; break; } if (r.d - r.t < best.d - best.t) best = r; }
    const a = best.m.geometry.attributes.position.array, cam = G.cam.position, n = Math.min(pts.length - 1, best.N); let o = 0;
    for (let i = 0; i < n; i++) { const p = pts[i], q = pts[i + 1]; _v1.subVectors(q, p); _v2.subVectors(cam, p); _v3.crossVectors(_v1, _v2).normalize().multiplyScalar(width * .5); a[o++] = p.x - _v3.x; a[o++] = p.y - _v3.y; a[o++] = p.z - _v3.z; a[o++] = p.x + _v3.x; a[o++] = p.y + _v3.y; a[o++] = p.z + _v3.z; a[o++] = q.x - _v3.x; a[o++] = q.y - _v3.y; a[o++] = q.z - _v3.z; a[o++] = q.x + _v3.x; a[o++] = q.y + _v3.y; a[o++] = q.z + _v3.z; }
    best.m.geometry.setDrawRange(0, n * 6); best.m.geometry.attributes.position.needsUpdate = true; best.m.material.color.set(color); best.m.material.opacity = 1; best.m.visible = true; best.t = 0; best.d = dur; return best;
  },
  // jagged lightning bolt a->b with branches
  bolt(a, b, color = 0xbfe2ff, width = 5, dur = .22, branches = 3) {
    const mk = (p0, p1, segs, jit) => { const pts = [p0.clone()]; for (let i = 1; i < segs; i++) { const t = i / segs; pts.push(new V3(lerp(p0.x, p1.x, t) + rnd(-jit, jit), lerp(p0.y, p1.y, t) + rnd(-jit, jit) * .5, lerp(p0.z, p1.z, t) + rnd(-jit, jit))); } pts.push(p1.clone()); return pts; };
    const len = a.distanceTo(b), main = mk(a, b, clamp((len / 22) | 0, 5, 18), len * .05); this.ribbon(main, width, color, dur); this.ribbon(main, width * .3, 0xffffff, dur);
    for (let i = 0; i < branches; i++) { const s = main[1 + ((Math.random() * (main.length - 2)) | 0)], e = s.clone().add(new V3(rnd(-1, 1), rnd(-.9, .1), rnd(-1, 1)).multiplyScalar(len * rnd(.12, .3))); this.ribbon(mk(s, e, 5, len * .03), width * .45, color, dur * .8); }
    this.light(b, color, 5, .3);
  },
  beam(a, b, color, width, dur = .12) { this.ribbon([a, b], width, color, dur); this.ribbon([a, b], width * .35, 0xffffff, dur); },
  light(p, color, inten, dur) { let best = this.lights[0]; for (const l of this.lights) if (l.t >= l.d) { best = l; break; } best.l.position.copy(p); best.l.position.y += 12; best.l.color.set(color); best.i0 = inten * 7000; best.l.intensity = best.i0; best.t = 0; best.d = dur; },
  shake(a, p) { if (p && G.cam) a *= 1 / (1 + G.cam.position.distanceTo(p) / 380); G.shake = Math.min(1.6, G.shake + a); },
  debris(p, size, n, color, speed = 40, up = 1) {
    n = Math.min(n, this.dbN >> 2);
    for (let i = 0; i < n; i++) { const d = this.db[this.dbc], idx = this.dbc; this.dbc = (this.dbc + 1) % this.dbN; d.on = 1; d.life = rnd(4, 8); d.p.set(p.x + rnd(-size, size), p.y + rnd(-size, size) * .6, p.z + rnd(-size, size)); const a = rnd(TAU), s = rnd(.3, 1) * speed; d.v.set(Math.cos(a) * s, rnd(.2, 1) * speed * up, Math.sin(a) * s); d.r.set(rnd(TAU), rnd(TAU), rnd(TAU)); d.w.set(rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)); const k = size * rnd(.25, .8); d.s.set(k * rnd(.5, 1.6), k * rnd(.4, 1), k * rnd(.5, 1.6)); _c1.set(color).multiplyScalar(rnd(.6, 1.1)); this.dbm.setColorAt(idx, _c1); }
    if (this.dbm.instanceColor) this.dbm.instanceColor.needsUpdate = true;
  },
  dust(p, r, n = 10, c = .62) { n = Math.ceil(n * (G.q.pt / 3600)); for (let i = 0; i < n; i++) { const a = rnd(TAU), s = rnd(.3, 1) * r; this.smoke.spawn(p.x + Math.cos(a) * s * .4, p.y + rnd(r * .25), p.z + Math.sin(a) * s * .4, Math.cos(a) * s * .9, rnd(2, r * .35), Math.sin(a) * s * .9, rnd(.5, 1.1) * r * .7, rnd(1.6, 3.4), c, c * .95, c * .88, rnd(.3, .55), r * .35, -1, 1.2); } },
  smokeAt(p, r, n = 4, dark = .12) { n = Math.max(1, Math.round(n * (G.q.pt / 3600))); for (let i = 0; i < n; i++) this.smoke.spawn(p.x + rnd(-r, r) * .5, p.y + rnd(r * .5), p.z + rnd(-r, r) * .5, rnd(-3, 3) + (G.world ? G.world.wind.x : 0), rnd(8, 18), rnd(-3, 3) + (G.world ? G.world.wind.z : 0), rnd(.6, 1.2) * r, rnd(2.5, 5), dark, dark, dark, rnd(.35, .6), r * .4, 0, .2); },
  fire(p, r, n = 6, c = 0xff7a1a) { n = Math.max(1, Math.round(n * (G.q.pt / 3600))); _c1.set(c); for (let i = 0; i < n; i++) this.glow.spawn(p.x + rnd(-r, r) * .5, p.y + rnd(r * .4), p.z + rnd(-r, r) * .5, rnd(-4, 4), rnd(10, 26), rnd(-4, 4), rnd(.5, 1.1) * r, rnd(.4, 1), _c1.r, _c1.g, _c1.b, .8, -r * .5, 0, .5); },
  sparks(p, c, n = 12, speed = 60, size = 2.2, grav = 60) { n = Math.max(2, Math.round(n * (G.q.pt / 3600))); _c1.set(c); for (let i = 0; i < n; i++) { const a = rnd(TAU), e = rnd(-.3, 1.2), s = rnd(.3, 1) * speed; this.glow.spawn(p.x, p.y, p.z, Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s, Math.sin(a) * Math.cos(e) * s, size * rnd(.5, 1.3), rnd(.3, .9), _c1.r, _c1.g, _c1.b, 1, 0, grav, 1); } },
  puff(p, c, n, r, speed = 10, life = 1.2, add = true) { n = Math.max(1, Math.round(n * (G.q.pt / 3600))); _c1.set(c); const P = add ? this.glow : this.smoke; for (let i = 0; i < n; i++) P.spawn(p.x + rnd(-r, r), p.y + rnd(-r, r), p.z + rnd(-r, r), rnd(-1, 1) * speed, rnd(-1, 1) * speed, rnd(-1, 1) * speed, r * rnd(.5, 1.2), life * rnd(.6, 1.2), _c1.r, _c1.g, _c1.b, add ? .7 : .45, r * .3, 0, 1); },
  // composite explosion
  blast(p, r, c = 0xff8a2a, quiet) { this.fire(p, r * .6, 10, c); this.sparks(p, c, 14, r * 2.2); this.smokeAt(p, r * .7, 5); this.dust(p, r * .8, 6); this.ring(p, r * .2, r * 1.5, .5, c, .9); this.light(p, c, r * .1, .4); this.shake(r * .012, p); if (p.y < groundH(p.x, p.z) + r * .6) this.crack(p, r * .8); if (!quiet) Aud.play('explode', clamp(r / 50, .3, 1), p); },
  impact(p, power, c = 0xffd9a0) { this.sparks(p, c, 8 + power * 10, 40 + power * 50, 2 + power * 2); this.dust(p, 8 + power * 14, 4 + power * 5); this.light(p, c, 1 + power * 2, .18); },
  update(dt) {
    this.smoke.update(dt); this.glow.update(dt);
    for (const d of this.dec) { if (d.t >= d.d) continue; d.t += dt; const f = sat(d.t / d.d), m = d.m; if (d.t >= d.d) { m.visible = false; continue; } m.scale.setScalar(lerp(d.r0, d.r1, d.kind === 'ring' ? easeOut(f) : 1)); m.material.opacity = d.op * (d.kind === 'ring' ? 1 - f : d.kind === 'tele' ? (.55 + .45 * Math.sin(d.t * 22)) * Math.min(1, (1 - f) * 8) : Math.min(1, (1 - f) * 5)); }
    for (const r of this.rib) { if (r.t >= r.d) continue; r.t += dt; if (r.t >= r.d) { r.m.visible = false; continue; } r.m.material.opacity = 1 - r.t / r.d; }
    for (const l of this.lights) { if (l.t >= l.d) continue; l.t += dt; l.l.intensity = l.t >= l.d ? 0 : l.i0 * (1 - l.t / l.d); }
    let any = false;
    for (let i = 0; i < this.dbN; i++) {
      const d = this.db[i]; if (!d.on) continue; any = true; d.life -= dt;
      if (d.on === 1) { d.v.y -= 90 * dt; d.p.addScaledVector(d.v, dt); d.r.x += d.w.x * dt; d.r.y += d.w.y * dt; d.r.z += d.w.z * dt; const gh = groundH(d.p.x, d.p.z) + d.s.y * .4; if (d.p.y < gh) { d.p.y = gh; if (Math.abs(d.v.y) < 14) { d.on = 2; } else { d.v.y *= -.32; d.v.x *= .6; d.v.z *= .6; d.w.multiplyScalar(.5); } } }
      const k = d.life < .6 ? Math.max(d.life / .6, 0) : 1; if (d.life <= 0) d.on = 0;
      _q1.setFromEuler(d.r); _v1.copy(d.s).multiplyScalar(k); this.dbm.setMatrixAt(i, _m1.compose(d.p, _q1, _v1));
    }
    if (any) this.dbm.instanceMatrix.needsUpdate = true;
  },
  clear() { this.smoke.clear(); this.glow.clear(); for (const d of this.dec) { d.t = d.d = 0; d.m.visible = false; } for (const r of this.rib) { r.t = r.d = 0; r.m.visible = false; } for (const l of this.lights) { l.t = l.d = 1; l.l.intensity = 0; } for (let i = 0; i < this.dbN; i++) { this.db[i].on = 0; this.dbm.setMatrixAt(i, _m1.makeScale(0, 0, 0)); } this.dbm.instanceMatrix.needsUpdate = true; }
};
function disposeTree(o) { o.traverse(c => { if (c.geometry) c.geometry.dispose(); if (c.material) { (Array.isArray(c.material) ? c.material : [c.material]).forEach(m => { for (const k in m) { const v = m[k]; if (v && v.isTexture && !v.userData.keep) v.dispose(); } m.dispose(); }); } if (c.skeleton) c.skeleton.dispose(); }); if (o.parent) o.parent.remove(o); }

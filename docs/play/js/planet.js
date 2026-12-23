// Planets: height field, colours, quadtree terrain, plants, sea, clouds and sky.
import * as THREE from 'three';
import { V3, v3, TAU, clamp, lerp, smooth, RNG, Noise, hashStr, frame } from './util.js';
import { FLORA, glow, shade, solidMat, wind, detailT, leafShadow, LEAFY } from './models.js';
import { planetName, floraName, faunaName, note, TYPE_INFO, cityName } from './lore.js';
import { Cave } from './cave.js';

const pick = (r, ...sets) => r.pick(sets);
// Each world type: terrain recipe, colours, air, plants, animals and landmarks.
export const TYPES = {
  barren: { R: [4300, 5000], cont: [1.2, 60], mtn: [3, 270], hill: [14, 24], craters: 230, airD: .07, day: .95, caves: 6, poi: ['arch','wreck','bones'], fauna: [], relic: 'blink', at: 'cave',
    pals: r => pick(r, { low: 0x6b5f58, mid: 0x9a8a7c, high: 0xc9bbaa, rock: 0x574b46, sky: 0xb7a08c }, { low: 0x56606b, mid: 0x7f8b95, high: 0xb9c2c6, rock: 0x434c56, sky: 0x9fb0bd }, { low: 0x7a4a38, mid: 0xb06f4e, high: 0xd9a67e, rock: 0x57352b, sky: 0xd99a74 }), flora: ['rock','spire'] },
  eden: { R: [5000, 5600], cont: [1.3, 170, 25], mtn: [4, 430], hill: [12, 30], sea: 1, clouds: .42, airD: 1, caves: 2, poi: ['elder','arch','falls','arch','falls','bones'], fauna: ['grazer','grazer','strider','bird','ray','fish'], relic: 'bloom', at: 'elder',
    pals: r => pick(r, { low: 0x4f8f3e, mid: 0x6ea84a, high: 0xf3f6f7, rock: 0x7b7468, beach: 0xe6d3a3, sky: 0x5aa6e8, sea: 0x12688a, leaf: 0x4b9a3f, grass: 0x6bb548, petal: 0xff8fb5 }, { low: 0xb5563f, mid: 0xd08244, high: 0xfff2e0, rock: 0x6e5a5e, beach: 0xf0d9b8, sky: 0xe8a07a, sea: 0x2d7f86, leaf: 0xd2503c, grass: 0xd98a4a, petal: 0xfff0a0 }, { low: 0x2f8f86, mid: 0x4fb39a, high: 0xf6f0ff, rock: 0x6b6d86, beach: 0xf2e2d2, sky: 0x8f9cf2, sea: 0x5a3f9c, leaf: 0x7a56c4, grass: 0x4fb8a0, petal: 0xffd05e }), flora: ['broadleaf','conifer','palm','fern','flower','mushroom','bulb','rock'] },
  terran: { R: [5200, 5600], cont: [1.2, 150, 45], mtn: [3.5, 390], hill: [10, 18], sea: 1, clouds: .44, airD: 1, caves: 1, cities: 7, poi: ['airbase','falls','arch'], fauna: ['grazer','bird','bird','fish','whale'], relic: 'mimic', at: 'airbase',
    pals: () => ({ low: 0x5b8a3c, mid: 0x7d9a4c, high: 0xf4f6f8, rock: 0x7a736a, beach: 0xdccb9a, sky: 0x4f9be8, sea: 0x0f5578, leaf: 0x3f7a35, grass: 0x74a848, petal: 0xffe27a }), flora: ['broadleaf','conifer','fern','flower','rock'] },
  ocean: { R: [5000, 5500], cont: [1.6, 330, -470], mtn: [4, 330], hill: [12, 30], sea: 1, drown: 1, clouds: .48, airD: 1.05, poi: ['temple','smoker','bones','smoker','wreck','temple'], fauna: ['fish','fish','ray','jelly','whale','serpent'], relic: 'abyss', at: 'temple',
    pals: r => pick(r, { low: 0x2a4a58, mid: 0x5f8a80, high: 0xcdbf96, rock: 0x3d4c55, beach: 0xd6c89c, sky: 0x6fb6e6, sea: 0x0a5f86, leaf: 0xd8574f, grass: 0x3c8f6a }, { low: 0x3a3358, mid: 0x6d6a98, high: 0xd9b8b8, rock: 0x413c5a, beach: 0xe0c0b0, sky: 0xf2b38c, sea: 0x176a72, leaf: 0xe08a3e, grass: 0x4c9f90 }), flora: ['kelp','coral','fan','tube','tentacle','bulb','rock'] },
  draconic: { R: [5000, 5600], cont: [1.5, 130, 60], mtn: [5, 900], hill: [14, 32], spires: 1, sea: 1, clouds: .48, airD: 1, caves: 2, glowV: 0xff6a2a, poi: ['nest','skyisle','keep','skyisle','nest','skyisle','keep','arch'], fauna: ['strider','grazer','bird','dragon'], relic: 'ember', at: 'skyisle',
    pals: r => pick(r, { low: 0x5b7a3a, mid: 0x8a7f52, high: 0xe9dfd2, rock: 0x5c4a48, beach: 0xb39a78, sky: 0xe59a62, sea: 0x3a5f6b, leaf: 0xa8452f, grass: 0x8f9a45, petal: 0xffc05a }, { low: 0x3f6a5a, mid: 0x6b8a7a, high: 0xf0eee6, rock: 0x4c4a5a, beach: 0xa8a090, sky: 0xc98ac0, sea: 0x3f3f72, leaf: 0x2f6f5c, grass: 0x5a9a78, petal: 0xff9ad0 }), flora: ['conifer','broadleaf','dead','fern','spire','flower','rock'] },
  corrosive: { R: [4700, 5200], cont: [1.4, 130, 18], mtn: [4, 280], hill: [11, 26], terrace: 26, sea: 1, acid: 1, clouds: .75, airD: 1.7, caves: 4, ruins: 1, glowV: 0xc6ff3a, poi: ['vents','wreck','vents','monolith','vents'], fauna: ['crab','jelly','ray'], relic: 'glass', at: 'cave',
    pals: r => pick(r, { low: 0x6b6a2a, mid: 0x98883a, high: 0xd8c46a, rock: 0x57461f, beach: 0xd6e05a, sky: 0xb9b23e, sea: 0x86c41e, leaf: 0x7d3f7a, grass: 0x9a9a3a }, { low: 0x6a3a4a, mid: 0x9a5a4a, high: 0xe0a070, rock: 0x4a2a3a, beach: 0xf0b050, sky: 0xd8824a, sea: 0xd66a1a, leaf: 0x3f7a6a, grass: 0xa06a4a }), flora: ['tentacle','tube','bulb','spire','crystal','rock'] },
  war: { R: [4600, 5200], cont: [1.2, 60, 20], mtn: [3, 190], hill: [12, 20], craters: 260, small: 1, clouds: .45, airD: 1.25, caves: 1, ruins: 2, glowV: 0xff5a2a, poi: ['fortress','wreck','fortress','wreck','fortress','wreck'], fauna: ['crab'], relic: 'shock', at: 'fortress',
    pals: () => ({ low: 0x4f443a, mid: 0x6a5c4c, high: 0x8f8372, rock: 0x3b332d, sky: 0xb0805c, leaf: 0x4a4436, grass: 0x6a6040 }), flora: ['dead','dead','rock','spire'] },
  hive: { R: [4700, 5300], cont: [1.4, 90, 20], mtn: [4, 330], hill: [13, 20], terrace: 60, clouds: .3, airD: 1.1, caves: 2, glowV: 0xc77bff, poi: ['mothership','hivespire','hivespire','monolith','hivespire'], fauna: ['jelly','crab','ray'], relic: 'veil', at: 'mothership',
    pals: () => ({ low: 0x3a2f52, mid: 0x5a4a78, high: 0x9a88c0, rock: 0x2c2440, sky: 0x9a5cc8, leaf: 0x2f8f8a, grass: 0x6a4f9c }), flora: ['tentacle','bulb','crystal','tube','mushroom','spire'] },
  frozen: { R: [4800, 5400], cont: [1.3, 130, 12], mtn: [5, 560], hill: [9, 24], ice: 1, clouds: .35, airD: .8, caves: 4, poi: ['henge','bones','wreck','henge'], fauna: ['grazer','strider','bird'], relic: 'stasis', at: 'cave', aurora: 1,
    pals: () => ({ low: 0xc9dbe8, mid: 0xe6eff5, high: 0xffffff, rock: 0x5d6f84, beach: 0xd8e8f0, sky: 0x8fbfe6, leaf: 0x5f8f9a, grass: 0xb8d0dc }), flora: ['conifer','crystal','spire','dead','rock'] },
};
// Time Shift: what each world used to be, and what it becomes.
export const ERAS = { barren: ['eden','corrosive'], eden: ['ocean','terran'], terran: ['draconic','war'], ocean: ['frozen','barren'], draconic: ['corrosive','terran'], corrosive: ['terran','barren'], war: ['terran','barren'], hive: ['eden','frozen'], frozen: ['ocean','hive'] };
const FL = { conifer: [2, 520, 700, .02], broadleaf: [2, 620, 700, .012], palm: [2, 700, 700, .02], mushroom: [2, 900, 700, .006], dead: [2, 900, 700, .01], spire: [2, 5200, 900, 0], kelp: [2, 260, 420, .05], crystal: [1, 1300, 480, 0], tentacle: [1, 760, 420, .03], coral: [1, 170, 330, .008], fan: [1, 200, 330, .03], tube: [1, 560, 380, 0], cactus: [1, 500, 380, 0], bulb: [0, 240, 240, .03], fern: [0, 110, 220, .04], flower: [0, 120, 200, .05], rock: [0, 560, 300, 0], grass: [0, 6.2, 130, .12] };

/* ---------- terrain material ---------- */
const detail = (() => { // seamless value noise
  const S = 256, d = new Uint8Array(S*S*4), r = new RNG(77), sum = new Float32Array(S*S); let tot = 0;
  for (const [c, A] of [[6,.3],[13,.3],[27,.24],[58,.2],[128,.14]]) { const g = Float32Array.from({ length: c*c }, () => r.n()); tot += A; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x/S*c, v = y/S*c, i = Math.floor(u), j = Math.floor(v), f = u-i, h = v-j, F = f*f*(3-2*f), H = h*h*(3-2*h), q = (a, b) => g[(a%c)+c*(b%c)]; sum[y*S+x] += A * lerp(lerp(q(i,j), q(i+1,j), F), lerp(q(i,j+1), q(i+1,j+1), F), H); } }
  for (let i = 0; i < S*S; i++) { d[i*4] = d[i*4+1] = d[i*4+2] = clamp((sum[i]/tot - .5)*1.9 + .5)*255; d[i*4+3] = 255; } const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; })();
detailT.value = detail;
export const terraU = { uHoles: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uTex: { value: detail }, uGlow: { value: new THREE.Color() }, uSea: { value: 0 }, uT: wind, uGk: { value: 1 } };
export const terraMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const patchTerra = U => s => {
  Object.assign(s.uniforms, U);
  s.vertexShader = 'attribute float aGlow; varying float vGl; varying vec3 vWp, vWn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGl = aGlow; vWp = (modelMatrix * vec4(position, 1.)).xyz; vWn = normal;');
  s.fragmentShader = `uniform vec4 uHoles[8]; uniform sampler2D uTex; uniform vec3 uGlow; uniform float uSea, uT, uGk; varying float vGl; varying vec3 vWp, vWn; float dH;
    float tri(vec3 p, vec3 w) { return texture2D(uTex, p.yz).r * w.x + texture2D(uTex, p.zx).r * w.y + texture2D(uTex, p.xy).r * w.z; }
    float cau(vec3 p) { p *= .16; float a = sin(p.x + uT*.9 + sin(p.y*1.7 + uT)) + sin(p.y*1.3 - uT*.7 + sin(p.z*1.9 - uT*.8)) + sin(p.z*1.1 + uT*.6 + sin(p.x*2.1)); return pow(clamp(1. - abs(a) * .33, 0., 1.), 7.); }
  ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    for (int i = 0; i < 8; i++) if (uHoles[i].w > 0. && distance(vWp, uHoles[i].xyz) < uHoles[i].w) discard;
    vec3 tw = pow(abs(vWn), vec3(4.)); tw /= tw.x + tw.y + tw.z; float dz = length(vViewPosition);
    float n1 = tri(vWp * .06, tw), n2 = tri(vWp * .011, tw), n3 = tri(vWp * .0017, tw), nf = 1. - smoothstep(60., 260., dz);
    dH = n1 * nf * .3 + n2 * 1.3; vec2 hG = vec2(0.); if (dz < 900.) { vec3 qx = vWp + dFdx(vWp), qy = vWp + dFdy(vWp); hG = vec2(tri(qx * .06, tw) * nf * .3 + tri(qx * .011, tw) * 1.3, tri(qy * .06, tw) * nf * .3 + tri(qy * .011, tw) * 1.3) - dH; } diffuseColor.rgb *= .52 + .24 * mix(.5, n1, nf) + .36 * n2 + .36 * n3;
    if (uSea > 0.) { float dep = uSea - length(vWp); if (dep > 0.) diffuseColor.rgb *= 1. + cau(vWp) * 1.6 * exp(-dep * .022) * (1. - smoothstep(60., 200., dz)); }`)
  .replace('#include <normal_fragment_maps>', `vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float dt = dot(dpx, r1);
    normal = normalize(abs(dt) * normal - sign(dt) * (hG.x * r1 + hG.y * r2) * (1. - smoothstep(200., 900., dz)));`)
  .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += uGlow * vGl * vGl * uGk * (.75 + .35 * sin(uT * 1.3 + vWp.x * .03 + vWp.y * .04));');
};
terraMat.onBeforeCompile = patchTerra(terraU);
export const farMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); // same look, separate light rig
farMat.onBeforeCompile = patchTerra({ ...terraU, uSea: { value: 0 }, uGlow: { value: new THREE.Color(0) }, uHoles: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) } });

/* ---------- cube sphere ---------- */
const FACE = [[1,0,0, 0,1,0, 0,0,1],[-1,0,0, 0,0,1, 0,1,0],[0,1,0, 0,0,1, 1,0,0],[0,-1,0, 1,0,0, 0,0,1],[0,0,1, 1,0,0, 0,1,0],[0,0,-1, 0,1,0, 1,0,0]];
const wp = u => Math.tan(u * Math.PI / 4);
function dirOf(f, u, v, o) { const F = FACE[f]; u = wp(u); v = wp(v); const x = F[0]+F[3]*u+F[6]*v, y = F[1]+F[4]*u+F[7]*v, z = F[2]+F[5]*u+F[8]*v, L = 1/Math.sqrt(x*x+y*y+z*z); o[0] = x*L; o[1] = y*L; o[2] = z*L; return o; }
const IDX = {};
function gridIndex(N) { if (IDX[N]) return IDX[N]; const a = [], w = N+1, q = (a0,b,c,d) => a.push(a0,b,c, b,d,c); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j*w+i; q(k, k+1, k+w, k+w+1); } let s = w*w; const E = [i => i, i => N*w+i, i => i*w, i => i*w+N]; for (const e of E) { for (let i = 0; i < N; i++) q(e(i), e(i+1), s+i, s+i+1); s += w; } return IDX[N] = new THREE.BufferAttribute(new Uint16Array(a), 1); }
const HB = {};

export class Planet {
  constructor(sys, i, type, seed, pos, era = 0) {
    this.sys = sys; this.i = i; this.type = type; this.T = TYPES[type]; this.seed = seed; this.pos = pos;
    const r = this.rng = new RNG(seed), T = this.T; this.name = planetName(r); this.id = seed.toString(36) + (era ? (era < 0 ? 'p' : 'f') : ''); this.era = era; this.base = sys.types[i]; this.R = Math.round(r.r(...T.R)); this.info = TYPE_INFO[type];
    this.noise = new Noise(seed); const pr = new RNG(seed + 9); this.pal = { wood: 0x6b4c36, pale: 0xc2b6a2, glow: T.glowV || pr.pick([0x7dffd8,0xffb86b,0xc78bff,0x7db8ff,0xff7ba8]), leaf: 0x5a8a50, grass: 0x6a9a50, petal: 0xffa0c0, ...(sys.idx === 0 && i === 0 && !era ? { low: 0x7a4a38, mid: 0xb06f4e, high: 0xd9a67e, rock: 0x57352b, sky: 0xd99a74 } : sys.idx === 0 && i === 1 && !era ? { low: 0x9c2319, mid: 0xa8391f, patch: 0x4f7a2c, high: 0xe8edf2, rock: 0x7d6a5c, beach: 0xc9a878, sky: 0x4f7fd8, sea: 0x0f6f9c, leaf: 0xd42a20, grass: 0xd02a1c, petal: 0xffb52e, glow: 0x46b8ff, pale: 0x7f95c8, cap: 0x2f8fe8, stone: 0x9a8672 } : T.pals(pr)) };
    this.pal.stone ??= this.pal.rock; this.pal.cap ??= this.pal.leaf; this.C = {}; for (const k in this.pal) this.C[k] = new THREE.Color(this.pal[k]);
    this.sea = !!T.sea; this.acid = !!T.acid; this.airD = sys.idx === 0 && i === 1 && !era ? .72 : T.airD; this.ringed = r.chance(.3); this.mods = []; this.craters = []; this.off = [r.r(-50,50), r.r(-50,50), r.r(-50,50)];
    if (T.craters) for (let k = 0; k < T.craters; k++) { const rad = T.small ? r.r(18, 90) : 30 + 420 * r.n() ** 4; this.craters.push({ d: r.dir(), r: rad, h: Math.min(rad * .3, 85) }); }
    this.plan(); this.nodes = null; this.queue = []; this.group = new THREE.Group(); this.live = new Set();
  }
  raw(x, y, z) {
    const n = this.noise, T = this.T, o = this.off, X = x+o[0], Y = y+o[1], Z = z+o[2];
    let h = n.fbm(X*T.cont[0], Y*T.cont[0], Z*T.cont[0], 4) * T.cont[1] * 1.6 + (T.cont[2] || 0);
    const mk = smooth(-.05, .45, n.fbm(X*2.1+7, Y*2.1, Z*2.1, 2)); if (mk > 0) { let m = n.ridge(X*T.mtn[0]+3, Y*T.mtn[0], Z*T.mtn[0], 5); m = T.spires ? Math.pow(m, 2.4) : m * m * .9; h += m * mk * T.mtn[1]; }
    const f = T.hill[0]; h += n.fbm(X*f, Y*f, Z*f, 4) * T.hill[1];
    if (T.terrace) { const q = h / T.terrace, k = Math.floor(q); h = lerp(h, (k + smooth(.32, .68, q - k)) * T.terrace, .82); }
    h += n.n(X*95, Y*95, Z*95) * 1.5 + n.n(X*240, Y*240, Z*240) * .45;
    if (T.drown) h = Math.min(h, -22 + h * .02); return h;
  }
  height(x, y, z, L = this) {
    let h = this.raw(x, y, z); const R = this.R;
    for (const c of L.craters) { const d = c.d, k = x*d.x+y*d.y+z*d.z; if (k < .97) continue; const q = Math.sqrt(Math.max(0, 2-2*k)) * R / c.r; if (q < 1.8) h += (q < 1 ? (q*q-1) * c.h : 0) + Math.exp(-(((q-1)/.2)**2)) * c.h * .32; }
    for (const m of L.mods) { const d = m.d, k = x*d.x+y*d.y+z*d.z; if (k < .97) continue; const q = Math.sqrt(Math.max(0, 2-2*k)) * R; if (q < m.b) { const t = smooth(m.b, m.a, q) * m.k; h = lerp(h, m.h, t); if (m.rim) h += Math.exp(-(((q-20)/9)**2)) * 4.5; } }
    if (this.T.ice) h = Math.max(h, 0); return h;
  }
  local(d, ang) { const c = Math.cos(Math.min(Math.PI, ang)), s = Math.sin(Math.min(Math.PI/2, ang)), near = (o, rad) => { const a = Math.min(1.5, rad / this.R + ang); return ang > 1.2 || d.dot(o.d) > Math.cos(a); }; return { craters: this.craters.filter(o => near(o, o.r*1.8)), mods: this.mods.filter(o => near(o, o.b)) }; }
  hAt(p) { const L = p.length(); return this.height(p.x/L, p.y/L, p.z/L); }

  plan() { // decide landmarks, species and the full catalogue of things to find
    const r = this.rng, T = this.T, P = this.pois = [], ok = (d, sp) => P.every(p => p.dir.distanceTo(d) * this.R > sp + p.size);
    const add = (kind, size, cond, tries = 260) => { let best = null; for (let i = 0; i < tries; i++) { const d = r.dir(), h = this.raw(d.x, d.y, d.z); if (!ok(d, size)) continue; if (cond(h, d)) { best = [d, h]; break; } } if (!best) return null; const p = { kind, dir: best[0], h: best[1], size, id: P.length, seen: false }; P.push(p); return p; };
    const land = h => !this.sea || h > 14, flat = (p, a, b, k = 1, h = p.h) => { p.h = h; this.mods.push({ d: p.dir, a, b, h, k }); };
    for (let i = 0; i < (T.cities || 0); i++) { const p = add('city', 480, h => h > 10 && h < 95); if (p) { p.R = i < 3 ? 380 : 260; p.name = cityName(r); flat(p, p.R + 26, p.R + 240, 1, Math.max(12, p.h)); } }
    for (let i = 0; i < (T.ruins || 0); i++) { const p = add('city', 420, h => (!this.sea || h > 14) && h < 150); if (p) { p.R = 270; p.dead = true; p.name = 'Ruins of ' + cityName(r).trim(); flat(p, p.R + 26, p.R + 240, 1, Math.max(this.sea ? 14 : -20, p.h)); } }
    for (let i = 0; i < (T.caves || 0); i++) { const p = add('cave', 420, h => (T.ice ? h > 25 : land(h)) && h < 220); if (p) { flat(p, 60, 460, .96, Math.max(this.sea ? 26 : -40, p.h)); this.mods[this.mods.length-1].rim = 1; p.cave = new Cave(this, p.dir, r.i(1, 1e9), i === 0 && this.type === 'barren' ? r.pick([0, 2]) : undefined); p.cave.settle(this.height(p.dir.x, p.dir.y, p.dir.z)); p.h = p.cave.f.r - this.R; p.name = 'Cave shaft'; } }
    for (const kind of T.poi) {
      const size = { airbase: 380, mothership: 300, fortress: 160, elder: 130, falls: 170, arch: 110, skyisle: 160, temple: 130 }[kind] || 90, deep = kind === 'temple' ? -330 : kind === 'smoker' ? -260 : -60;
      const p = add(kind, size, h => this.T.drown ? h < deep : kind === 'nest' ? h > 260 : kind === 'airbase' ? h > 12 && h < 120 : land(h) && h < 260); if (!p) continue;
      if (kind === 'nest') flat(p, 14, 50, .95); else if (kind === 'airbase') flat(p, 300, 460); else if (kind === 'fortress') flat(p, 74, 170); else if (kind === 'keep') flat(p, 46, 120); else if (kind === 'falls') flat(p, 112, 230); else if (kind === 'arch') { flat(p, 60, 150); this.mods[this.mods.length-1].s = 40; } else if (kind === 'temple') flat(p, 62, 150); else if (!['skyisle','mothership'].includes(kind)) flat(p, 34, 100, .97);
      p.alt = kind === 'skyisle' ? r.r(170, 330) : kind === 'mothership' ? 260 : 0;
      p.name = { monolith: 'The ' + r.pick(['Silent','Leaning','Patient','Unfinished','Counting']) + ' ' + r.pick(['Witness','Ledger','Needle','Door']), wreck: 'Wreck of the ' + r.pick(['Halcyon','Marigold','Second Try','Evensong','Low Tide','Persephone']), bones: 'Titan skeleton', elder: 'Elder tree', arch: r.pick(['Broken','Orphan','Traveller\'s','Quiet']) + ' arch', falls: r.pick(['Halo','Longfall','Blue Veil','Thunder']) + ' falls', airbase: 'Airbase ' + r.i(11, 88), temple: 'Drowned temple', smoker: 'Black smoker field', nest: 'Dragon nest', skyisle: 'Floating isle', keep: 'Dragonfall keep', vents: 'Acid vents', fortress: 'Automated fortress', mothership: 'The mothership', hivespire: 'Hive spire', henge: 'Ice henge' }[kind];
    }
    this.relicPoi = P.find(p => p.kind === T.at) || null; if (T.at === 'temple') { const t = P.filter(p => p.kind === 'temple').sort((a, b) => a.h - b.h); if (t[0]) this.relicPoi = t[0]; } if (this.relicPoi) this.relicPoi.relic = T.relic;
    const cat = this.catalog = {}, id = this.id, put = (k, kind, name, v, nt = kind) => cat[`${id}:${k}`] = { key: `${id}:${k}`, kind, name, v, note: note(r, nt), planet: this.name, ptype: this.type };
    const fl = this.sys.idx === 0 && this.type === 'eden' && !this.era ? ['broadleaf','mushroom','fern','flower','rock','bulb'] : r.shuffle([...new Set(T.flora)]).slice(0, 7); this.flora = fl.map((k, i) => { const nm = floraName(r, k), q = { k, seed: r.i(1, 1e9), scale: k === 'rock' ? r.r(.6, 1.6) : r.r(.75, 1.35), hue: this.sys.idx === 0 && this.type === 'eden' ? 0 : r.r(-.05, .05), e: put('f' + i, k === 'rock' || k === 'crystal' || k === 'spire' ? 'mineral' : 'flora', nm, k === 'rock' ? 12 : 22, k) }; return q; });
    if (['eden','terran','draconic'].includes(this.type)) this.flora.push({ k: 'grass', seed: 5, scale: 1, hue: 0, e: null });
    this.fauna = T.fauna.map((k, i) => { const dr = k === 'dragon', c = new THREE.Color().setHSL(dr ? r.pick([.0,.03,.55,.42,.76]) : r.n(), dr ? r.r(.55,.8) : r.r(.3, .62), dr ? r.r(.2,.3) : r.r(.26, .46)), sea = k === 'fish' || k === 'whale' || k === 'serpent' || (this.T.drown && k !== 'bird'); return { k, sea, seed: r.i(1, 1e9), pal: { a: c, b: c.clone().offsetHSL(r.r(.1, .5), 0, r.r(-.18, .2)), pale: new THREE.Color(this.pal.pale), glow: new THREE.Color(this.pal.glow), w: c.clone().offsetHSL(.05, .1, -.1) }, S: k === 'dragon' ? r.r(1.5, 2) : k === 'whale' ? r.r(1.4, 2.4) : k === 'serpent' ? 2.2 : k === 'jelly' ? r.r(.8, 2) : k === 'fish' ? r.r(.6, 1.3) : r.r(.8, 1.5), e: put('c' + i, 'fauna', faunaName(r, k), k === 'dragon' || k === 'serpent' ? 120 : k === 'whale' ? 70 : 38, k) }; });
    for (const p of P) { p.e = put('p' + p.id, 'landmark', p.name, p.kind === 'mothership' ? 150 : p.kind === 'city' || p.kind === 'cave' ? 45 : 65, p.dead ? 'ruins' : p.kind); if (p.cave) p.e2 = put('h' + p.id, 'hidden world', p.cave.name, 140, 'hidden'); }
    const V = { terran: [['person','Inhabitant',30],['car','Ground car',20],['heli','Search helicopter',60],['jet','Interceptor jet',80]], war: [['drone','Hunter drone',55],['tank','War crawler',55],['turret','Flak turret',45]], hive: [['ufo','Hive saucer',75]] }[this.type] || [];
    this.vehicles = {}; for (const [k, nm, v] of V) this.vehicles[k] = put('v' + k, k === 'person' ? 'intelligent life' : 'machine', nm, v, k);
    this.total = Object.keys(cat).length;
  }

  colour(x, y, z, h, slope, out) {
    const C = this.C, n = this.noise, a = n.n(x*22, y*22, z*22), b = n.n(x*90, y*90, z*90) * .5, T = this.T, top = T.mtn[1] * (T.spires ? .5 : .62);
    if (T.drown) { out.copy(C.low).lerp(C.mid, smooth(-560, -180, h + a*60)).lerp(C.high, smooth(-200, -40, h + a*40)); }
    else { const base = T.cont[2] || 0, t = (h - base + a * 26) / top; out.copy(C.low).lerp(C.mid, smooth(.02, .45, t)).lerp(C.high, smooth(.62, .82, t + b*.12)); }
    if (C.patch) out.lerp(C.patch, smooth(.02, .38, n.n(x*9+4, y*9, z*9) + b*.5) * .85);
    out.lerp(C.rock, smooth(.13, .3, slope + b * .06)); if (this.sea && !T.drown) { out.lerp(C.beach, smooth(9, 3, h + a*2.5) * smooth(.3, .1, slope)); if (h < 0) out.multiplyScalar(lerp(1, .45, clamp(-h / 90))); }
    if (T.ice && h < .5) { out.setRGB(.36, .58, .74); out.multiplyScalar(.85 + Math.abs(b) + (Math.abs(a) < .05 ? .5 : 0)); }
    return out.multiplyScalar(.92 + a * .12 + b * .1);
  }
  glowAt(x, y, z, h) { if (!this.T.glowV) return 0; const n = this.noise, a = Math.abs(n.fbm(x*16+3, y*16, z*16, 3)), m = smooth(.0, .3, n.n(x*5, y*5+9, z*5)); return smooth(.03, .004, a) * m; }

  geometry(f, u0, v0, s, N, far) {
    const w = N+3, st = s/N, H = HB[N] ||= { p: new Float64Array(w*w*3), h: new Float32Array(w*w) }, P = H.p, d = [0,0,0], R = this.R, cd = dirOf(f, u0+s/2, v0+s/2, [0,0,0]), cdir = v3(...cd), size = s * R * .785;
    const L = this.local(cdir, far ? 9 : size * .95 / R), ch = this.height(cd[0], cd[1], cd[2], L), o = cdir.clone().multiplyScalar(R + ch);
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { dirOf(f, u0+(i-1)*st, v0+(j-1)*st, d); let h = this.height(d[0], d[1], d[2], L); const k = j*w+i, sh = far && this.sea ? Math.max(h, 0) : h; H.h[k] = h; P[k*3] = d[0]*(R+sh); P[k*3+1] = d[1]*(R+sh); P[k*3+2] = d[2]*(R+sh); }
    const V = (N+1)*(N+1), tot = V + 4*(N+1), pos = new Float32Array(tot*3), nor = new Float32Array(tot*3), clr = new Float32Array(tot*3), gl = new Float32Array(tot), C = new THREE.Color(); let lo = 1e9, hi = -1e9;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const k = (j+1)*w+i+1, q = j*(N+1)+i, a = k-1, b = k+1, c = k-w, e = k+w, ux = P[b*3]-P[a*3], uy = P[b*3+1]-P[a*3+1], uz = P[b*3+2]-P[a*3+2], vx = P[e*3]-P[c*3], vy = P[e*3+1]-P[c*3+1], vz = P[e*3+2]-P[c*3+2];
      let nx = uy*vz-uz*vy, ny = uz*vx-ux*vz, nz = ux*vy-uy*vx; const l = 1/Math.hypot(nx,ny,nz); nx*=l; ny*=l; nz*=l; const h = H.h[k], r = 1/Math.hypot(P[k*3],P[k*3+1],P[k*3+2]), x = P[k*3]*r, y = P[k*3+1]*r, z = P[k*3+2]*r;
      pos[q*3] = P[k*3]-o.x; pos[q*3+1] = P[k*3+1]-o.y; pos[q*3+2] = P[k*3+2]-o.z; nor[q*3]=nx; nor[q*3+1]=ny; nor[q*3+2]=nz; lo = Math.min(lo, h); hi = Math.max(hi, h);
      if (far && this.sea && h < 0) C.copy(this.C.sea).multiplyScalar(.75); else this.colour(x, y, z, h, 1-(nx*x+ny*y+nz*z), C); clr[q*3]=C.r; clr[q*3+1]=C.g; clr[q*3+2]=C.b; gl[q] = this.glowAt(x, y, z, h);
    }
    let q = V; const drop = size * .05 + 1, E = [i => i, i => N*(N+1)+i, i => i*(N+1), i => i*(N+1)+N]; for (const e of E) for (let i = 0; i <= N; i++, q++) { const k = e(i); pos[q*3] = pos[k*3]-cd[0]*drop; pos[q*3+1] = pos[k*3+1]-cd[1]*drop; pos[q*3+2] = pos[k*3+2]-cd[2]*drop; for (let c = 0; c < 3; c++) { nor[q*3+c] = nor[k*3+c]; clr[q*3+c] = clr[k*3+c]; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(clr, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(gl, 1)); g.setIndex(gridIndex(N)); g.computeBoundingSphere();
    return { g, o, size, lo, hi, nor, cdir };
  }
  farMesh() { if (this.far) return this.far; const G = new THREE.Group(); for (let f = 0; f < 6; f++) { const t = this.geometry(f, -1, -1, 2, 36, true), m = new THREE.Mesh(t.g, farMat); m.position.copy(t.o); m.frustumCulled = false; G.add(m); } return this.far = G; }

  /* ---- live terrain ---- */
  activate(q) {
    this.K = q.K; this.maxD = 6; this.fq = q.flora; this.nodes = []; for (let f = 0; f < 6; f++) this.nodes.push(this.node(f, -1, -1, 2, 0)); for (const n of this.nodes) this.make(n);
    this.protos = this.flora.map(s => { const r = new RNG(s.seed), c = {}; for (const k in this.pal) c[k] = new THREE.Color(this.pal[k]).offsetHSL(['leaf','petal','glow'].includes(k) ? s.hue : 0, 0, 0); const F = FL[s.k]; return { s, geo: FLORA[s.k](r, s.k === 'mushroom' ? { ...c, leaf: c.cap } : c), mat: solidMat({ prop: true, far: F[2] * (this.fq > .8 ? 1 : .8), sway: F[3], leaf: LEAFY.has(s.k), side: s.k === 'grass' || LEAFY.has(s.k) ? THREE.DoubleSide : THREE.FrontSide, rough: s.k === 'crystal' ? .16 : s.k === 'rock' || s.k === 'spire' ? .88 : .62, bump: s.k === 'rock' || s.k === 'spire' ? .3 : s.k === 'grass' ? 0 : ['mushroom','bulb','flower','crystal'].includes(s.k) ? .05 : .22, ts: s.k === 'rock' ? .3 : s.k === 'spire' ? .12 : .35 }), lvl: this.maxD - F[0], per: F[1], far: F[2] }; });
    terraU.uGlow.value.set(this.T.glowV || 0).multiplyScalar(2.6); terraU.uSea.value = this.sea ? this.R : 0; const cv = this.pois.filter(p => p.cave); terraU.uHoles.value.forEach((h, i) => cv[i] ? h.set(cv[i].cave.f.o.x, cv[i].cave.f.o.y, cv[i].cave.f.o.z, 11.5) : h.set(0,0,0,0));
  }
  node(f, u, v, s, d) { const c = dirOf(f, u+s/2, v+s/2, [0,0,0]), n = { f, u, v, s, d, dir: v3(...c), size: s*this.R*.785, mesh: null, kids: null, props: null, floraList: null }; n.c = n.dir.clone().multiplyScalar(this.R + this.height(c[0], c[1], c[2], d > 3 ? this.local(n.dir, .1) : this)); this.live.add(n); return n; }
  make(n) { const t = this.geometry(n.f, n.u, n.v, n.s, 32); n.lo = t.lo; n.hi = t.hi; const m = n.mesh = new THREE.Mesh(t.g, terraMat); m.position.copy(t.o); m.receiveShadow = true; m.castShadow = n.d >= 4; m.visible = false; m.matrixAutoUpdate = false; m.updateMatrix(); this.group.add(m); n.nor = t.nor; if (n.d >= this.maxD - 2 && this.protos) this.sow(n); }
  sow(n) {
    const S = this.protos.filter(p => p.lvl === n.d); if (!S.length) return; const share = Math.min(1, 2.1 / S.filter(p => p.s.k !== 'grass').length); const r = new RNG(hashStr(`${this.seed}|${n.f}|${n.u}|${n.v}|${n.d}`)), L = this.local(n.dir, n.size/this.R), d = [0,0,0], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Quaternion(), U = v3(0,1,0), up = v3(), P = v3(), sc = v3(); n.props = []; n.floraList = []; const bigs = L.mods.filter(m => m.a > 25);
    for (const p of S) {
      const want = Math.min(p.s.k === 'grass' ? 3000 : 700, Math.round(n.size*n.size / p.per * this.fq * (p.lvl === this.maxD - 2 ? share : 1))), out = [], pts = [], grass = p.s.k === 'grass', aq = this.T.drown, co = p.s.seed % 97;
      for (let i = 0; i < want; i++) {
        const a = r.n(), b = r.n(), sz = r.r(.65, 1.45) * p.s.scale, rot = r.n()*TAU; dirOf(n.f, n.u+a*n.s, n.v+b*n.s, d); const ns = this.noise.n(d[0]*14+co, d[1]*14, d[2]*14); if (ns < (grass ? -.25 : p.s.k === 'rock' ? -.6 : -.05)) continue;
        const gi = (Math.round(b*32)*33 + Math.round(a*32))*3, sl = 1 - (n.nor[gi]*d[0]+n.nor[gi+1]*d[1]+n.nor[gi+2]*d[2]); if (sl > (p.s.k === 'rock' || p.s.k === 'crystal' || p.s.k === 'spire' ? .28 : .13)) continue;
        up.set(...d); let skip = 0; for (const m of bigs) if (up.distanceTo(m.d)*this.R < (m.s ?? m.a) * (m.rim ? .45 : 1) * (grass && m.s ? .2 : 1)) { skip = 1; break; } if (skip) continue;
        const h = this.height(d[0], d[1], d[2], L); if (aq ? h > -9 || (p.s.k === 'coral' && h < -330) : this.sea ? h < 4 : this.T.ice && h < 1 && p.s.k !== 'rock') continue; if (!aq && this.sea && grass && h > this.T.mtn[1]*.55) continue;
        P.copy(up).multiplyScalar(this.R + h - .1); if (!grass) pts.push(P.x, P.y, P.z, sz); Q.setFromUnitVectors(U, up).multiply(Y.setFromAxisAngle(U, rot)); P.sub(n.mesh.position); sc.setScalar(sz * (grass ? 1.2 : 1)); M.compose(P, Q, sc); out.push(...M.elements);
      }
      if (!out.length) continue; const im = new THREE.InstancedMesh(p.geo, p.mat, out.length/16); im.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(out), 16); im.position.copy(n.mesh.position); im.matrixAutoUpdate = false; im.updateMatrix(); if (LEAFY.has(p.s.k)) im.customDepthMaterial = leafShadow; im.castShadow = p.s.k === 'rock' || p.lvl < this.maxD; im.receiveShadow = true; im.visible = false; im.userData.far = p.far; im.computeBoundingSphere(); this.group.add(im); n.props.push(im); if (!grass) n.floraList.push({ s: p.s, pts });
    }
  }
  free(n) { if (n.kids) { n.kids.forEach(k => this.free(k)); n.kids = null; } if (n.mesh) { n.mesh.geometry.dispose(); n.mesh.removeFromParent(); } n.props?.forEach(p => { p.dispose(); p.removeFromParent(); }); n.mesh = null; n.dead = true; this.live.delete(n); }
  update(cam, budget) {
    for (const n of this.live) { if (n.mesh) n.mesh.visible = false; if (n.props) for (const p of n.props) p.visible = false; }
    this.queue.length = 0; const cl = cam.length(), hor = Math.sqrt(Math.max(0, cl*cl - this.R*this.R)) + 2600;
    const go = n => {
      const D = n.c.distanceTo(cam), dist = Math.max(1, D - n.size * .35); if (n.props) for (const p of n.props) p.visible = D - n.size * .8 < p.userData.far;
      const split = n.d < this.maxD && dist < n.size * this.K * (n.kids ? 1.12 : 1) && D < hor + n.size;
      if (split) { if (!n.kids) { const h = n.s/2; n.kids = [this.node(n.f,n.u,n.v,h,n.d+1), this.node(n.f,n.u+h,n.v,h,n.d+1), this.node(n.f,n.u,n.v+h,h,n.d+1), this.node(n.f,n.u+h,n.v+h,h,n.d+1)]; } let ok = true; for (const k of n.kids) if (!k.mesh) { ok = false; k.pri = dist / n.size + n.d * .3; this.queue.push(k); } if (ok) { n.kids.forEach(go); return; } }
      else if (n.kids) { n.kids.forEach(k => this.free(k)); n.kids = null; }
      n.mesh.visible = true;
    };
    this.nodes.forEach(go); this.queue.sort((a, b) => a.pri - b.pri); const t = performance.now(); let c = 0; for (const n of this.queue) { if (n.dead) continue; this.make(n); c++; if (performance.now() - t > budget) break; } return this.queue.length - c;
  }
  deactivate() { this.nodes?.forEach(n => this.free(n)); this.nodes = null; this.live.clear(); this.protos?.forEach(p => { p.geo.dispose(); p.mat.dispose(); }); this.protos = null; this.pois.forEach(p => { if (p.cave) { p.cave.dispose(); p.cave.group = new THREE.Group(); p.cave.group.position.copy(p.cave.f.o); p.cave.group.quaternion.copy(p.cave.f.q); p.cave.state = 0; p.cave.gen = null; p.cave.spots = []; } }); }
  caveAt(p) { for (const q of this.pois) if (q.cave) { const d = p.distanceTo(q.cave.f.o); if (d < q.cave.reach) return q.cave; } return null; }
}

/* ---------- shaders: sky, sea, clouds ---------- */
const NOISE = `float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));} float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);} float fb(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+1.7;a*=.5;}return s;}`;
export const airU = { uCam: { value: v3() }, uSun: { value: v3(0,1,0) }, uR: { value: 5000 }, uRa: { value: 5800 }, uSky: { value: new THREE.Color() }, uSet: { value: new THREE.Color() }, uD: { value: 1 }, uK: { value: 1 }, uOver: { value: 0 }, uAur: { value: 0 }, uT: wind };
export const airMat = over => new THREE.ShaderMaterial({ uniforms: { ...airU, uOver: { value: over ? 1 : 0 }, uK: { value: 1 } }, side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, vertexShader: `varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
  fragmentShader: NOISE + `varying vec3 vP; uniform vec3 uCam,uSun,uSky,uSet; uniform float uR,uRa,uD,uK,uOver,uAur,uT;
  vec2 isph(vec3 o, vec3 d, float r){ float b=dot(o,d), c=dot(o,o)-r*r, h=b*b-c; if(h<0.) return vec2(1e9,-1e9); h=sqrt(h); return vec2(-b-h,-b+h); }
  void main(){ vec3 rd=normalize(vP-cameraPosition), o=uCam; vec2 A=isph(o,rd,uRa); if(A.y<0.) discard; float t0=max(A.x,0.), t1=A.y; vec2 P=isph(o,rd,uR-30.); bool hit=P.x>0.&&P.y>0.; if(hit) t1=min(t1,P.x);
    float H=(uRa-uR)*.2, st=(t1-t0)/12.; vec3 acc=vec3(0.); float od=0.; for(int i=0;i<12;i++){ vec3 p=o+rd*(t0+st*(float(i)+.5)); float l=length(p), d=exp(-max(l-uR,0.)/H)*st*.0021*uD; float e=dot(p/l,uSun); float lit=smoothstep(-.22,.22,e); vec3 c=mix(uSet,uSky,smoothstep(-.02,.34,e)); float tr=exp(-od); acc+=c*lit*d*tr; od+=d; }
    float a=1.-exp(-od); float m=max(dot(rd,uSun),0.); vec3 col=acc*1.05; col+=mix(uSet,vec3(1.,.95,.85),.6)*(pow(m,7.)*.22+pow(m,60.)*.5)*a*smoothstep(-.2,.1,dot(normalize(o),uSun));
    col+=uSky*.012*a;
    if(uAur>0.&&!hit){ vec3 u=normalize(o); float el=dot(rd,u); if(el>.05){ vec3 q=rd/(el+.25); float n=fb(q*2.2+vec3(uT*.03,0.,uT*.02)); float band=pow(clamp(1.-abs(n-.5)*2.,0.,1.),14.); col+=mix(vec3(.1,1.,.55),vec3(.55,.25,1.),smoothstep(.2,.8,el))*band*smoothstep(.05,.35,el)*.5*uAur*(1.-.75*smoothstep(-.1,.25,dot(u,uSun))); } }
    if(uOver>.5&&!hit){ col*=.6; a*=.6; } gl_FragColor=vec4(col*uK, (uOver>.5? a : max(a,smoothstep(0.,.35,max(col.r,max(col.g,col.b)))))*uK); }`, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
export const seaU = { uCam: airU.uCam, uSun: airU.uSun, uSky: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uFd: { value: 0 }, uLit: { value: 1 }, uUnder: { value: 0 }, uAcid: { value: 0 }, uT: wind };
export const seaMat = new THREE.ShaderMaterial({ uniforms: seaU, transparent: true, side: THREE.DoubleSide, depthWrite: false, vertexShader: `varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
  fragmentShader: NOISE + `varying vec3 vP; uniform vec3 uSun,uSky,uDeep,uFog; uniform float uFd,uLit,uUnder,uAcid,uT;
  float wv(vec3 p){ return vn(p*.055+vec3(uT*.12,0.,uT*.05))*3.2+vn(p*.19-vec3(0.,uT*.3,uT*.12))*1.1+vn(p*.7+vec3(uT*.6,uT*.2,0.))*.3; }
  void main(){ vec3 up=normalize(vP), V=cameraPosition-vP; float d=length(V); V/=d; float e=.35+d*.004, k=1.-smoothstep(300.,2600.,d); float h=wv(vP); vec3 g=vec3(wv(vP+vec3(e,0,0))-h,wv(vP+vec3(0,e,0))-h,wv(vP+vec3(0,0,e))-h)/e; vec3 N=normalize(up-(g-up*dot(g,up))*.42*k);
    float day=smoothstep(-.15,.2,dot(up,uSun)); vec3 c; float a;
    if(uUnder>.5){ float f=pow(clamp(abs(dot(N,V)),0.,1.),1.5); c=mix(uDeep*.5,uSky*1.1+.1,smoothstep(.35,.75,f))*(.12+day); a=.94; }
    else { float F=.03+.97*pow(clamp(1.-dot(N,V),0.,1.),5.); vec3 R=reflect(-V,N); float sp=pow(max(dot(R,uSun),0.),260.)*3.5+pow(max(dot(R,uSun),0.),24.)*.22; c=uDeep*(.10+.75*day)*(.8+h*.1)+uSky*F*(.04+day)*.9+vec3(1.,.93,.8)*sp*day+uDeep*uAcid*.5; a=mix(.90,1.,F); a=mix(a,1.,smoothstep(50.,420.,d)); }
    float ff=1.-exp(-uFd*uFd*d*d); c=mix(c,uFog,ff); gl_FragColor=vec4(c*uLit,a); }` });
export const cloudU = { uSun: airU.uSun, uSky: { value: new THREE.Color() }, uSet: airU.uSet, uFog: seaU.uFog, uFd: seaU.uFd, uCov: { value: .5 }, uOff: { value: 0 }, uTint: { value: new THREE.Color(1,1,1) }, uT: wind };
export const cloudMat = new THREE.ShaderMaterial({ uniforms: cloudU, transparent: true, side: THREE.DoubleSide, depthWrite: false, vertexShader: seaMat.vertexShader,
  fragmentShader: NOISE + `varying vec3 vP; uniform vec3 uSun,uSky,uSet,uFog,uTint; uniform float uFd,uCov,uOff,uT;
  void main(){ vec3 u=normalize(vP), p=u*9.+uOff+vec3(uT*.0035,0.,uT*.002); float w=fb(p*.8); float n=fb(p*2.2+w*2.2); float a=smoothstep(1.02-uCov,1.36-uCov,n+w*.38); if(a<.01) discard; float n2=fb(p*2.2+w*2.2+uSun*.1); float d=distance(vP,cameraPosition), e=dot(u,uSun), day=smoothstep(-.2,.18,e); vec3 c=mix(uSet*.9,vec3(1.),smoothstep(0.,.35,e))*uTint*(.82+(n-n2)*2.4)*day+uSky*.03; c=mix(c,uFog,clamp((1.-exp(-uFd*uFd*d*d*.35)),0.,1.)); a*=smoothstep(20.,260.,d)*.93; gl_FragColor=vec4(c,a); }` });

export const giantMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { a: { value: new THREE.Color(0xb5673f) }, b: { value: new THREE.Color(0xf0c9a4) }, c: { value: new THREE.Color(0x5a4a78) }, rim: { value: new THREE.Color(0x6fc4ff) }, s: airU.uSun, uT: wind }, vertexShader: 'varying vec3 n,l,w; void main(){ l=position; n=normalize((modelMatrix*vec4(normal,0.)).xyz); w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
  fragmentShader: NOISE + `varying vec3 n,l,w; uniform vec3 a,b,c,rim,s; uniform float uT; void main(){ vec3 q=normalize(l); vec3 V=normalize(cameraPosition-w); float f=fb(vec3(q.x*3.,q.y*9.,q.z*3.)+uT*.002), g=fb(vec3(q.x*7.+f*3.,q.y*26.,q.z*7.)); float band=q.y*11.+f*2.6+g*.9; vec3 k=mix(a,b,smoothstep(-.6,.7,sin(band))); k=mix(k,c,smoothstep(.45,.95,sin(band*.53+1.4))*.85); float d=distance(q,normalize(vec3(.5,-.28,.8))); k=mix(k,vec3(.75,.3,.16),smoothstep(.2,.12,d)*.8); k*=.7+g*.6; float L=dot(normalize(n),s), lit=smoothstep(-.12,.7,L); float r=1.-max(dot(normalize(n),V),0.); vec3 o=k*(lit*1.05+.018)+rim*(pow(r,3.2)*(lit*1.5+.10)); gl_FragColor=vec4(o,smoothstep(1.,.965,r)); }` });
export const fallMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: wind, uFog: seaU.uFog, uFd: seaU.uFd, uSun: airU.uSun, uC: { value: new THREE.Color(0x9fdcff) } }, vertexShader: 'varying vec2 u; varying vec3 w; void main(){ u=uv; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
  fragmentShader: NOISE + `varying vec2 u; varying vec3 w; uniform float uT,uFd; uniform vec3 uFog,uSun,uC; void main(){ float y=u.y; float n=fb(vec3(u.x*26.,y*3.2+uT*1.5,1.)), m=fb(vec3(u.x*70.,y*7.+uT*2.8,4.)); float e=smoothstep(0.,.08,u.x)*smoothstep(1.,.92,u.x); float day=.12+.95*smoothstep(-.15,.3,dot(normalize(w),uSun)); float foam=smoothstep(.36,.68,n*.65+m*.5)+smoothstep(.22,.0,y)*.6; vec3 c=mix(uC*.55,vec3(1.05),clamp(foam,0.,1.))*day; float d=distance(w,cameraPosition); c=mix(c,uFog,1.-exp(-uFd*uFd*d*d)); gl_FragColor=vec4(c,e*(.42+.55*clamp(foam,0.,1.))*smoothstep(0.,.03,1.-y)); }` });

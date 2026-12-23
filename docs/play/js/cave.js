// Hidden worlds: a shaft, a tunnel and a cavern carved from a distance field, meshed with surface nets.
import * as THREE from 'three';
import { V3, v3, clamp, smooth, lerp, RNG, Noise, frame, TAU } from './util.js';
import { FLORA, BUILD, glow, shade, mesh, merge, solidMat, buildMat, detailT } from './models.js';

const THEMES = [
  { name: 'Lantern Garden', rock: 0x3d3350, moss: 0x2f7f6b, glow: 0x5dffd0, leaf: 0x7b55c9, pale: 0xd9c9ff, sun: 0xffd9a0, fog: 0x1c2b3a, flora: ['mushroom','mushroom','bulb','fern','flower'] },
  { name: 'Prism Vault', rock: 0x2d3654, moss: 0x5a4c9c, glow: 0xb48cff, leaf: 0x4a6bd6, pale: 0xdfe6ff, sun: 0xcfe0ff, fog: 0x20234a, flora: ['crystal','crystal','crystal','tentacle','bulb'] },
  { name: 'Buried Summer', rock: 0x5a4636, moss: 0x6fa03c, glow: 0xffd25e, leaf: 0x59a844, pale: 0xfff0cf, sun: 0xffe2a8, fog: 0x3f4a2c, flora: ['broadleaf','palm','fern','flower','flower','mushroom'] },
  { name: 'Ember Hollow', rock: 0x3b2a2c, moss: 0x9c4a2f, glow: 0xff8a4a, leaf: 0xd0564a, pale: 0xffd9c0, sun: 0xffa060, fog: 0x3a1c1a, flora: ['tentacle','tube','bulb','mushroom','coral'] },
];
export const caveMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide });
caveMat.onBeforeCompile = s => { s.uniforms.uTex = detailT; s.vertexShader = 'varying vec3 vOp, vOn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOp = position; vOn = normal;');
  s.fragmentShader = 'uniform sampler2D uTex; varying vec3 vOp, vOn; float hB; float tri3(vec3 p, vec3 w) { return texture2D(uTex, p.yz).r * w.x + texture2D(uTex, p.zx).r * w.y + texture2D(uTex, p.xy).r * w.z; }\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    vec3 tw = pow(abs(vOn), vec3(3.)); tw /= tw.x + tw.y + tw.z; float t1 = tri3(vOp * .11, tw), t2 = tri3(vOp * .024, tw); vec3 px = dFdx(vOp), py = dFdy(vOp); vec2 hG = vec2(tri3((vOp+px)*.11, tw)*.6 + tri3((vOp+px)*.024, tw)*2.6, tri3((vOp+py)*.11, tw)*.6 + tri3((vOp+py)*.024, tw)*2.6) - (t1*.6 + t2*2.6); diffuseColor.rgb *= .35 + .6 * t1 + .75 * t2;`)
  .replace('#include <normal_fragment_maps>', `vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);  vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float dt = dot(dpx, r1); normal = normalize(abs(dt) * normal - sign(dt) * (hG.x * r1 + hG.y * r2) * (1. - smoothstep(120., 300., length(vViewPosition))));`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  float gk = max(max(vColor.r, vColor.g), vColor.b); float ge = smoothstep(.7, 1.7, gk); totalEmissiveRadiance += vColor.rgb * ge * .7; diffuseColor.rgb *= 1. - ge * .8;`); };
const propMat = solidMat({ prop: true, far: 900, sway: .012, leaf: true, side: THREE.DoubleSide, rough: .5, bump: .14 });

export class Cave {
  constructor(planet, dir, seed, theme) {
    const r = this.rng = new RNG(seed); this.planet = planet; this.dir = dir.clone(); this.noise = new Noise(seed + 5);
    this.theme = THEMES[theme ?? r.i(0, THEMES.length - 1)]; this.name = this.theme.name; this.R = 13;
    this.state = 0; this.group = new THREE.Group(); this.spots = [];
  }
  settle(h) { // called once the ground height at the entrance is known
    const r = this.rng; this.f = frame(this.dir, this.planet.R + h); this.group.position.copy(this.f.o); this.group.quaternion.copy(this.f.q); this.iq = this.f.q.clone().invert();
    const a = r.n() * TAU, D = r.r(120, 150), c = this.c = v3(Math.cos(a) * D, -215, Math.sin(a) * D); this.rad = v3(r.r(105, 135), 66, r.r(105, 135)); this.floor = c.y - 34;
    const m1 = v3(Math.cos(a + 1.1) * 38, -105, Math.sin(a + 1.1) * 38), m2 = v3(Math.cos(a - .4) * 62, -150, Math.sin(a - .4) * 62);
    this.path = [[v3(0, 60, 0), v3(0, -62, 0), 13], [v3(0, -62, 0), m1, 11], [m1, m2, 10], [m2, v3(c.x * .8, c.y + 18, c.z * .8), 13]];
    this.lobe = v3(c.x + Math.cos(a + 2) * 90, c.y - 6, c.z + Math.sin(a + 2) * 90); this.reach = D + 230;
    this.sunPos = this.toWorld(v3(c.x, c.y + 34, c.z)); this.center = this.toWorld(v3(c.x, this.floor + 12, c.z));
  }
  toLocal(p, out = v3()) { return out.copy(p).sub(this.f.o).applyQuaternion(this.iq); }
  toWorld(p, out = v3()) { return out.copy(p).applyQuaternion(this.f.q).add(this.f.o); }
  // Signed distance: positive inside open air. Local coordinates.
  air(x, y, z) {
    let best = -1e4;
    for (const [a, b, r] of this.path) {
      const dx = b.x-a.x, dy = b.y-a.y, dz = b.z-a.z, t = clamp(((x-a.x)*dx + (y-a.y)*dy + (z-a.z)*dz) / (dx*dx+dy*dy+dz*dz));
      const q = r - Math.hypot(x-a.x-dx*t, y-a.y-dy*t, z-a.z-dz*t); if (q > best) best = q;
    }
    const c = this.c, R = this.rad, l = this.lobe;
    if (y < c.y + R.y + 14) {
      const e = (1 - Math.hypot((x-c.x)/R.x, (y-c.y)/R.y, (z-c.z)/R.z)) * R.y, f = (1 - Math.hypot((x-l.x)/62, (y-l.y)/42, (z-l.z)/62)) * 42, k = 14, h = clamp(.5 + .5*(e-f)/k);
      let cv = lerp(f, e, h) + k*h*(1-h); const n = this.noise;
      cv += n.n(x*.022, y*.03, z*.022) * 7;
      cv = Math.min(cv, y - this.floor - n.n(x*.02, 3, z*.02) * 5 - n.n(x*.07, 9, z*.07) * 1.2);
      const kk = 8, hh = clamp(.5 + .5*(best-cv)/kk); best = lerp(cv, best, hh) + kk*hh*(1-hh);
    }
    return y < -14 ? best + this.noise.n(x*.09, y*.09, z*.09) * 1.8 * clamp((-14-y)/20) : best;
  }
  airWorld(p) { const l = this.toLocal(p, this._l ||= v3()); return l.lengthSq() > this.reach * this.reach ? -1e4 : this.air(l.x, l.y, l.z); }
  normal(p, out) { const l = this.toLocal(p, this._l ||= v3()), e = .6, x = l.x, y = l.y, z = l.z; return out.set(this.air(x+e,y,z)-this.air(x-e,y,z), this.air(x,y+e,z)-this.air(x,y-e,z), this.air(x,y,z+e)-this.air(x,y,z-e)).normalize().applyQuaternion(this.f.q); }

  *build() { // time-sliced so it never freezes the frame
    const S = 6, c = this.c, R = this.rad, l = this.lobe, x0 = Math.min(-20, c.x-R.x-16, l.x-74), x1 = Math.max(20, c.x+R.x+16, l.x+74), z0 = Math.min(-20, c.z-R.z-16, l.z-74), z1 = Math.max(20, c.z+R.z+16, l.z+74), y0 = this.floor - 18, y1 = 16;
    const nx = Math.ceil((x1-x0)/S)+1, ny = Math.ceil((y1-y0)/S)+1, nz = Math.ceil((z1-z0)/S)+1, F = new Float32Array(nx*ny*nz);
    for (let j = 0; j < ny; j++) { for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) F[i+nx*(k+nz*j)] = this.air(x0+i*S, y0+j*S, z0+k*S); yield; }
    const id = new Int32Array(nx*ny*nz).fill(-1), pos = [], at = (i,j,k) => i+nx*(k+nz*j), E = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
    for (let j = 0; j < ny-1; j++) { for (let k = 0; k < nz-1; k++) for (let i = 0; i < nx-1; i++) {
      let m = 0; const v = []; for (let q = 0; q < 8; q++) { const w = F[at(i+(q&1), j+(q>>1&1), k+(q>>2&1))]; v.push(w); if (w > 0) m |= 1 << q; }
      if (!m || m === 255) continue; let X = 0, Y = 0, Z = 0, n = 0;
      for (const [a, b] of E) if ((m>>a&1) !== (m>>b&1)) { const t = v[a]/(v[a]-v[b]); X += (a&1) + ((b&1)-(a&1))*t; Y += (a>>1&1) + ((b>>1&1)-(a>>1&1))*t; Z += (a>>2&1) + ((b>>2&1)-(a>>2&1))*t; n++; }
      id[at(i,j,k)] = pos.length/3; pos.push(x0+(i+X/n)*S, y0+(j+Y/n)*S, z0+(k+Z/n)*S);
    } yield; }
    const top = [], w = v3(), nv = pos.length/3; for (let i = 0; i < nv; i++) { const y = pos[i*3+1]; if (y < -25) { top.push(0); continue; } this.toWorld(w.set(pos[i*3], y, pos[i*3+2]), w); const L = w.length(), ex = L - this.planet.R - this.planet.height(w.x/L, w.y/L, w.z/L); top.push(ex > 0 ? 1 : 0); if (ex > -.6) pos[i*3+1] = y - ex - .6; }
    const idx = [], quad = (a,b,c,d,f) => { if (a<0||b<0||c<0||d<0) return; if (top[a]&&top[b]&&top[c]&&top[d]) return; f ? idx.push(a,b,c,a,c,d) : idx.push(a,c,b,a,d,c); };
    for (let j = 1; j < ny-1; j++) for (let k = 1; k < nz-1; k++) for (let i = 1; i < nx-1; i++) {
      const s = F[at(i,j,k)] > 0;
      if (s !== F[at(i+1,j,k)] > 0) quad(id[at(i,j-1,k-1)], id[at(i,j,k-1)], id[at(i,j,k)], id[at(i,j-1,k)], !s);
      if (s !== F[at(i,j+1,k)] > 0) quad(id[at(i-1,j,k-1)], id[at(i,j,k-1)], id[at(i,j,k)], id[at(i-1,j,k)], s);
      if (s !== F[at(i,j,k+1)] > 0) quad(id[at(i-1,j-1,k)], id[at(i,j-1,k)], id[at(i,j,k)], id[at(i-1,j,k)], !s);
    }
    yield;
    const nor = new Float32Array(nv*3), colr = new Float32Array(nv*3), T = this.theme, rock = new THREE.Color(T.rock), moss = new THREE.Color(T.moss), gl = glow(T.glow, 1.7), e = 1.5, C = new THREE.Color(), floorV = [], wallV = [];
    for (let i = 0; i < nv; i++) {
      const x = pos[i*3], y = pos[i*3+1], z = pos[i*3+2], ax = this.air(x+e,y,z)-this.air(x-e,y,z), ay = this.air(x,y+e,z)-this.air(x,y-e,z), az = this.air(x,y,z+e)-this.air(x,y,z-e), L = Math.hypot(ax,ay,az)||1;
      nor[i*3]=ax/L; nor[i*3+1]=ay/L; nor[i*3+2]=az/L; const up = ay/L, deep = smooth(-60, -150, y), v = this.noise.n(x*.045, y*.06, z*.045), b = .55 + .35*this.noise.n(x*.12, y*.12, z*.12);
      C.copy(rock).multiplyScalar(b + .35); if (up > .35) C.lerp(moss, deep * smooth(.35,.75,up) * (.7 + v*.4)); if (up < .7 && y < -28) { const a = Math.max(0, 1 - Math.abs(v)/.11); C.lerp(gl, a*a*(.5 + deep*.4)); } if (y > -50) C.lerp(this._sf ||= this.planet.C.rock.clone(), smooth(-50, -8, y)).multiplyScalar(1);
      colr[i*3]=C.r; colr[i*3+1]=C.g; colr[i*3+2]=C.b; if (y < c.y + 10) { if (up > .82) floorV.push(i); else if (y < c.y + 60) wallV.push(i); } if (!(i & 2047)) yield;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(colr, 3)); g.setIndex(idx);
    this.group.add(new THREE.Mesh(g, caveMat)); yield;
    // the little sun this place was built around
    const sun = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(T.sun).multiplyScalar(3.2) })); sun.position.set(c.x, c.y + 34, c.z); this.group.add(sun);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(60, 40).rotateX(-Math.PI/2), new THREE.MeshStandardMaterial({ color: T.glow, emissive: T.glow, emissiveIntensity: .16, transparent: true, opacity: .62, roughness: .08, metalness: .2 })); pool.position.set(l.x, this.floor + .6, l.z); this.group.add(pool);
    const pal = { wood: T.rock, leaf: T.leaf, glow: T.glow, pale: T.pale, rock: T.rock, petal: T.glow, grass: T.moss }, r = this.rng, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = v3(0,1,0), P = v3(), N = v3();
    this.species = [...new Set(T.flora)];
    for (const k of this.species) { const geo = FLORA[k](r, pal), n = Math.round((k === 'broadleaf' || k === 'mushroom' ? 70 : 110) * T.flora.filter(q => q === k).length ** .5), im = new THREE.InstancedMesh(geo, propMat, n); for (let i = 0; i < n; i++) { const wall = k === 'crystal' && r.chance(.45), q = r.pick(wall ? wallV : floorV) ?? 0; P.set(pos[q*3], pos[q*3+1], pos[q*3+2]); N.set(nor[q*3], nor[q*3+1], nor[q*3+2]); if (Math.hypot(P.x-c.x, P.z-c.z) < 14) { P.y -= 999; } else if (i % 3 === 0) this.spots.push({ k, p: this.toWorld(P.clone().addScaledVector(N, 2)) }); if (!wall) { P.x += r.r(-3,3); P.z += r.r(-3,3); N.lerp(U, .7).normalize(); } Q.setFromUnitVectors(U, N); const s = r.r(.6, k === 'mushroom' ? 2.4 : 1.6); M.compose(P, Q.multiply(new THREE.Quaternion().setFromAxisAngle(U, r.n()*6)), N.set(s,s,s)); im.setMatrixAt(i, M); } im.frustumCulled = false; this.group.add(im); yield; }
    let ry = this.floor; for (let y = c.y; y > this.floor - 12; y -= .5) if (this.air(c.x, y, c.z) < 0) { ry = y; break; }
    const ped = mesh(BUILD.pedestal(T.glow, new THREE.Color(T.rock).multiplyScalar(1.6)), buildMat); ped.position.set(c.x, ry, c.z); this.group.add(ped); this.relicPos = this.toWorld(v3(c.x, ry + 5, c.z));
    // rocks around the mouth
    const rim = new THREE.InstancedMesh(FLORA.rock(r, { rock: this.planet.pal.rock }), propMat, 22); for (let i = 0; i < 22; i++) { const a = i/22*TAU, q = 15.5 + r.r(0,3), s = r.r(.9, 2.3); P.set(Math.cos(a)*q, -.4, Math.sin(a)*q); M.compose(P, Q.setFromEuler(new THREE.Euler(r.n(), r.n()*6, r.n())), N.set(s,s,s)); rim.setMatrixAt(i, M); } rim.frustumCulled = false; rim.castShadow = true; this.group.add(rim);
  }
  step(ms) { if (this.state === 2) return; if (!this.gen) { this.gen = this.build(); this.state = 1; } const t = performance.now(); while (performance.now() - t < ms) if (this.gen.next().done) { this.state = 2; this.gen = null; break; } }
  dispose() { this.group.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); this.group.removeFromParent(); }
}

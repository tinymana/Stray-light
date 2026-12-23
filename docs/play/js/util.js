// Shared maths, seeded randomness and noise.
import * as THREE from 'three';
export const V3 = THREE.Vector3;
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
export const v3 = (x = 0, y = 0, z = 0) => new V3(x, y, z);

export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export class RNG {
  constructor(seed) { this.s = (typeof seed === 'string' ? hashStr(seed) : seed) >>> 0; }
  n() {
    let t = this.s = (this.s + 0x6D2B79F5) >>> 0;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  r(a, b) { return a + (b - a) * this.n(); }
  i(a, b) { return Math.floor(this.r(a, b + 1)); }
  pick(a) { return a[Math.floor(this.n() * a.length)]; }
  chance(p) { return this.n() < p; }
  shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.n() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  dir() { const z = this.r(-1, 1), a = this.r(0, TAU), q = Math.sqrt(1 - z * z); return v3(q * Math.cos(a), z, q * Math.sin(a)); }
}

const G = new Float32Array([1,1,0,-1,1,0,1,-1,0,-1,-1,0,1,0,1,-1,0,1,1,0,-1,-1,0,-1,0,1,1,0,-1,1,0,1,-1,0,-1,-1]);
export class Noise {
  constructor(seed) {
    const r = new RNG(seed), p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) { const j = Math.floor(r.n() * (i + 1)), t = p[i]; p[i] = p[j]; p[j] = t; }
    this.p = new Uint8Array(512); this.m = new Uint8Array(512);
    for (let i = 0; i < 512; i++) { this.p[i] = p[i & 255]; this.m[i] = (this.p[i] % 12) * 3; }
  }
  n(x, y, z) { // 3D simplex, about -1..1
    const p = this.p, m = this.m, s = (x + y + z) / 3;
    const i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s), t = (i + j + k) / 6;
    const x0 = x - i + t, y0 = y - j + t, z0 = z - k + t;
    let a, b, c, d, e, f;
    if (x0 >= y0) { if (y0 >= z0) { a=1;b=0;c=0;d=1;e=1;f=0; } else if (x0 >= z0) { a=1;b=0;c=0;d=1;e=0;f=1; } else { a=0;b=0;c=1;d=1;e=0;f=1; } }
    else { if (y0 < z0) { a=0;b=0;c=1;d=0;e=1;f=1; } else if (x0 < z0) { a=0;b=1;c=0;d=0;e=1;f=1; } else { a=0;b=1;c=0;d=1;e=1;f=0; } }
    const g = 1 / 6, x1=x0-a+g, y1=y0-b+g, z1=z0-c+g, x2=x0-d+2*g, y2=y0-e+2*g, z2=z0-f+2*g, x3=x0-.5, y3=y0-.5, z3=z0-.5;
    const I = i & 255, J = j & 255, K = k & 255;
    let r = 0, q, u;
    q = .6-x0*x0-y0*y0-z0*z0; if (q > 0) { u = m[I+p[J+p[K]]]; q *= q; r += q*q*(G[u]*x0+G[u+1]*y0+G[u+2]*z0); }
    q = .6-x1*x1-y1*y1-z1*z1; if (q > 0) { u = m[I+a+p[J+b+p[K+c]]]; q *= q; r += q*q*(G[u]*x1+G[u+1]*y1+G[u+2]*z1); }
    q = .6-x2*x2-y2*y2-z2*z2; if (q > 0) { u = m[I+d+p[J+e+p[K+f]]]; q *= q; r += q*q*(G[u]*x2+G[u+1]*y2+G[u+2]*z2); }
    q = .6-x3*x3-y3*y3-z3*z3; if (q > 0) { u = m[I+1+p[J+1+p[K+1]]]; q *= q; r += q*q*(G[u]*x3+G[u+1]*y3+G[u+2]*z3); }
    return 32 * r;
  }
  fbm(x, y, z, o) { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * this.n(x*f, y*f, z*f); a *= .5; f *= 2.03; } return s; }
  ridge(x, y, z, o) { let s = 0, a = .55, f = 1, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(this.n(x*f, y*f, z*f)); n *= n * w; s += n * a; w = clamp(n * 1.6); a *= .5; f *= 2.07; } return s; }
}

// A tangent frame standing on a planet at direction d.
export function frame(d, radius, spin = 0) {
  const y = d.clone().normalize(), ref = Math.abs(y.y) > .9 ? v3(1, 0, 0) : v3(0, 1, 0);
  const x = ref.clone().cross(y).normalize(); if (spin) x.applyAxisAngle(y, spin);
  const z = x.clone().cross(y);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  return { o: y.clone().multiplyScalar(radius), x, y, z, q, r: radius };
}
// Point at (x,z) metres across the ground from a frame, h metres up, following the curve of the world.
export function onFrame(f, x, z, h, out = v3()) {
  out.copy(f.o).addScaledVector(f.x, x).addScaledVector(f.z, z).normalize();
  return out.multiplyScalar(f.r + h);
}
const _m = new THREE.Matrix4(), _x = v3(), _z = v3();
// Quaternion with +Y = up and +Z facing fwd.
export function facing(up, fwd, out = new THREE.Quaternion()) {
  _x.crossVectors(up, fwd); if (_x.lengthSq() < 1e-8) _x.set(up.y, up.z, up.x).cross(up);
  _x.normalize(); _z.crossVectors(_x, up);
  return out.setFromRotationMatrix(_m.makeBasis(_x, up, _z));
}
// Quaternion with +Z exactly along dir, +Y as close to up as possible.
export function aimQ(dir, up, out = new THREE.Quaternion()) {
  _z.copy(dir).normalize(); _x.crossVectors(up, _z); if (_x.lengthSq() < 1e-6) _x.set(_z.y, _z.z, _z.x).cross(_z);
  _x.normalize(); return out.setFromRotationMatrix(_m.makeBasis(_x, v3().crossVectors(_z, _x), _z));
}

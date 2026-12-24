import * as T from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.min.js';
export { T };
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const easeIO = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
export const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const V = (x = 0, y = 0, z = 0) => Array.isArray(x) ? new T.Vector3(...x) : new T.Vector3(x, y, z);
export function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
// 上から下へ色が変わる背景
export const backdrop = (a, b, c) => canvasTex(64, 256, (g, w, h) => { const l = g.createRadialGradient(w / 2, h * .42, 4, w / 2, h * .42, h * .75); l.addColorStop(0, a); l.addColorStop(.55, b); l.addColorStop(1, c); g.fillStyle = l; g.fillRect(0, 0, w, h); });
let env = null; export const getEnv = () => env;
export function makeEnv(r) {
  const s = new T.Scene(); s.background = new T.Color('#8f8a96');
  const b = (c, i, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  b('#ffffff', 5, 6, 5, 0, 8, 2); b('#ffffff', 2.6, 3, 7, -8, 3, 4); b('#ffe9d6', 1.8, 3, 7, 8, 2, 3); b('#4d4658', 1, 20, 20, 0, -7, 0);
  const p = new T.PMREMGenerator(r); env = p.fromScene(s, .03).texture;
}
// 折れ線の上の位置（長さで等間隔）
export class Path {
  constructor(p) { this.p = p.map(q => q.isVector3 ? q : V(q)); this.d = [0]; for (let i = 1; i < p.length; i++) this.d.push(this.d[i - 1] + this.p[i].distanceTo(this.p[i - 1])); this.len = this.d[p.length - 1]; }
  at(u, o = V()) { const x = clamp(u, 0, 1) * this.len; let a = 0, b = this.d.length - 1; while (b - a > 1) { const m = a + b >> 1; this.d[m] <= x ? a = m : b = m; } return o.lerpVectors(this.p[a], this.p[b], (x - this.d[a]) / (this.d[b] - this.d[a] || 1)); }
  dir(u, o = V()) { const e = .004; return o.subVectors(this.at(u + e), this.at(u - e)).normalize(); }
}
// 場面の共通部品
export class World {
  constructor(fov = 30) { this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(fov, 1, .05, 200); this.scene.environment = env; this.w = this.h = 1; this.t = 0; }
  prepare(w, h) { this.w = w; this.h = h; this.cam.aspect = w / h; this.place(w, h); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); }
  update() { return false; } place() { } drag() { } pinch() { } back() { }
  px(p) { const v = p.clone().project(this.cam); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h, v.z]; }
}

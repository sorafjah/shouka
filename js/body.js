// 体の世界：本物の臓器の形（BodyParts3D）と、食べ物の通り道
import { T, V, clamp, lerp, damp, smooth, Path, World, backdrop, canvasTex, getEnv } from './util.js?v=20261225a';
import { R, FOODPIC, UI } from './text.js?v=20261225a'; import { Labels } from './labels.js?v=20261225a';
// 食べ物が通る臓器（pass）と、通らずに消化液を出す臓器。色は模式的
export const ORG = {
  mouth: { n: '口', pass: 1, g: ['mouth'], c: '#e88a86' }, sal: { n: 'だ液せん', pass: 0, g: ['sal', 'sald'], c: '#8ec6d8' }, eso: { n: '食道', pass: 1, g: ['eso'], c: '#e39a8c' }, sto: { n: '胃', pass: 1, g: ['sto'], c: '#e5788a' },
  liv: { n: '肝臓', pass: 0, g: ['liv'], c: '#8d3a34' }, gal: { n: '胆のう', pass: 0, g: ['gal', 'duct'], c: '#7ba23c' }, pan: { n: 'すい臓', pass: 0, g: ['pan'], c: '#ecc45c' },
  small: { n: '小腸', pass: 1, g: ['duo', 'small'], c: '#f2a77e' }, large: { n: '大腸', pass: 1, g: ['col', 'app', 'rec'], c: '#c88496' }, anus: { n: '肛門', pass: 1, g: ['ring'], c: '#a85a6e' },
};
export const PASS = ['mouth', 'eso', 'sto', 'small', 'large', 'anus'], GLAND = ['sal', 'liv', 'gal', 'pan'];
const OUT = { liv: [-2.1, .75, .5], sto: [1.75, .75, .6], gal: [-1.9, -.1, .9], pan: [1.95, -.1, .5], large: [0, -.5, -.6], small: [0, -.62, 1.1], eso: [0, .3, 0], sal: [0, 0, 0], mouth: [0, 0, 0], anus: [0, -.5, -.6] };
const SIDE = { mouth: 1, sal: -1, eso: -1, sto: 1, liv: -1, gal: -1, pan: 1, small: -1, large: 1, anus: 1 };
const VIEW = { full: [V(0, 1.12, .3), 2.7, 4.75], belly: [V(0, -.85, .4), 1.75, 2.55], head: [V(0, 3.75, .5), 1.4, 1.75], up: [V(0, .35, .4), 1.9, 2.1], out: [V(0, .55, .4), 3.6, 4.4] };

export class BodyWorld extends World {
  constructor(buf, host) {
    super(26); this.scene.background = backdrop('#4a5f86', '#26395c', '#121d36'); this.scene.environmentIntensity = .62;
    const L = new T.DirectionalLight('#fff3e6', 1.9); L.position.set(-3, 6, 8); const L2 = new T.DirectionalLight('#9fc4ff', 1.1); L2.position.set(5, 1, -5); this.scene.add(L, L2);
    this.yaw = 0; this.pitch = .04; this.zoom = 1; this.fit = VIEW.full.slice(); this.goal = VIEW.full; this.ex = this.exT = 0; this.P = {}; this.parse(buf); this.lab = new Labels(host);
    this.food = null; this.foodU = 0; this.route = 0; this.routeT = 0; this.drops = []; this.show(); this.makeRoute();
  }
  parse(buf) {
    const n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = 4 + n; const G = {};
    for (const [k, [p, i]] of Object.entries(H.g)) { const a = new Int16Array(buf, o + p[0], p[1]), f = new Float32Array(a.length); for (let j = 0; j < a.length; j++) f[j] = a[j] / 4000; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(f, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(buf, o + i[0], i[1]), 1)); g.computeVertexNormals(); g.computeBoundingBox(); G[k] = g; }
    const re = H.l.rec, end = V(re[re.length - 1]); G.ring = new T.TorusGeometry(.13, .06, 10, 24); G.ring.rotateX(Math.PI / 2 - .25); G.ring.translate(end.x, end.y, end.z); G.ring.computeBoundingBox();
    this.G = G; this.lines = H.l;
    // 口の奥から食道へ、色をなめらかにつなぐ
    { const g = G.mouth, p = g.attributes.position, a = new T.Color(ORG.mouth.c), e = new T.Color(ORG.eso.c), y0 = V(H.l.eso[0]).y, C = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (y0 + .75 - p.getY(i)) / .7)); C.set([1 + (e.r / a.r - 1) * t, 1 + (e.g / a.g - 1) * t, 1 + (e.b / a.b - 1) * t], i * 3); } g.setAttribute('color', new T.BufferAttribute(C, 3)); }
    // 臓器
    for (const [k, d] of Object.entries(ORG)) {
      const grp = new T.Group(), m = new T.MeshPhysicalMaterial({ vertexColors: k === 'mouth', color: d.c, roughness: .42, clearcoat: .35, clearcoatRoughness: .35, transparent: true, emissive: d.c, emissiveIntensity: .1 }), hull = new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, uniforms: { w: { value: 0 }, c: { value: new T.Color('#fff2a8') } }, vertexShader: 'uniform float w; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); p.xyz+=normalize(normalMatrix*normal)*w*-p.z*.0062; gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform vec3 c; uniform float w; void main(){ gl_FragColor=vec4(c,min(1.,w)); }' });
      const ms = d.g.map(q => { const o = new T.Mesh(G[q], q === 'duct' ? m.clone() : m); if (q === 'duct') { o.material.color.set('#93b04a'); } o.userData.k = k; grp.add(o); const e = new T.Mesh(G[q], hull); e.renderOrder = -1; grp.add(e); return o; });
      this.scene.add(grp); this.P[k] = { k, grp, m, ms, hull, op: 1, opT: 1, hi: 0, hiT: 0 };
    }
    // 皮ふ（ガラスのように透ける）
    const sk = side => new T.ShaderMaterial({ transparent: true, depthWrite: false, side, uniforms: { a: { value: 1 } }, vertexShader: 'varying vec3 n,v; varying float y; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=p.xyz; y=position.y; gl_Position=projectionMatrix*p; }', fragmentShader: `uniform float a; varying vec3 n,v; varying float y; void main(){ vec3 N=normalize(n),E=normalize(-v); float d=abs(dot(N,E)),f=pow(1.-d,2.1); vec3 L=normalize(vec3(-.4,.7,.6)); float s=pow(max(0.,dot(reflect(-L,N),E)),28.); gl_FragColor=vec4(mix(vec3(.62,.78,1.),vec3(.93,.97,1.),f)+s*.3,(${side === T.BackSide ? '.02+f*.16' : '.045+f*.6+s*.16'})*a*smoothstep(-3.36,-2.75,y)); #include <colorspace_fragment>\n }`.replace('; #include', ';\n#include') });
    this.skin = [T.BackSide, T.FrontSide].map((s, i) => { const o = new T.Mesh(G.skin, sk(s)); o.renderOrder = i ? 20 : -5; this.scene.add(o); return o; });
    // 食べ物の道。臓器ごとの範囲も覚えておく
    const seg = [['mouth', H.l.mouth.slice(0, 27)], ['eso', [...H.l.mouth.slice(26), ...H.l.eso]], ['sto', H.l.sto], ['duo', H.l.duo], ['small', H.l.small], ['large', [...H.l.col, ...H.l.rec]]], all = []; this.rng = {}; const at = []; for (const [k, p] of seg) { const a = all.length; for (const q of p) { const v = V(q); if (!all.length || all[all.length - 1].distanceTo(v) > .004) all.push(v); } at.push([k, a ? a - 1 : 0, all.length - 1]); }
    this.path = new Path(all); for (const [k, a, b] of at) this.rng[k] = [this.path.d[a] / this.path.len, this.path.d[b] / this.path.len]; this.rng.anus = [1, 1]; this.rng.smallAll = [this.rng.duo[0], this.rng.small[1]];
    // 名前の線の先
    this.anc = { mouth: V(0, 3.86, .95), sal: V(.55, 3.95, .2), eso: V(.02, 2.2, .05), sto: V(.75, .5, .85), liv: V(-.72, .55, .85), gal: V(-.6, -.18, .76), pan: V(-.2, -.2, .5), small: V(.1, -1.35, .8), large: V(.88, -.9, .2), anus: end.clone() };
  }
  makeRoute() {
    const c = new T.CatmullRomCurve3(this.path.p.filter((_, i) => i % 2 === 0 || i > this.path.p.length - 3)); this.tubeN = 900; const g = new T.TubeGeometry(c, this.tubeN, .034, 6); this.tube = new T.Mesh(g, new T.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: .75, depthTest: false, depthWrite: false })); this.tube.renderOrder = 10; this.scene.add(this.tube);
    const a = new T.ConeGeometry(.085, .19, 8); a.rotateX(Math.PI / 2); this.arN = 58; this.ar = new T.InstancedMesh(a, new T.MeshBasicMaterial({ color: '#ffb703', depthTest: false, transparent: true }), this.arN); this.ar.renderOrder = 11; this.ar.frustumCulled = false; this.scene.add(this.ar);
    this.mk = new T.Sprite(new T.SpriteMaterial({ depthTest: false, transparent: true })); this.mk.renderOrder = 14; this.mk.visible = false; this.scene.add(this.mk);
    this.dropM = new T.InstancedMesh(new T.SphereGeometry(.062, 10, 8), new T.MeshBasicMaterial({ depthTest: false, transparent: true }), 120); this.dropM.renderOrder = 13; this.dropM.count = 0; this.dropM.frustumCulled = false; this.scene.add(this.dropM);
    const s = [V(.02, .5, .6), V(.5, -.0, .75)], q = this.path, duo = q.at(lerp(...this.rng.duo, .42)); this.flow = {
      sal: [[V(.52, 4.0, .2), V(.4, 4.02, .45), V(.12, 3.86, .72)], [V(-.52, 4.0, .2), V(-.4, 4.02, .45), V(-.12, 3.86, .72)], [V(.3, 3.6, .45), V(.12, 3.74, .7)], [V(-.3, 3.6, .45), V(-.12, 3.74, .7)]], sto: [[V(1.05, .55, .5), V(.5, .3, .6)], [V(.75, .95, .3), V(.4, .5, .5)], [V(.6, -.12, .85), V(.45, .2, .7)], [V(.05, .25, .75), V(.4, .3, .65)]],
      bile1: [[V(-.65, .55, .5), V(-.22, .38, .32), V(-.31, .15, .22), V(-.48, .1, .42), V(-.56, .0, .6)]], bile2: [[V(-.56, .0, .6), V(-.48, .15, .42), V(-.31, .12, .22), V(-.37, -.2, .24), duo]], pan: [[V(.55, .02, .4), V(.2, -.12, .42), V(-.2, -.38, .4), duo]],
      small: [.15, .3, .45, .6, .75, .9].map(u => { const p = q.at(lerp(...this.rng.small, u)); return [p.clone().add(V(0, .1, .06)), p]; }),
    }; for (const k in this.flow) this.flow[k] = this.flow[k].map(p => new Path(p));
  }
  /* o: { hi:[光らせる臓器], ghost:[うすくする臓器], only:[これだけ見せる], route:0〜1, food:'rice'など, u:位置, flow:[[どこから,色],…], ex:ひろげる, skin, labels } */
  show(o = {}, now = false) {
    this.o = o; const hi = new Set(o.hi || []), gh = new Set(o.ghost || []), only = o.only && new Set(o.only); for (const [k, p] of Object.entries(this.P)) { p.hiT = hi.has(k) ? 1 : 0; p.opT = only && !only.has(k) ? .07 : gh.has(k) ? .16 : 1; if (now) { p.op = p.opT; p.hi = p.hiT; } }
    this.routeT = o.route ?? 0; if (now || o.route == null) this.route = this.routeT; this.food = o.food || null; if (o.u != null) this.foodU = o.u; this.drops = (o.flow || []).map(([k, c]) => ({ P: this.flow[k], c: new T.Color(c) })); this.exT = o.ex || 0; if (now) this.ex = this.exT; this.skinT = o.skin ?? 1; if (now) this.skinA = this.skinT; this.setLabels(o.labels || []);
  }
  look(k, now = false, yaw, pitch) { this.goal = VIEW[k]; if (yaw != null) this.yawT = yaw; if (pitch != null) this.pitchT = pitch; if (now) { this.fit = this.goal.slice(); this.fit[0] = this.goal[0].clone(); this.zoom = 1; if (yaw != null) this.yaw = yaw; if (pitch != null) this.pitch = pitch; this.yawT = this.pitchT = null; } this.key = k; this.home = [yaw ?? 0, pitch ?? .04]; }
  back() { this.zoom = 1; [this.yawT, this.pitchT] = this.home || [0, .04]; }
  u(k, x) { const r = this.rng[k]; return lerp(r[0], r[1], x); }
  update(dt) {
    this.t += dt; const g = this.goal; if (!this.fit[0].isVector3 || this.fit[0] === g[0]) this.fit = [g[0].clone(), g[1], g[2]]; this.fit[0].lerp(g[0], 1 - Math.exp(-4 * dt)); this.fit[1] = damp(this.fit[1], g[1], 4, dt); this.fit[2] = damp(this.fit[2], g[2], 4, dt); if (this.yawT != null) { this.yaw = damp(this.yaw, this.yawT, 4, dt); this.pitch = damp(this.pitch, this.pitchT ?? this.pitch, 4, dt); if (Math.abs(this.yaw - this.yawT) < .002) this.yawT = null; } if (this.spin) this.yaw = Math.sin(this.t * .35) * .55;
    this.ex = damp(this.ex, this.exT, 7, dt); this.route = this.routeT > this.route ? Math.min(this.routeT, this.route + dt * .2) : this.routeT; this.skinA = damp(this.skinA ?? 1, this.skinT ?? 1, 5, dt);
    for (const p of Object.values(this.P)) { p.op = damp(p.op, p.opT, 6, dt); p.hi = damp(p.hi, p.hiT, 8, dt); } this.pose(); return true;
  }
  pose() {
    for (const [k, p] of Object.entries(this.P)) { const w = p.hi * (.86 + .14 * Math.sin(this.t * 4)); for (const o of p.ms) { o.material.opacity = p.op; o.material.depthWrite = p.op > .5; o.material.emissiveIntensity = .1 + w * .42; o.renderOrder = p.op > .5 ? 0 : 5; } p.hull.uniforms.w.value = w; p.hull.visible = p.hi > .02; p.grp.position.set(...OUT[k]).multiplyScalar(this.ex); if (p.hi > .02 && k === 'sto') p.grp.scale.setScalar(1); }
    for (const s of this.skin) { s.material.uniforms.a.value = this.skinA ?? 1; s.visible = (this.skinA ?? 1) > .02; }
    const r = this.ex > .02 ? 0 : this.route; this.tube.visible = r > 0; this.tube.geometry.setDrawRange(0, Math.floor(this.tubeN * r) * 36); this.ar.visible = r > 0; const M = new T.Matrix4(), q = new T.Quaternion(), z = V(0, 0, 1), p = V(), s = V(); for (let i = 0; i < this.arN; i++) { const u = ((i + this.t * .55) % this.arN) / this.arN, k = u < r ? smooth(0, .01, u) * smooth(0, .015, r - u) : 0; this.path.at(u, p); q.setFromUnitVectors(z, this.path.dir(u)); this.ar.setMatrixAt(i, M.compose(p, q, s.setScalar(k))); } this.ar.instanceMatrix.needsUpdate = true;
    this.mk.visible = !!this.food; if (this.food) { const f = this.foodU > this.rng.small[1] + .003 ? 'rest' : this.food; if (this.mk.userData.f !== f) { this.mk.userData.f = f; this.mk.material.map = foodTex(f); this.mk.material.needsUpdate = true; } this.path.at(this.foodU, this.mk.position); const e = .62 * (this.fit[2] / 4.75 * .6 + .4) * (1 + .05 * Math.sin(this.t * 5)); this.mk.scale.set(e, e, 1); }
    let n = 0; const one = V(1, 1, 1); q.identity(); for (const d of this.drops) for (const a of d.P) { const c = Math.max(2, Math.round(a.len / .22)); for (let i = 0; i < c && n < 120; i++) { const u = (i / c + this.t * .42 / a.len) % 1; a.at(u, p); this.dropM.setMatrixAt(n, M.compose(p, q, s.copy(one).multiplyScalar(Math.sin(Math.PI * clamp(u, .04, .96)) * .5 + .6))); this.dropM.setColorAt(n++, d.c); } } this.dropM.count = n; this.dropM.instanceMatrix.needsUpdate = true; if (this.dropM.instanceColor) this.dropM.instanceColor.needsUpdate = true;
  }
  place(w, h) { const t = Math.tan(this.cam.fov * Math.PI / 360), f = this.fit, a = w / h, lab = this.lab.L.length ? (w > 560 ? 1.0 : .86) : 1, D = Math.max(f[2] / t, f[1] / (t * a) * lab) / this.zoom, cp = Math.cos(this.pitch); this.cam.position.set(D * cp * Math.sin(this.yaw), D * Math.sin(this.pitch), D * cp * Math.cos(this.yaw)).add(f[0]); this.cam.lookAt(f[0]); this.cam.near = D * .2; this.cam.far = D * 3; }
  prepare(w, h) { super.prepare(w, h); this.lab.lay(this); }
  drag(dx, dy) { this.yawT = this.pitchT = null; this.yaw -= dx * .0085; this.pitch = clamp(this.pitch + dy * .006, -.5, .9); }
  pinch(k) { this.zoom = clamp(this.zoom * k, .8, 3); }
  // さわった臓器（うすい臓器は通りぬける）
  hit(x, y) { const r = this.ray || (this.ray = new T.Raycaster()); r.setFromCamera(new T.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.cam); const L = Object.values(this.P).filter(p => p.opT > .5).flatMap(p => p.ms), h = r.intersectObjects(L, false)[0]; if (h) return h.object.userData.k; let b = null, d = 34; for (const k in this.anc) { if (this.P[k].opT < .5) continue; const [u, v] = this.px(this.at(k)), e = Math.hypot(u - x, v - y); if (e < d) { d = e; b = k; } } return b; }
  at(k) { return this.anc[k].clone().add(V(OUT[k]).multiplyScalar(this.ex)); }
  // ── 名前の札：左右にならべて、線でつなぐ ──
  setLabels(L) {
    this.lab.set(L.map(l => { const o = typeof l === 'string' ? { k: l } : l, d = ORG[o.k]; return { k: o.k, cls: (o.q ? 'q' : d.pass ? 'ps' : 'gl') + (o.on ? ' on' : ''), html: o.q ? '？' : `${o.mark === false ? '' : d.pass ? UI.pass : UI.drop}<span>${R(o.t || d.n)}</span>${o.x || ''}`, side: SIDE[o.k], pos: () => o.k === 'sal' ? V(-.55, 3.95, .2) : this.at(o.k) }; }));
  }
}
const FT = {}; function foodTex(k) { return FT[k] || (FT[k] = canvasTex(160, 160, (g, w) => { g.beginPath(); g.arc(80, 80, 74, 0, 7); g.fillStyle = '#fffdf4'; g.fill(); g.lineWidth = 10; g.strokeStyle = '#c2410c'; g.stroke(); FOODPIC[k](g, 80, 80, 1); })); }
export { foodTex };

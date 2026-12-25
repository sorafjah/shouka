// 2Dの場面を動かす：消化液が出て、養分がちがう物に変わる
import { clamp, easeIO, lerp } from './util.js?v=20261225a'; import { R } from './text.js?v=20261225a'; import { TOK, SCENE, DUCT, STAR, DROPPER, VILX } from './art.js?v=20261225a'; import { JUICE, EFFECT, NEXT } from './mol.js?v=20261225a'; import { play } from './sfx.js?v=20261225a';
const NS = 'http://www.w3.org/2000/svg', el = (p, t, h = '') => { const e = document.createElementNS(NS, t); e.innerHTML = h; p && p.append(e); return e; };
// 段階ごとのならべ方：[絵, x, y, 大きさ]／名札 [ことば, x, y]
const grid = (k, L, s = 1) => L.map(([x, y]) => [k, x, y, s]), five = [[-150, -52], [-52, 34], [36, -62], [126, 30], [196, -70]], ten = [[-168, -46], [-84, -46], [0, -46], [84, -46], [168, -46], [-168, 26], [-84, 26], [0, 26], [84, 26], [168, 26]];
const LAY = {
  rice: [[grid('den', [[0, 0]]), [['デンプン', 0, 112]]], [[['den', -84, 0, .68], ...grid('mal', [[52, -58], [150, -30], [88, 34]])], [['デンプン', -98, 80], ['麦芽糖など', 104, 72]]], [grid('mal', five, 1.08), [['麦芽糖など', 20, 82]]], [grid('glu', ten, 1.15), [['ブドウ糖', 0, 74]]]],
  meat: [[grid('pro', [[0, 0]]), [['タンパク質', 0, 116]]], [[['pro', -84, 0, .68], ...grid('mid', [[52, -58], [150, -30], [88, 38]])], [['タンパク質', -118, 82], ['分解のとちゅう', 134, 88]]], [grid('mid', five, 1.08), [['分解のとちゅう', 20, 90]]], [grid('ami', ten, 1.2), [['アミノ酸', 0, 74]]]],
  oil: [[grid('fat', [[0, 0]]), [['脂肪', 0, 112]]], [grid('fas', [[-156, -30], [-52, 26], [52, -40], [156, 16]], 1.12), [['小さな脂肪の粒', 0, 86]]], null, [[...grid('fa', [[-190, -62], [-104, -62], [-190, -22], [-104, -22], [-190, 18], [-104, 18], [-190, 58], [-104, 58]]), ...grid('mg', [[92, -46], [176, -46], [92, 18], [176, 18]], 1.15)], [['脂肪酸', -147, 86], ['モノグリセリド', 134, 86]]], [[['fat', -108, 0, .74], ...grid('fa', [[50, -58], [138, -58], [50, -18], [138, -18]]), ...grid('mg', [[60, 34], [134, 34]])], [['脂肪', -108, 88], ['脂肪酸とモノグリセリド', 104, 70]]]],
};
const along = (L, u) => { let t = 0; const d = L.slice(1).map((p, i) => Math.hypot(p[0] - L[i][0], p[1] - L[i][1])); for (const x of d) t += x; let s = u * t; for (let i = 0; i < d.length; i++) { if (s <= d[i] || i === d.length - 1) { const k = clamp(s / d[i], 0, 1); return [lerp(L[i][0], L[i + 1][0], k), lerp(L[i][1], L[i + 1][1], k)]; } s -= d[i]; } };

export class Ill {
  constructor(host) {
    this.flat = true; const b = this.el = document.createElement('div'); b.id = 'ill'; host.prepend(b); this.svg = el(b, 'svg'); this.svg.setAttribute('viewBox', '-360 -260 720 520');
    for (const k of ['bg', 'jawL', 'its', 'flo', 'dr', 'fx', 'jawU', 'tip']) this[k] = el(this.svg, 'g'); this.tip.innerHTML = DROPPER; this.tx = document.createElement('div'); b.append(this.tx); this.I = []; this.D = []; this.F = []; this.L = []; this.t = 0; this.w = this.h = 0;
    for (let i = 0; i < 16; i++) this.D.push({ e: el(this.dr, 'g', `<circle r="19" stroke="#3a1420" stroke-width="4"/><path d="${STAR}" fill="#fff" stroke="#3a1420" stroke-width="2.200" transform="scale(1.250)"/>`), on: 0 }); this.scene('mouth');
  }
  // ── 場面をつくる ──
  scene(k, f = null, st = 0) {
    const s = this.S = SCENE[k]; if (this.k !== k) { this.k = k; this.bg.innerHTML = s.bg; this.jawU.innerHTML = s.up || ''; this.jawL.innerHTML = s.lo || ''; } this.f = f; this.st = st; this.stop(); this.F = []; this.flo.innerHTML = ''; this.fx.innerHTML = ''; this.B = null; this.chew = 0; this.I.forEach(o => o.e.remove()); this.I = []; this.names = []; this.tip.setAttribute('visibility', 'hidden'); this.tint(null);
    if (f && k !== 'villi') this.put(f, st, true); if (k === 'large') { this.I.push(this.item(['rest', 0, 0, 1], 1)); this.water(); this.names = [['残った物', 0, 118]]; } this.label();
  }
  item([k, x, y, s], now, ox = 0, oy = 0) { return { k, x: now ? x : ox, y: now ? y : oy, tx: x, ty: y, s: now ? s : .05, sT: s, v: 0, ph: Math.random() * 6, e: el(this.its, 'g', TOK[k][1]) }; }
  put(f, st, now) { const [L, N] = LAY[f][st]; if (!now) for (const o of this.I) { o.out = 1; o.sT = 0; } for (const q of L) { const src = !now && this.I.filter(o => o.out); const o = this.item(q, now, 0, 0); if (src && src.length) { const n = src.reduce((a, b) => Math.hypot(a.x - q[1], a.y - q[2]) < Math.hypot(b.x - q[1], b.y - q[2]) ? a : b); if (n.k === q[0] && !n.used) { n.used = 1; n.out = 0; n.sT = q[3]; n.tx = q[1]; n.ty = q[2]; o.e.remove(); continue; } o.x = n.x + (q[1] - n.x) * .2; o.y = n.y + (q[2] - n.y) * .2; } this.I.push(o); } for (const o of this.I) o.used = 0; this.st = st; this.names = N; this.label(); }
  // 名札（場面の名前と、養分の名前）
  label() { const c = this.S.c, s = this.S.s, L = [...(this.S.tags || []).map(([t, x, y]) => [t, x, y, 'org']), ...this.names.map(([t, x, y]) => [t, c[0] + x * s, c[1] + y * s, ''])], key = JSON.stringify(L); if (key === this.key) return; this.key = key; this.tx.innerHTML = L.map(q => `<span class="nm ${q[3]}">${R(q[0])}</span>`).join(''); this.L = L; this.w = 0; }
  extra(L) { this.names = L; this.label(); }
  tint(c) { const l = this.bg.querySelector('.liq'); if (l) l.setAttribute('fill', c || '#bfe8f2'); }
  // ── 柔毛：養分が入っていく ──
  absorb(kinds) {
    this.scene('villi'); const G = kinds.flatMap(f => f === 'oil' ? ['oil', 'oil'] : [f]); if (kinds.length) for (let i = 0; i < 9; i++) { const f = G[i % G.length], x = VILX[(i * 2 + (i / 3 | 0)) % 3], sd = i % 2 ? 1 : -1, a = el(this.flo, 'g', f === 'oil' ? `<g transform="translate(0 -17) scale(.8)">${TOK.fa[1]}</g><g transform="translate(0 15) scale(.8)">${TOK.mg[1]}</g>` : TOK[f === 'rice' ? 'glu' : 'ami'][1]), b = f === 'oil' ? el(this.flo, 'g', TOK.fas[1]) : null, v = f === 'oil' ? x : x + sd * 47, y = -20 + (i * 53 % 120); this.F.push({ a, b, u: i / 9, P: [[x + sd * 131, -420], [x + sd * 131, y], [v, y], [v, f === 'oil' ? 312 : 268], [v + 460, f === 'oil' ? 312 : 268]] }); const o = this.F[this.F.length - 1], ln = o.P.slice(1).map((p, k) => Math.hypot(p[0] - o.P[k][0], p[1] - o.P[k][1])); o.in = (ln[0] + ln[1]) / ln.reduce((p, q) => p + q); }
    this.names = [['柔毛', -262, -188], ['毛細血管', 262, 150], ['リンパ管', 0, 196]]; this.label();
  }
  water() { for (let i = 0; i < 12; i++) { const a = el(this.flo, 'g', TOK.wat[1]), x = -300 + i * 55, s = i % 2 ? 1 : -1; this.F.push({ a, u: (i * 5 % 12) / 12, P: [[x * .6, s * 40], [x, s * 150], [x + 6, s * 320]], sp: .2 }); } }
  // ── 消化液を出す。終わったら約束をはたす ──
  juice(j) {
    this.stop(); const J = JUICE[j], e = EFFECT[this.f][j], S = this.S, duct = this.k === 'duo' && DUCT[j], n = e === 'help' ? 16 : 12, [cx, cy] = S.c; play('juice'); this.B = { j, e, t: 0, done: 0, hit: 0, n };
    this.D.forEach((d, i) => { d.on = i < n ? 1 : 0; if (!d.on) return; const a = i / n * Math.PI * 2 + .3, src = duct || [S.from[i % S.from.length]], r = (this.st ? 178 : 128) * S.s; d.P = [...src, [cx + Math.cos(a) * r * (this.st ? 1.25 : 1), cy + Math.sin(a) * r * (this.st ? .55 : 1)]]; d.a = a; d.dl = (duct ? .11 : .07) * i; d.e.querySelector('circle').setAttribute('fill', J.c); d.e.querySelector('path').setAttribute('visibility', J.e ? 'inherit' : 'hidden'); });
    if (this.k === 'lab') { this.tip.setAttribute('visibility', 'visible'); this.tip.querySelector('.ink').setAttribute('fill', J.c); } return new Promise(r => { this.res = r; });
  }
  stop() { this.B = null; this.res = null; for (const d of this.D) { d.on = 0; d.e.setAttribute('visibility', 'hidden'); } this.tip.setAttribute('visibility', 'hidden'); }
  burst() { const [x, y] = this.S.c; this.fx.innerHTML = `<g transform="translate(${x} ${y})"><circle r="70" fill="#fff"/>${[...Array(12).keys()].map(i => `<path d="M0-120V-${i % 2 ? 176 : 205}" transform="rotate(${i * 30})" stroke="#fff" stroke-width="13" stroke-linecap="round"/>`).join('')}</g>`; this.bt = 0; }
  update(dt) {
    this.t += dt; const t = this.t, B = this.B, [cx, cy] = this.S.c, sc = this.S.s, q = 1 - Math.exp(-5 * dt); let shake = 0;
    if (B) {
      B.t += dt; const T1 = 1.15 + B.n * (this.k === 'duo' ? .11 : .07), T2 = T1 + 1, end = T2 + (B.e === 'no' ? 1 : 1.5); if (B.t > T1 && B.t < T2 && B.e !== 'no') shake = (B.t - T1) / (T2 - T1);
      if (!B.hit && B.t > T2 - (B.e === 'no' ? .9 : 0)) { B.hit = B.t; if (B.e === 'no') play('tink'); else { play(B.e === 'help' ? 'split' : 'pop'); this.burst(); this.put(this.f, NEXT(this.f, B.j, this.st)); } if (this.k === 'lab') this.tint({ saliva: '#c5ecfb', gastric: '#fbd8e6', bile: '#dbe8a8', pancreas: '#ded1fb', wall: '#ffdcc2' }[B.j]); }
      for (const d of this.D) if (d.on) { const x = clamp((B.t - d.dl) / 1.15, 0, 1); let p = along(d.P, easeIO(x)), op = x > 0 ? 1 : 0, s = 1; if (B.hit) { const y = B.t - B.hit; if (B.e === 'no') { const k = Math.min(1, y * 1.3); p = [p[0] + Math.cos(d.a) * 70 * k, p[1] + Math.sin(d.a) * 60 * k]; op = 1 - k * .75; } else { s = Math.max(0, 1 - y * (B.e === 'help' ? .7 : 1.6)); } } else if (x >= 1) { const k = Math.sin((B.t * 5 + d.a * 3)) * 7 + shake * 20; p = [p[0] - Math.cos(d.a) * k, p[1] - Math.sin(d.a) * k]; }
        d.e.setAttribute('visibility', op * s > .02 ? 'visible' : 'hidden'); d.e.setAttribute('transform', `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(${s.toFixed(2)}) rotate(${(Math.sin(t * 2 + d.a) * 14).toFixed(1)})`); d.e.setAttribute('opacity', op.toFixed(2)); }
      if (this.k === 'lab') { const k = B.t < .5 ? easeIO(B.t / .5) : B.t > 1.9 ? easeIO(clamp(1 - (B.t - 1.9) / .5, 0, 1)) : 1; this.tip.setAttribute('transform', `translate(0 ${lerp(-360, -118, k).toFixed(1)}) scale(.8)`); }
      if (!B.done && B.t > end) { B.done = 1; const r = this.res; this.res = null; if (B.e !== 'no') this.D.forEach(d => { d.on = 0; d.e.setAttribute('visibility', 'hidden'); }); r && r(); }
    }
    const ch = this.chew ? Math.max(0, Math.sin(t * 6)) * 26 : 0; if (this.S.up) { this.jawU.setAttribute('transform', `translate(0 ${ch.toFixed(1)})`); this.jawL.setAttribute('transform', `translate(0 ${(-ch).toFixed(1)})`); if (this.chew && ch > 24) play('bite'); }
    this.I = this.I.filter(o => { o.x += (o.tx - o.x) * q; o.y += (o.ty - o.y) * q; o.v += ((o.sT - o.s) * 130 - o.v * 15) * dt; o.s = Math.max(0, o.s + o.v * dt); if (o.out && o.s < .06) { o.e.remove(); return false; } const j = shake * Math.sin(t * 34 + o.ph) * 5, sq = ch / 26 * .1 + shake * Math.sin(t * 17) * .05; o.e.setAttribute('transform', `translate(${(cx + (o.x + Math.cos(t * .9 + o.ph) * 4) * sc + j).toFixed(1)} ${(cy + (o.y + Math.sin(t * 1.2 + o.ph) * 5) * sc).toFixed(1)}) scale(${(o.s * sc * (1 + sq)).toFixed(3)} ${(o.s * sc * (1 - sq)).toFixed(3)}) rotate(${(Math.sin(t * .8 + o.ph) * 5).toFixed(1)})`); return true; });
    for (const f of this.F) { f.u += dt * (f.sp || .12); if (f.u > 1) f.u -= 1; const p = along(f.P, f.u), inn = f.b && f.u > f.in, k = f.sp ? Math.min(1, f.u * 6, (1 - f.u) * 4) : 1, tr = `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(${(f.sp ? k : inn ? .42 : .82).toFixed(2)})`; f.a.setAttribute('transform', tr); f.a.setAttribute('visibility', inn ? 'hidden' : 'visible'); if (f.b) { f.b.setAttribute('transform', tr); f.b.setAttribute('visibility', inn ? 'visible' : 'hidden'); } }
    if (this.bt != null) { this.bt += dt; const k = this.bt / .5; if (k >= 1) { this.fx.innerHTML = ''; this.bt = null; } else { const g = this.fx.firstChild; if (g) { g.setAttribute('transform', `translate(${cx} ${cy}) scale(${((.5 + k * .8) * sc).toFixed(2)})`); g.setAttribute('opacity', (1 - k * k).toFixed(2)); } } }
    return true;
  }
  prepare(w, h) { if (this.w === w && this.h === h) return; this.w = w; this.h = h; const z = { villi: .88, duo: .92 }[this.k] || 1, k = Math.min(w / 720, h / 520) * z, dy = z < .9 ? 36 : z < 1 ? 21 : 0; this.svg.setAttribute('viewBox', `${-360 / z} ${dy - 260 / z} ${720 / z} ${520 / z}`); [...this.tx.children].forEach((e, i) => { const q = this.L[i]; e.style.left = (w / 2 + q[1] * k).toFixed(1) + 'px'; e.style.top = (h / 2 + (q[2] - dy) * k).toFixed(1) + 'px'; }); }
  drag() { } pinch() { } back() { }
  // カード用の絵
  shot(fn, sec = 0, box = [-300, -200, 600, 400]) { fn(this); for (let i = 0; i < sec * 30 + 1; i++) this.update(1 / 30); const c = this.svg.cloneNode(true); c.setAttribute('xmlns', NS); c.setAttribute('viewBox', box.join(' ')); c.setAttribute('width', box[2]); c.setAttribute('height', box[3]); this.stop(); return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)); }
}

// 3Dの中のものに付ける名前の札。左右にならべて、線でつなぐ
import { clamp } from './util.js?v=20261224a';
const mk = (s, t) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); s.append(e); return e; };
export class Labels {
  constructor(host) { this.host = host; this.svg = mk({ append: e => host.append(e) }, 'svg'); this.svg.setAttribute('class', 'lines'); this.L = []; this.key = ''; }
  // l: { k, html, cls, side:-1|1, pos:()=>Vector3 }
  set(L) { const key = L.map(l => l.k + l.html + l.cls + l.side).join('|') + document.body.className; if (key === this.key) return; this.key = key; this.L.forEach(l => { l.el.remove(); l.ln.remove(); l.ln2.remove(); l.dot.remove(); }); this.sz = null; this.L = L.map(l => { const el = document.createElement('button'); el.className = 'lb ' + (l.cls || ''); el.dataset.k = l.k; el.innerHTML = l.html; el.tabIndex = -1; el.addEventListener('click', () => this.on && this.on(l.k)); this.host.append(el); const ln2 = mk(this.svg, 'path'), ln = mk(this.svg, 'path'), dot = mk(this.svg, 'circle'); ln2.setAttribute('class', 'u'); dot.setAttribute('r', 4.5); return { ...l, el, ln, ln2, dot }; }); }
  lay(W) {
    if (!this.L.length) return; const w = W.w, h = W.h, sz = `${w},${h},${document.fonts.size},${this.host.dataset.big}`; if (this.sz !== sz) { this.L.forEach(l => { l.w = l.el.offsetWidth; l.hh = l.el.offsetHeight; }); this.sz = sz; }
    for (const s of [-1, 1]) {
      const L = this.L.filter(l => l.side === s); for (const l of L) { [l.x, l.y] = W.px(l.pos()); l.Y = l.y; } L.sort((a, b) => a.Y - b.Y); const gap = h < 420 ? 3 : 7, lo = 8, hi = h - 8;
      for (let it = 0; it < 40; it++) for (let i = 0; i < L.length; i++) { const a = L[i]; if (i) { const b = L[i - 1], o = (a.hh + b.hh) / 2 + gap - (a.Y - b.Y); if (o > 0) { a.Y += o / 2; b.Y -= o / 2; } } a.Y = clamp(a.Y, lo + a.hh / 2, hi - a.hh / 2); }
      const m = Math.max(8, w / 2 - Math.min(w / 2, h * (W.labW || .56))); for (const l of L) { const x = s < 0 ? m : w - m - l.w, e = s < 0 ? x + l.w : x; l.el.style.transform = `translate(${x.toFixed(1)}px,${(l.Y - l.hh / 2).toFixed(1)}px)`; const d = `M${e.toFixed(1)} ${l.Y.toFixed(1)}L${(e - s * 12).toFixed(1)} ${l.Y.toFixed(1)}L${l.x.toFixed(1)} ${l.y.toFixed(1)}`; l.ln.setAttribute('d', d); l.ln2.setAttribute('d', d); l.dot.setAttribute('cx', l.x.toFixed(1)); l.dot.setAttribute('cy', l.y.toFixed(1)); }
    }
  }
}

// 3Dの画面：描く・動かす・さわる
import { T, clamp, easeIO } from './util.js?v=20261225a'; import { CFG } from './cfg.js?v=20261225a';
export class Stage {
  constructor(el) {
    this.el = el; const r = this.r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); el.prepend(r.domElement); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1;
    this.main = null; this.tw = []; this.paused = false; this.frames = 0; this.w = this.h = 0; new ResizeObserver(() => this.resize()).observe(el); this.input();
  }
  resize() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.dpr = Math.min(this.cap ?? CFG.dprMax, window.devicePixelRatio || 1); this.r.setPixelRatio(this.dpr); this.r.setSize(w, h); this.draw(); }
  tween(ms, fn = () => { }, ez = easeIO) { return new Promise(res => this.tw.push({ t: 0, ms, fn, ez, res })); }
  wait(ms) { return this.tween(ms); } kill() { this.tw = []; }
  tick(dt) { this.frames++; if (this.paused) return; for (const w of this.tw.slice()) { if (!this.tw.includes(w)) continue; w.t += dt * 1000; const x = Math.min(1, w.t / w.ms); w.fn(w.ez(x), x); if (x >= 1) { this.tw = this.tw.filter(o => o !== w); w.res(); } } if (this.main) this.main.update(dt); if (this.onTick) this.onTick(dt); }
  draw() { if (!this.w || !this.main) return; this.main.prepare(this.w, this.h); if (!this.main.flat) this.r.render(this.main.scene, this.main.cam); }
  // 重い端末では、画面の細かさを少しずつ下げて動きのなめらかさを守る
  pace(ms) { this.pt = (this.pt || 0) + ms; this.pn = (this.pn || 0) + 1; if (this.pn < 50) return; const av = this.pt / this.pn; this.pt = this.pn = 0; if (av > 27 && this.dpr > 1) { this.cap = Math.max(1, this.dpr * .8); this.resize(); } }
  loop() { let last = performance.now(); const f = now => { requestAnimationFrame(f); if (this.manual) return; const raw = now - last, dt = Math.min(CFG.maxDt, raw / 1000); last = now; if (raw < 250 && !this.paused) this.pace(raw); if (this.paused && this.still) return; this.tick(dt); this.draw(); this.still = this.paused; }; requestAnimationFrame(f); }
  input() {
    const c = this.r.domElement, P = new Map(); let two = null, moved = 0; const at = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    c.addEventListener('pointerdown', e => { if (!this.main) return; c.setPointerCapture(e.pointerId); P.set(e.pointerId, at(e)); if (P.size === 1) moved = 0; two = null; e.preventDefault(); });
    c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const q = at(e), dx = q[0] - p[0], dy = q[1] - p[1]; P.set(e.pointerId, q); moved += Math.abs(dx) + Math.abs(dy); if (P.size === 1) { if (moved > 6) { this.main.drag(dx, dy); this.onDrag && this.onDrag(); } } else { const v = [...P.values()], d = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]); if (two) { this.main.pinch(d / two); this.onDrag && this.onDrag(); } two = d; } });
    const up = e => { if (P.size === 1 && moved < 10 && P.has(e.pointerId) && this.onTap && e.type === 'pointerup') this.onTap(...at(e)); P.delete(e.pointerId); two = null; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('wheel', e => { e.preventDefault(); if (this.main) { this.main.pinch(Math.exp(-e.deltaY * .001)); this.onDrag && this.onDrag(); } }, { passive: false });
  }
  // カードや説明の絵：本物の3Dをその場で撮る
  snap(world, w, h, fn, q = .88) { fn && fn(world); const r = this.r; r.setPixelRatio(1); r.setSize(w, h, false); world.prepare(w, h); r.render(world.scene, world.cam); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(r.domElement, 0, 0); if (this.w) { r.setPixelRatio(this.dpr); r.setSize(this.w, this.h); } return c.toDataURL('image/jpeg', q); }
}

// 「見るだけ」の台本。1つの場面＝短い説明＋動き
import { PASS, GLAND, ORG } from './body.js?v=20261224a'; import { FOOD, EFFECT } from './mol.js?v=20261224a'; import { effTag, chain } from './parts.js?v=20261224a'; import { FLOWS } from './try.js?v=20261224a';
export const STORY = { way: ['食べ物の通り道', '口から肛門までの1本の管'], rice: ['ごはんの旅', 'デンプンがブドウ糖になるまで'], meat: ['肉の旅', 'タンパク質がアミノ酸になるまで'], oil: ['油の旅', '脂肪が分解されるまで'], juice: ['消化液を出す臓器', '食べ物が通らない臓器'], vil: ['柔毛と吸収', '養分が体に入る所'] };
export function steps(k, X) {
  const { body: b, tunnel: t, villi: v } = X.W, st = X.stage, wait = ms => st.wait(ms), C = '#b7cf3a';
  const body = (o, view = 'full', yaw = 0, now = true) => { X.map(null); X.strip(null); X.use('body'); b.show(o, now); b.look(view, now, yaw); }, move = (a, c, ms) => st.tween(ms, e => { b.foodU = a + (c - a) * e; });
  const tun = (o, strip = 1) => { X.use('tunnel'); t.set(...o); X.map(1); const at = o[1].at || 'mouth'; X.strip(at === 'duo' ? 'small' : at); };
  if (k === 'way') { const seg = (key, cap, a, c, o = {}) => ({ cap, set() { body({ route: c, food: o.f || 'rice', u: a, hi: [key], ghost: GLAND, labels: [key] }, o.v || 'full'); }, run: async () => { await wait(500); await move(a, c, o.ms || 3200); } }), u = (q, x) => b.u(q, x); return [
    { cap: '食べ物は、体の中の1本の管を通る。口から肛門までの、この管を「消化管」という。', set() { body({ route: 1, ghost: GLAND, labels: PASS }); }, run: () => wait(3000) },
    seg('mouth', '<b>口</b>。歯で細かくして、だ液と混ぜる。', 0, u('mouth', .8), { v: 'head' }), seg('eso', '<b>食道</b>。壁の筋肉が動いて、食べ物を胃へ送る。', u('mouth', .8), u('eso', 1)), seg('sto', '<b>胃</b>。胃液と混ぜる。', u('eso', 1), u('sto', 1), { v: 'up' }), seg('small', '<b>小腸</b>。細くて長い管。ここで分解が終わり、養分が吸収される。', u('sto', 1), u('small', 1), { v: 'belly', ms: 7000 }), seg('large', '<b>大腸</b>。残った物から、おもに水分を吸収する。', u('small', 1), u('large', .95), { v: 'belly', ms: 4500, f: 'rest' }),
    { cap: '<b>肛門</b>。残った物が、便として体の外に出る。', set() { body({ route: 1, food: 'rest', u: u('large', .8), hi: ['anus'], ghost: GLAND, labels: ['anus'] }, 'belly'); }, run: () => move(u('large', .8), 1, 2500) },
    { cap: '<b>肝臓・胆のう・すい臓</b>は、消化に関わるけれど、食べ物は通らない。', set() { body({ route: 1, food: 'rice', u: 0, hi: ['liv', 'gal', 'pan'], ghost: ['sto', 'large'], labels: ['liv', 'gal', 'pan'] }, 'belly', .3); }, run: async () => { await wait(600); await move(0, 1, 7000); } },
  ]; }
  if (k === 'juice') { const one = (keys, cap, flow, hide, view = 'up', yaw = .25) => ({ cap, set() { body({ hi: keys, ghost: hide, flow, labels: [...keys] }, view, yaw); }, run: () => wait(4200) }); return [
    { cap: '食べ物が通らない臓器は、<b>消化液</b>をつくったり、ためたりする。だ液せん・肝臓・胆のう・すい臓だ。', set() { body({ only: GLAND, labels: GLAND }); }, run: () => wait(3200) },
    one(['sal'], '<b>だ液せん</b>が、<b>だ液</b>をつくる。だ液は口の中に出る。', FLOWS.sal, [], 'head', .3), one(['sto'], '<b>胃液</b>は、胃の壁から出る。胃は、食べ物も通る臓器だ。', FLOWS.sto, ['liv'], 'up', 0),
    one(['liv'], '<b>肝臓</b>が、<b>胆汁</b>をつくる。', FLOWS.liv, ['sto', 'large'], 'up', .2), one(['gal'], '胆汁は<b>胆のう</b>にたまり、小腸の始まりに出る。', FLOWS.gal, ['liv', 'sto', 'large'], 'up', .2), one(['pan'], '<b>すい臓</b>が、<b>すい液</b>をつくる。すい液も、小腸の始まりに出る。', FLOWS.pan, ['liv', 'sto', 'large'], 'up', .2),
    { cap: '胆汁には<b>消化酵素がない</b>。でも、脂肪の分解を助ける。', set() { X.map(null); X.strip(null); tun(['oil', { at: 'duo' }]); }, run: async () => { await wait(700); await t.juice('bile'); X.tag(effTag('oil', 'bile')); await wait(1200); } },
  ]; }
  if (k === 'vil') { const vi = (kinds, lab = true) => { X.map(null); X.strip(null); X.use('villi'); v.back(); v.set(kinds); v.label(lab); }; return [
    { cap: '小腸の壁には、細かい突起がたくさんある。これを「<b>柔毛</b>」という。', set() { tun(['rice', { at: 'small', skip: ['A', 'B', 'C'] }]); }, run: () => st.tween(4200, e => { t.s = 178 + 12 * e; }) },
    { cap: '柔毛があると、小腸の<b>表面積が大きく</b>なる。だから、養分を効率よく吸収できる。', set() { vi([]); }, run: () => st.tween(4200, e => { v.yaw = .5 - .5 * e; v.zoom = 1.3 - .3 * e; }) },
    { cap: '<b>ブドウ糖</b>と<b>アミノ酸</b>は、柔毛で吸収されて<b>毛細血管</b>に入る。', set() { vi(['rice', 'meat']); }, run: () => wait(7500) },
    { cap: '<b>脂肪酸とモノグリセリド</b>は、柔毛で吸収された後、また脂肪になって<b>リンパ管</b>に入る。', set() { vi(['oil']); }, run: () => wait(7500) },
    { cap: '吸収された養分は、血液で全身に運ばれる。', set() { vi(['rice', 'meat', 'oil']); }, run: () => wait(5000) },
  ]; }
  const f = k, N = FOOD[f], go = (at, o = {}) => ({ at, ...o }), SZ = { rice: { saliva: [0, 1], gastric: [1, 1], pancreas: [1, 2], wall: [2, 3] }, meat: { saliva: [0, 0], gastric: [0, 1], pancreas: [1, 2], wall: [2, 3] }, oil: { gastric: [0, 0], bile: [0, 1], pancreas: [1, 3] } }[f], pc = n => ({ t: `${N.a}の粒`, h: chain(f, n) }), ju = (at, j, cap, o = {}) => ({ cap, pic: pc(SZ[j][0]), after: pc(SZ[j][1]), set() { tun([f, go(at, o)]); if (o.from != null) t.s = o.from; }, run: async () => { if (o.from != null) await t.travel(st, at, 2600); else if (at === 'mouth') { t.chew = 1; await wait(1700); t.chew = 0; } else await wait(500); await t.juice(j); X.tag(effTag(f, j)); await wait(1100); } });
  const A = [
    { cap: { rice: '<b>ごはん</b>には、<b>デンプン</b>が多い。デンプンは、ブドウ糖の粒が長くつながった物。', meat: '<b>肉</b>には、<b>タンパク質</b>が多い。タンパク質は、アミノ酸の粒が長くつながった物。', oil: '<b>油</b>は、<b>脂肪</b>でできている。脂肪の粒は、水に混ざりにくい。' }[f], pic: pc(0), set() { tun([f, go('mouth')]); }, run: () => wait(2600) }];
  const VB = { cap: { rice: '<b>ブドウ糖</b>は、小腸の<b>柔毛</b>で吸収されて<b>毛細血管</b>に入る。', meat: '<b>アミノ酸</b>は、小腸の<b>柔毛</b>で吸収されて<b>毛細血管</b>に入る。', oil: '小腸の<b>柔毛</b>で吸収されると、また脂肪になって<b>リンパ管</b>に入る。' }[f], pic: pc(3), set() { X.map(null); X.strip('small'); X.use('villi'); v.back(); v.set([f]); v.label(true); }, run: () => wait(7000) };
  if (f === 'rice') return [...A, ju('mouth', 'saliva', '口。<b>だ液</b>の消化酵素（はさみ）が、デンプンの鎖を切る。'), ju('sto', 'gastric', '胃。<b>胃液</b>の消化酵素は、デンプンを切れない。', { from: 74, skip: ['A'] }), ju('duo', 'pancreas', '小腸の始まり。<b>すい液</b>の消化酵素が、もっと短く切る。', { from: 124, skip: ['A'] }), ju('small', 'wall', '小腸の<b>壁の消化酵素</b>が、<b>ブドウ糖</b>まで分解する。', { from: 170, skip: ['A', 'B'] }), VB];
  if (f === 'meat') return [...A, ju('mouth', 'saliva', '口。<b>だ液</b>の消化酵素（はさみ）は、タンパク質を切れない。'), ju('sto', 'gastric', '胃。<b>胃液</b>の消化酵素が、タンパク質の鎖を切る。', { from: 74 }), ju('duo', 'pancreas', '小腸の始まり。<b>すい液</b>の消化酵素が、もっと短く切る。', { from: 124, skip: ['A'] }), ju('small', 'wall', '小腸の<b>壁の消化酵素</b>が、<b>アミノ酸</b>まで分解する。', { from: 170, skip: ['A', 'B'] }), VB];
  return [...A, ju('sto', 'gastric', '口や胃では、脂肪は切れない。', { from: 74 }), ju('duo', 'bile', '小腸の始まり。<b>胆汁</b>が、油の大きな粒を小さく分ける。胆汁に消化酵素はない。', { from: 124 }), ju('duo', 'pancreas', '<b>すい液</b>の消化酵素が、脂肪を<b>脂肪酸とモノグリセリド</b>に分解する。', { split: true }), VB];
}

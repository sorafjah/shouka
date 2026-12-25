// 「見るだけ」の台本。1つの場面＝短い説明＋動き
import { PASS, GLAND, ORG } from './body.js?v=20261225a'; import { FOOD, BEFORE, NEXT } from './mol.js?v=20261225a'; import { effTag, chg } from './parts.js?v=20261225a'; import { FLOWS, goBody } from './try.js?v=20261225a';
export const STORY = { way: ['食べ物の通り道', '口から肛門までの1本の管'], rice: ['ごはんの旅', 'デンプンがブドウ糖になるまで'], meat: ['肉の旅', 'タンパク質がアミノ酸になるまで'], oil: ['油の旅', '脂肪が分解されるまで'], juice: ['消化液を出す臓器', '食べ物が通らない臓器'], vil: ['柔毛と吸収', '養分が体に入る所'] };
export function steps(k, X) {
  const { body: b, ill: il } = X.W, st = X.stage, wait = ms => st.wait(ms), pic = (at, f, n) => { X.use('ill'); il.scene(at, f, n); X.map(at); X.strip(at === 'duo' ? 'small' : at); }, soak = L => { X.use('ill'); il.absorb(L); X.map('villi'); X.strip('small'); };
  const body = (o, view = 'full', yaw = 0, now = true) => { X.map(null); X.strip(null); X.use('body'); b.show(o, now); b.look(view, now, yaw); }, move = (a, c, ms) => st.tween(ms, e => { b.foodU = a + (c - a) * e; });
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
    { cap: '胆汁には<b>消化酵素がない</b>。でも、脂肪の分解を助ける。', set() { pic('duo', 'oil', 0); }, run: async () => { await wait(700); await il.juice('bile'); X.tag(effTag('oil', 'bile')); await wait(1200); } },
  ]; }
  if (k === 'vil') return [
    { cap: '小腸の壁には、細かい突起がたくさんある。これを「<b>柔毛</b>」という。', set() { pic('small', null); }, run: () => wait(3200) },
    { cap: '柔毛があると、小腸の<b>表面積が大きく</b>なる。だから、養分を効率よく吸収できる。', set() { soak([]); }, run: () => wait(3200) },
    { cap: '<b>ブドウ糖</b>と<b>アミノ酸</b>は、柔毛で吸収されて<b>毛細血管</b>に入る。', set() { soak(['rice', 'meat']); }, run: () => wait(7500) },
    { cap: '<b>脂肪酸とモノグリセリド</b>は、柔毛で吸収された後、また脂肪になって<b>リンパ管</b>に入る。', set() { soak(['oil']); }, run: () => wait(7500) },
    { cap: '吸収された養分は、血液で全身に運ばれる。', set() { soak(['rice', 'meat', 'oil']); }, run: () => wait(5000) },
  ];
  // ごはん・肉・油の旅：3Dの体で場所を見せてから、2Dのイラストで変化を見せる
  const f = k, N = FOOD[f], PREV = { mouth: null, sto: 'mouth', duo: 'sto', small: 'duo', villi: 'small' }, pc = n => ({ t: '何が、何に変わる？', h: chg(f, n) });
  const ju = (at, j, cap, stay) => { const a = BEFORE(f, j); return { cap, pic: pc(a), after: pc(NEXT(f, j, a)), set() { X.strip(at === 'duo' ? 'small' : at); if (stay) pic(at, f, a); }, run: async () => { if (!stay) { await goBody(X, f, PREV[at], at, at === 'duo' ? 'small' : at); await X.fade(() => pic(at, f, a)); } if (at === 'mouth') { il.chew = 1; await wait(1700); il.chew = 0; } else await wait(700); await il.juice(j); X.tag(effTag(f, j)); await wait(1100); } }; };
  const A = { cap: { rice: '<b>ごはん</b>には、<b>デンプン</b>が多い。体の中で、何に変わるだろう。', meat: '<b>肉</b>には、<b>タンパク質</b>が多い。体の中で、何に変わるだろう。', oil: '<b>油</b>は、<b>脂肪</b>でできている。体の中で、何に変わるだろう。' }[f], pic: pc(0), set() { pic('mouth', f, 0); }, run: () => wait(2600) };
  const Z = { cap: { rice: '<b>ブドウ糖</b>は、小腸の<b>柔毛</b>で吸収されて<b>毛細血管</b>に入る。', meat: '<b>アミノ酸</b>は、小腸の<b>柔毛</b>で吸収されて<b>毛細血管</b>に入る。', oil: '小腸の<b>柔毛</b>で吸収されると、また脂肪になって<b>リンパ管</b>に入る。' }[f], pic: pc(3), set() { soak([f]); }, run: () => wait(7000) };
  if (f === 'rice') return [A, ju('mouth', 'saliva', '口。<b>だ液</b>の消化酵素の働きで、デンプンが<b>麦芽糖など</b>に変わる。'), ju('sto', 'gastric', '胃。<b>胃液</b>では、デンプンは変わらない。'), ju('duo', 'pancreas', '小腸の始まり。<b>すい液</b>の消化酵素で、残りのデンプンも<b>麦芽糖など</b>に変わる。'), ju('small', 'wall', '小腸の<b>壁の消化酵素</b>の働きで、<b>ブドウ糖</b>に変わる。'), Z];
  if (f === 'meat') return [A, ju('mouth', 'saliva', '口。<b>だ液</b>では、タンパク質は変わらない。'), ju('sto', 'gastric', '胃。<b>胃液</b>の消化酵素の働きで、タンパク質の分解が始まる。'), ju('duo', 'pancreas', '小腸の始まり。<b>すい液</b>の消化酵素で、分解が進む。'), ju('small', 'wall', '小腸の<b>壁の消化酵素</b>の働きで、<b>アミノ酸</b>に変わる。'), Z];
  return [A, ju('mouth', 'saliva', '口。<b>だ液</b>では、脂肪は変わらない。'), ju('sto', 'gastric', '胃。<b>胃液</b>でも、脂肪は変わらない。'), ju('duo', 'bile', '小腸の始まり。<b>胆汁</b>が、油の大きな粒を小さく分ける。消化酵素はないので、まだ脂肪のまま。'), ju('duo', 'pancreas', '<b>すい液</b>の消化酵素の働きで、<b>脂肪酸とモノグリセリド</b>に変わる。', 1), Z];
}

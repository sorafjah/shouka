// 養分と消化液のデータ。だれが何にはたらくか、何に変わるかは、ここだけで決まる
export const JUICE = {
  saliva: { n: 'だ液', c: '#8fdcff', e: 1, at: 'mouth' }, gastric: { n: '胃液', c: '#ff9fc6', e: 1, at: 'sto' }, bile: { n: '胆汁', c: '#a9c934', e: 0, at: 'duo' }, pancreas: { n: 'すい液', c: '#c3a5ff', e: 1, at: 'duo' }, wall: { n: '小腸の壁の消化酵素', s: '小腸の壁', c: '#ff9d5c', e: 1, at: 'small' },
};
export const FOOD = {
  rice: { n: 'ごはん', a: 'デンプン', m: '麦芽糖など', p: 'ブドウ糖', pic: ['den', 'mal', 'glu'] }, meat: { n: '肉', a: 'タンパク質', m: '分解のとちゅう', p: 'アミノ酸', pic: ['pro', 'mid', 'ami'] }, oil: { n: '油', a: '脂肪', m: '小さな脂肪の粒', p: '脂肪酸とモノグリセリド', pic: ['fat', 'fas', 'fmg'] },
};
// cut＝分解する、help＝分解を助ける、no＝はたらかない
export const EFFECT = { rice: { saliva: 'cut', gastric: 'no', bile: 'no', pancreas: 'cut', wall: 'cut' }, meat: { saliva: 'no', gastric: 'cut', bile: 'no', pancreas: 'cut', wall: 'cut' }, oil: { saliva: 'no', gastric: 'no', bile: 'help', pancreas: 'cut', wall: 'no' } };
// 変化の段階：0＝もとの養分、1＝一部が変わった、2＝とちゅうの物だけ、3＝最後の物、4＝大きな油のまま少し変わった
export const NEXT = (f, j, st) => EFFECT[f][j] === 'no' ? st : j === 'bile' ? 1 : j === 'wall' ? 3 : j === 'pancreas' ? (f === 'oil' ? (st === 0 ? 4 : 3) : 2) : 1;
// それぞれの消化液が出る前の段階
export const BEFORE = (f, j) => f === 'oil' ? (j === 'pancreas' ? 1 : 0) : j === 'wall' ? 2 : j === 'pancreas' || j === 'bile' || (f === 'rice' && j === 'gastric') ? 1 : 0;
// 図の「もと→とちゅう→最後」のどこにいるか
export const POS = st => [0, 1, 1, 2, 2][st];

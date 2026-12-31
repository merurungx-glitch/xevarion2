// XEVYNAR（競馬予想）— 予想の理由を日本語の文にする（★ 2026-12-31）。XEVYNAR のアプリと MagiDerby の「予想」の両方が使う
// ・engine.js の predict() が出した1頭（x）と、レースの形（R＝predict の race）を受け取る
// ・文に出てくる数字は、ぜんぶその馬の本当の成績から数えたもの。よい・わるいの向きは、計算の中の点（x.by）の向きで決める
//   ＝点が上がっていない事がらを、文だけで良く言わない。点の向きと成績の数字が食いちがうものは、文にしない
export const GROUP_JA = { power: '近走の強さ', crowd: 'これまでの人気', time: '走りのタイム', course: 'コースと距離', wet: '道悪', rest: '間かく', man: '騎手と厩舎', flow: '枠と展開', body: '年齢・斤量・体重' };
const LEFT = ['東京', '中京', '新潟', '盛岡', '浦和', '船橋', '川崎'];
const G = { GI: 'GⅠ', GII: 'GⅡ', GIII: 'GⅢ' };
/** 戦績のレース名「NHKマイルC(GI)」→「NHKマイルC（GⅠ）」。クラスの名前が重なるもの（1勝クラス(1勝クラス) など）は、うしろを取る */
export const raceNm = (q) => { const m = /^(.*?)\(([^()]*)\)$/.exec((q.raw.race || '').replace(/\((春|秋)\)/, '・$1')); if (!m) return q.raw.race || 'レース'; const g = m[2].replace('Jpn', ''); return G[g] ? `${m[1]}（${G[g]}）` : m[1]; };
const ym = (q) => `${q.y}年${q.mo}月`;
const sf = (s) => (s ? 'ダート' : '芝');
/** 走りのタイム「1:32.7」→「1分32秒7」 */
const tm = (t) => { const m = /^(?:(\d+):)?(\d+)\.(\d)/.exec(t || ''); return m ? (m[1] ? m[1] + '分' : '') + `${Number(m[2])}秒${m[3]}` : t; };
const gapT = (q) => (q.rmg == null ? '' : Math.abs(q.rmg) < 0.05 ? 'タイム差なし' : `${Math.abs(q.rmg).toFixed(1)}秒差`);
/** 前のレースからの日数 → 「中2週」「3か月ぶり」 */
export const restT = (d) => (d < 10 ? '連闘' : d < 70 ? `中${Math.max(1, Math.round(d / 7) - 1)}週` : d < 330 ? `${Math.round(d / 30.4)}か月ぶり` : `およそ${Math.round(d / 365 * 10) / 10}年ぶり`);

/** 理由の文。返す：{ up:[文], down:[文] }（効いている順） */
export function reasons(x, R, max = [4, 3]) {
  const { by, r } = x, P = r.P, n = P.length, m = r.m, C = [];
  const S = (s) => s.split(' ').reduce((a, k) => a + (by[k] || 0), 0);
  const add = (v, up, down) => { const t = v > 0 ? up : down; if (t && Math.abs(v) >= 0.05) C.push([v, t]); };
  if (!n) return { up: [], down: ['これまでの成績が読めないので、ひかえめに見ています'] };
  const q = P[0], five = P.slice(0, 5), in3 = five.filter((a) => a.pos <= 3).length, stk = x.x.stk;
  // 前走と、近走の着順
  add(S('l2 l5 wmg stk pr'),
    stk >= 2 ? `${stk}連勝中。前走の${raceNm(q)}も${gapT(q) ? gapT(q) + 'で' : ''}勝った` : q.pos === 1 ? `前走の${raceNm(q)}を${gapT(q) ? gapT(q) + 'で' : ''}勝った` : q.pos <= 3 ? `前走の${raceNm(q)}で${q.pos}着${gapT(q) ? `（勝ち馬と${gapT(q)}）` : ''}` : in3 >= Math.ceil(five.length * 0.6) ? `近${five.length}走のうち${in3}回が3着まで` : '',
    q.pos > 5 ? `前走の${raceNm(q)}は${q.n}頭中${q.pos}着` : in3 < five.length / 2 ? `近${five.length}走で3着までに入ったのは${in3 ? in3 + '回' : '0回'}` : '');
  // いちばん良い走り（相手の強さから着差を引いたもの）
  let b = 0; m.pf.forEach((a, i) => { if (a > m.pf[b]) b = i; });
  const B = P[b], bt = `${ym(B)}の${raceNm(B)}で${B.pos}着${B.pos > 1 && gapT(B) ? `（${gapT(B)}）` : ''}`;
  const few = r.N > n ? `近${n}走で` : '';   // ★ 記録は近8走まで。それより多く走っている馬は「近8走で」と言う（生涯の成績のように書かない）
  add(S('perfS perfB pz wr up'), b === 0 && q.pos <= 3 ? '強い相手とのレースで、よい走りをしている' : `${few}いちばん良い走りは${bt}`, `${few}いちばん良い走りは${bt}。ほかの馬とくらべると、もう一歩`);
  // これまでの人気（ほかの人の見かた）
  const pop = q.raw.pop ? `${q.raw.pop}番人気（${q.odds}倍）` : '';
  if (pop) add(S('crowdW crowdL crB'), Number(q.raw.pop) <= 4 ? `前走も${pop}で、ふだんから期待されている` : 'これまで、強い相手の中でも買われている', Number(q.raw.pop) > 4 ? `前走は${pop}で、あまり期待されていなかった` : '');
  // 走りのタイム
  let f = -1; m.fg.forEach((a, i) => { if (a != null && (f < 0 || a > m.fg[f])) f = i; });
  if (f >= 0) add(S('figW figB'), `タイムが速い。${ym(P[f])}の${P[f].v}${sf(P[f].s)}${num(P[f].dist)}mを${tm(P[f].raw.time)}`, 'これまでのタイムは、ほかの馬より目立たない');
  // 競馬場・距離・回り・道悪（3着までの回数が、点の向きと合うときだけ）
  const cnt = (ok) => { const L = P.filter(ok); return [L.length, L.filter((a) => a.pos <= 3).length]; };
  const rec = (v, nm, [k, t]) => { const s = `${few && few + 'は、'}${nm}は${k}走して3着まで${t}回`; if (k) add(v, t * 2 >= k ? s : '', t * 2 < k ? s : ''); };
  rec(by.sVen, R.v, cnt((a) => a.v === R.v));
  rec(by.sDist, `${sf(R.s)}の${num(R.dist)}m前後`, cnt((a) => a.s === R.s && Math.abs(a.dist - R.dist) <= 200));
  const left = LEFT.includes(R.v);
  rec(by.sDir, `${left ? '左' : '右'}まわり`, cnt((a) => LEFT.includes(a.v) === left));
  if (R.g) rec(by.sWet, '道悪（稍重〜不良）', cnt((a) => a.g > 0));
  if (x.x.nSurf) add(by.nSurf, '', `近走で${sf(R.s)}を走っていない`);
  const dd = Math.round((R.dist - m.av) / 100) * 100;
  add(S('dUp dDn'), Math.abs(dd) < 200 ? '走りなれた距離' : dd < 0 ? `いつもより${-dd}mほど短い` : '', dd >= 200 ? `いつもより${dd}mほど長い` : '');
  // 間かく
  add(S('gapS gapL'), m.gap >= 21 && m.gap < 75 ? `${restT(m.gap)}で、間かくがちょうどよい` : '', `${restT(m.gap)}${m.gap < 28 ? 'と、間かくが短い' : 'のレース'}`);
  // 騎手（名前を出すのは、よい理由のときだけ）
  const J = r.j;
  if (x.x.jw) add(by.jw, `${J}騎手が乗って勝ったことがある`, '');
  add(by.j3, x.x.j3 >= 0.05 ? `${J}騎手は、3着までに入る割合が高い（平均より${Math.round(x.x.j3 * 100)}ポイント上）` : '', x.x.j3 <= -0.08 ? '騎手の成績が、ほかの馬より少しひかえめ' : '');
  // 枠
  if (r.no && Math.abs(m.dk) >= 0.08 && Math.abs((r.no - 1) / (R.n - 1) - 0.5) >= 0.2) add(by.draw, `${r.no}番は、このコースで走りやすい${m.dk > 0 ? '外' : '内'}のほう`, `${r.no}番は、このコースで不利になりやすい${m.dk > 0 ? '内' : '外'}のほう`);
  // からだ・年齢・斤量
  if (r.dbw != null && r.dbw <= -8) add(by.dbwm, '', `馬体重が前走から${-r.dbw}kg減った`);
  if (x.x.kgc) add(by.kgc, x.x.kgc < 0 ? `斤量が前走より${kg(-x.x.kgc)}kg軽い` : '', x.x.kgc > 0 ? `斤量が前走より${kg(x.x.kgc)}kg重い` : '');
  add(S('a3 a6 a7'), r.age === 3 ? 'まだ伸びざかりの3歳' : '', r.age >= 6 ? `${r.age}歳で、ほかの馬より年上` : '');
  add(by.exp, r.N && r.N <= 10 ? `まだ${r.N}戦で、これからの伸びが見こめる` : '', r.N >= 15 ? `${r.N}戦と走ってきた数が多く、これからの伸びは小さめ` : '');
  if (x.x.for) add(by.for, '海外の馬（成績のわりに走ることが多い）', '');
  C.sort((a, c) => Math.abs(c[0]) - Math.abs(a[0]));
  return { up: C.filter((c) => c[0] > 0).slice(0, max[0]).map((c) => c[1]), down: C.filter((c) => c[0] < 0).slice(0, max[1]).map((c) => c[1]) };
}
const num = (v) => Number(v).toLocaleString('ja-JP');
const kg = (v) => (Number.isInteger(v) ? v : v.toFixed(1));

/** いつもの位置どり（0＝先頭〜1＝最後方） → 名前 */
export const styleNm = (s) => (s < 0.22 ? '前に行く' : s < 0.42 ? '前のほう' : s < 0.62 ? '中ほど' : 'うしろから');

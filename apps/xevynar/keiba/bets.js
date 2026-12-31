// XEVYNAR（競馬予想）— 買い目のヒント（★ 2026-12-31）。印（◎○▲△△）から、券種ごとの買い方と、当たる割合を出す
// ・当たる割合は、予想の「勝つ割合」から1着・2着・3着のすべての並びを数えて足したもの（engine.js の topThree と同じ決めかた）
// ・買い方の形（type・how・cols）は MagiDerby の買う画面（md-buy.js）の「残しておく形」と同じ → toDerby() でそのままわたせる
const D = window.MD_DATA, N = window.MD_NET;
export const NM = { win: '単勝', place: '複勝', wide: 'ワイド', quin: '馬連', trio: '3連複', tri: '3連単' };
const PLAN = [
  ['place', 'one', [1]], ['win', 'one', [1]], ['wide', 'nag', [1], [2, 3]], ['quin', 'nag', [1], [2, 3, 4, 5]], ['trio', 'nag', [1], [2, 3, 4, 5]], ['tri', 'form', [1], [2, 3, 4, 5], [2, 3, 4, 5]],
];

/** 1〜3着の並びすべての割合 f(i, j, k, p) */
function each(list, lam, f) {
  const z = list.map((x) => x.z), M = Math.max(...z), E = lam.map((k) => z.map((v) => Math.exp(k * (v - M)))), T = E.map((e) => e.reduce((a, b) => a + b, 0)), n = list.length;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (j === i) continue;
    const a = E[0][i] / T[0] * E[1][j] / (T[1] - E[1][i]), r = T[2] - E[2][i] - E[2][j];
    for (let k = 0; k < n; k++) if (k !== i && k !== j) f(i, j, k, a * E[2][k] / r);
  }
}

/** race＝レースの JSON・ex＝odds/<rid>.json（無ければ null）・o＝predict() の結果 → 買い目の札の中身 */
export function plans(race, ex, o, lam) {
  const top = o.list.slice(0, 5), n = o.list.length;
  if (n < 5) return [];
  const bet = N.betRace(race), noOf = Object.fromEntries((bet.entries || []).map((e) => [e.hid, e.no]));   // 枠順の発表前は、MagiDerby と同じ仮の番号
  if (top.some((x) => !noOf[x.hid])) return [];
  const od = race.odds && race.odds.kind !== 'yoso' ? race.odds : null, real = !bet.pre, pl = n <= 7 ? 2 : 3;   // 7頭以下の複勝は2着まで
  const key = (a, ord) => (ord ? a : [...a].sort((x, y) => x - y)).join();
  const table = {};
  for (const [k, w] of [['wide', 2], ['quin', 2], ['trio', 3], ['tri', 3]]) if (ex && ex[k]) { const t = table[k] = {}; for (const r of ex[k]) t[r.slice(0, w).join()] = k === 'wide' ? [r[2], r[3]] : [r[w], r[w]]; }
  const oddsOf = (type, c) => {
    if (!real) return null;
    if (type === 'win') { const v = od && od.win && od.win[c[0]]; return v && v[0] ? [v[0], v[0]] : null; }
    if (type === 'place') { const v = od && od.place && od.place[c[0]]; return v && v[0] ? [v[0], v[1]] : null; }
    const v = table[type] && table[type][key(c, type === 'tri')]; return v && v[0] ? v : null;
  };
  return PLAN.filter(([t]) => t !== 'place' || n >= 5).map(([type, how, ...cols]) => {
    const C = cols.map((c) => c.map((k) => top[k - 1])), idx = cols.map((c) => c.map((k) => k - 1));
    const combos = [], A = idx[0][0];
    if (type === 'win' || type === 'place') combos.push([A]);
    else if (type === 'wide' || type === 'quin') for (const b of idx[1]) combos.push([A, b]);
    else if (type === 'trio') idx[1].forEach((b, i) => idx[1].slice(i + 1).forEach((c) => combos.push([A, b, c])));
    else for (const b of idx[1]) for (const c of idx[2]) if (b !== c) combos.push([A, b, c]);
    const set = new Set(combos.map((c) => key(c, type === 'tri')));
    let p = 0;
    each(o.list, lam, (i, j, k, q) => {
      const hit = type === 'win' ? i === A : type === 'place' ? i === A || j === A || (pl > 2 && k === A) : type === 'quin' ? set.has(key([i, j])) : type === 'tri' ? set.has(key([i, j, k], 1)) : type === 'trio' ? set.has(key([i, j, k])) : set.has(key([i, j])) || set.has(key([i, k])) || set.has(key([j, k]));
      if (hit) p += q;
    });
    const O = combos.map((c) => oddsOf(type, c.map((i) => noOf[o.list[i].hid]))), ok = O.every(Boolean);
    return { type, how, nm: NM[type], C, cols: [0, 1, 2].map((i) => (C[i] || []).map((x) => noOf[x.hid])), pts: combos.length, p, lo: ok ? Math.min(...O.map((v) => v[0])) : null, hi: ok ? Math.max(...O.map((v) => v[1])) : null };
  }).sort((a, b) => b.p - a.p);
}

const DRAFT = 'x2a.derby.draft';
const read = () => { try { return JSON.parse(localStorage.getItem(DRAFT) || '{}') || {}; } catch { return {}; } };
const sig = (bet) => (bet.pre ? 'p' : 'd') + ':' + N.runners(bet).filter((e) => !e.cx && e.no).map((e) => e.no + '.' + e.hid).join(',');
/** MagiDerby に、このレースの作りかけの買い目（馬をえらんだところ）が残っているか */
export function hasDraft(race) { const d = read()[race.rid]; return !!d && d.by !== 'xevynar' && d.sig === sig(N.betRace(race)) && ((d.cols || []).some((c) => c.length) || (d.combos || []).length > 0); }
/** 買い目を、MagiDerby の買う画面の「残しておく形」で置く（かごに入れてあるものは、そのまま残す） */
export function toDerby(race, pl) {
  const m = read(), s = sig(N.betRace(race)), old = m[race.rid], t = Date.now();
  m[race.rid] = { at: t, t, step: 2, sig: s, cart: old && old.sig === s && Array.isArray(old.cart) ? old.cart : [], type: pl.type, how: pl.how, cols: pl.cols, combos: [], by: 'xevynar' };
  try { localStorage.setItem(DRAFT, JSON.stringify(m)); return true; } catch { return false; }
}

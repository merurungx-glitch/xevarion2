// XEVYNAR（競馬予想）— 予想の計算（★ 2026-12-31 新規）。XEVYNAR のアプリと MagiDerby の両方が使う（ES モジュール・画面は作らない）
// ・model.json（学習した重みと、自分で数えた表）と、アプリが読んだレースの JSON だけで計算する。通信はしない
// ・① 見かた（ability）＝38の数 × 重みの足し算 ② みんなの予想（market）＝単勝・馬単・3連単の売れ方 ③ ①と②を合わせる（どれだけ信じるかは、過去の答え合わせで決めた）
// ・★ 計算のしかたは tools/xevynar/keiba_feat.py と同じ。片方を変えたら、もう片方も変えて、tools/xevynar-test.html で答えがそろうか確かめる

const JRA = ['札幌', '函館', '福島', '新潟', '東京', '中山', '中京', '京都', '阪神', '小倉'];
const NAR = ['帯広', '門別', '盛岡', '水沢', '浦和', '船橋', '大井', '川崎', '金沢', '笠松', '名古屋', '園田', '姫路', '高知', '佐賀'];
const LEFT = ['東京', '中京', '新潟', '盛岡', '浦和', '船橋', '川崎', 'メイダン', 'キングアブドゥル'];
const GOING = { 良: 0, 稍: 1, 重: 2, 不: 3 }, WET = [0, 0.5, 1, 1];
export const FEATS = ('n3 perfS perfB pr pz wr exp l2 l5 stk wmg up crowdW crowdL crB figW figB sVen sDist sDir nSurf dUp dDn sWet gapS gapL j3 jw tc draw pace bw dbwm kgc a3 a6 a7 for').split(' ');
export const GROUPS = { power: 'n3 perfS perfB pr pz wr exp l2 l5 stk wmg up', crowd: 'crowdW crowdL crB', time: 'figW figB', course: 'sVen sDist sDir nSurf dUp dDn', wet: 'sWet', rest: 'gapS gapL', man: 'j3 jw tc', flow: 'draw pace', body: 'bw dbwm kgc a3 a6 a7 for' };
const GOF = {};
for (const [g, s] of Object.entries(GROUPS)) for (const k of s.split(' ')) GOF[k] = g;

const { log, exp, max, min, abs } = Math;
const num = (s, d = null) => { const t = String(s ?? '').replace(/,/g, '').trim(), v = Number(t); return t === '' || !Number.isFinite(v) ? d : v; };
const sec = (t) => { const m = /^(\d+):(\d+(?:\.\d+)?)$/.exec(t || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : num(t); };
const day = (s) => { const p = String(s).split(/[/-]/).map(Number); return Math.round(Date.UTC(p[0], p[1] - 1, p[2]) / 864e5); };
const nj = (s) => String(s || '').replace(/[．.・･\s]/g, '');
const sameJ = (a, b) => { a = nj(a); b = nj(b); return !!a && !!b && (a.startsWith(b) || b.startsWith(a)); };

function klass(race, v) {
  const m = /\((Jpn)?(G?I{1,3}|L|OP|重賞|[123]勝クラス|\d+万下)\)/.exec(race || ''), k = m ? m[2] : '', jra = JRA.includes(v);
  if (!jra && !NAR.includes(v)) return k === 'GI' || k === 'GII' ? 'F1' : k === 'GIII' || k === 'L' ? 'F2' : 'FO';
  if (m && m[1]) return { I: 'J1', II: 'J2', III: 'J3' }[k] || 'J3';
  if (k === 'GI' || k === 'GII' || k === 'GIII') return { GI: 'G1', GII: 'G2', GIII: 'G3' }[k];
  if (!jra) return k === '重賞' ? 'NG' : 'NR';
  if (k === 'L' || k === 'OP') return k;
  const s = race || '';
  if (/3勝クラス|1600万下/.test(s)) return 'C3';
  if (/2勝クラス|1000万下/.test(s)) return 'C2';
  if (/1勝クラス|500万下/.test(s)) return 'C1';
  if (s.includes('未勝利')) return 'MD';
  if (s.includes('新馬')) return 'NW';
  return 'OP';
}

/** 戦績の1行（horses[].runs）→ 使う形。使えない行（取り消し・中止・障害）は null */
export function readRun(x, birth) {
  const m = /^(芝|ダ)(\d+)$/.exec(x.dist || '');
  if (!m) return null;
  const pos = num(x.pos), n = num(x.n);
  if (pos == null || !n || n < 2) return null;
  const v = String(x.venue || '').replace(/\d+/g, ''), dist = Number(m[2]), t = sec(x.time), k = dist / 1600;
  let mg = num(x.mg);
  if (mg == null) mg = pos === 1 ? 0 : min(pos / n, 1) * 1.6;
  const gate = String(x.pass || '').split('-').filter(Boolean).map((p) => num(p)), pc = String(x.pace || '').split('-'), odds = num(x.odds), ymd = String(x.date).split(/[/-]/).map(Number);
  return { d: day(x.date), y: ymd[0], mo: ymd[1], v, s: m[1] === '芝' ? 0 : 1, dist, cls: klass(x.race, v), pos, n, mg: max(-0.6, min(3, mg / k)), t: t ? t / k : null, g: GOING[String(x.going || '良')[0]] || 0, odds: odds && odds >= 1 ? odds : null, e: gate.length && gate[0] ? (gate[0] - 1) / (n - 1) : null,
    kg: num(x.kg), bw: num(String(x.bw || '').split('(')[0]), j: x.j || '', pz: num(x.prize, 0) || 0, age: birth ? ymd[0] - birth : 4, raw: x, rmg: num(x.mg) };
}

function lev(T, cls, age, mo) {
  const g = age <= 2 ? '2' : age === 3 && mo <= 5 ? '3a' : age === 3 ? '3b' : 'o', v = T.lv[cls + '|' + g];
  return v != null ? v : T.lv[cls + '|o'] ?? -1;
}
const mrel = (odds, n) => max(-3.5, min(3, log(0.8 / odds * n)));
function fig(T, q) { const c = T.std[q.v + '|' + q.s + '|' + q.dist]; return c == null || !q.t ? null : max(-4, min(3, c + T.gb[q.s][q.g] - q.t)); }
/** いつもの位置どり（0＝先頭・1＝最後方） */
export function style(P) { let a = 0.45 * 0.7, b = 0.7; P.slice(0, 6).forEach((q, i) => { if (q.e != null) { a += q.e * 0.8 ** i; b += 0.8 ** i; } }); return a / b; }
const wmean = (v, w, k, pri) => { let a = k * pri, b = k; v.forEach((x, i) => { if (x != null) { a += x * w[i]; b += w[i]; } }); return a / b; };
const sum = (L) => L.reduce((a, b) => a + b, 0);

function feats(T, race, L) {
  const st = L.map((r) => style(r.P)), nf = st.filter((s) => s < 0.22).length, ld = log(race.dist), left = LEFT.includes(race.v);
  return L.map((r, i) => {
    const P = r.P, n = P.length, s = st[i], f = {}, lv = P.map((q) => lev(T, q.cls, q.age, q.mo)), pf = P.map((q, k) => lv[k] - q.mg);
    const cr = P.map((q, k) => (q.odds ? lv[k] + T.kap * mrel(q.odds, q.n) : null)), fg = P.map((q) => (q.s === race.s ? fig(T, q) : null));
    const w = P.map((q, k) => 0.85 ** k * exp(-(race.d - q.d) / 900)), sim = P.map((q, k) => w[k] * (q.s === race.s ? 1 : 0.35) * exp(-2.2 * abs(log(q.dist) - ld)));
    const m = wmean(pf, w, 0.6, -0.75), top = [...pf].sort((a, b) => b - a), sw = sum(w);
    const suit = (ok, k) => { const z = pf.filter((_, j) => ok(P[j])).map((a) => a - m); return z.length ? sum(z) / (z.length + k) : 0; };
    f.n3 = min(n, 3) / 3; f.perfS = wmean(pf, sim, 0.5, -0.75); f.perfB = n > 1 ? (top[0] + top[1]) / 2 : n ? top[0] - 0.5 : -1.2;
    f.pr = wmean(P.map((q) => 1 - (q.pos - 1) / (q.n - 1)), w, 0.6, 0.55); f.pz = log(1 + sum(P.map((q) => q.pz)) / max(1, n) / 100);
    f.wr = (r.W + 0.72) / (r.N + 6); f.exp = log(1 + r.N); f.l2 = n && P[0].pos <= 2 ? 1 : 0; f.l5 = n && P[0].pos <= 5 ? 1 : 0;
    let k = 0; while (k < n && k < 4 && P[k].pos === 1) k++;
    f.stk = k; f.wmg = n && P[0].pos === 1 ? max(0, -P[0].mg) : 0;
    f.up = lev(T, race.cls, r.age, race.mo) - (n ? sum(lv.map((a, j) => a * w[j])) / sw : -0.8);
    f.crowdW = wmean(cr, w, 0.6, -0.6); f.crowdL = n && cr[0] != null ? cr[0] : f.crowdW; const c2 = cr.filter((a) => a != null); f.crB = c2.length ? max(...c2) : -1.2;
    const ft = fg.filter((a) => a != null).sort((a, b) => b - a); f.figW = wmean(fg, w, 0.8, -1.2); f.figB = ft.length > 1 ? (ft[0] + ft[1]) / 2 : ft.length ? ft[0] - 0.5 : -1.5;
    f.sVen = suit((q) => q.v === race.v, 2); f.sDist = suit((q) => q.s === race.s && abs(q.dist - race.dist) <= 200, 2); f.sDir = suit((q) => LEFT.includes(q.v) === left, 3); f.nSurf = n && !P.some((q) => q.s === race.s) ? 1 : 0;
    const av = n ? sum(P.map((q, j) => q.dist * w[j])) / sw : race.dist, ad = n ? log(race.dist / av) : 0; f.dUp = max(0, ad); f.dDn = max(0, -ad);
    const z = P.map((q, j) => (q.g ? (pf[j] - m) * WET[q.g] : null)).filter((a) => a != null); f.sWet = race.g && z.length ? WET[race.g] * sum(z) / (sum(P.map((q) => WET[q.g])) + 1.5) : 0;
    const gap = n ? race.d - P[0].d : 90; f.gapS = max(0, 28 - gap) / 28; f.gapL = min(max(0, gap - 70), 300) / 100;
    f.j3 = T.j3[r.jid] ?? T.j3x; f.tc = T.tc[r.tr] ?? 0; f.jw = P.some((q) => q.pos === 1 && sameJ(r.j, q.j)) ? 1 : 0;
    const x = r.no && race.n > 1 ? (r.no - 1) / (race.n - 1) - 0.5 : 0, dk = T.draw[race.v + '|' + race.s + '|' + race.dist] ?? T.draw['*|' + race.s]; f.draw = x * dk; f.pace = (s - 0.45) * (nf - 2);
    f.bw = ((r.bw || (n ? P[0].bw : null) || 480) - 480) / 30; f.dbwm = min(max(0, -(r.dbw || 0)), 24) / 10; f.kgc = n && P[0].kg && r.kg ? r.kg - P[0].kg : 0;
    f.a3 = r.age === 3 ? 1 : 0; f.a6 = r.age === 6 ? 1 : 0; f.a7 = r.age >= 7 ? 1 : 0; f.for = (r.tr || '').endsWith('海外') ? 1 : 0;
    r.m = { m, pf, av, gap, dk, nf, s, fg, cr, lv };   // 理由の文を作るときに使う
    return FEATS.map((c) => f[c]);
  });
}

/** レースの JSON → 計算に使う形。row＝一覧の行（格）・going＝馬場を変えて見るとき（0〜3） */
export function readRace(race, cls, going) {
  const y = Number(String(race.date).slice(0, 4)), d = day(race.date), ents = (race.entries || []).filter((e) => !e.cx), H = race.horses || {};
  const L = ents.map((e) => {
    const h = H[e.hid] || {}, age = num(String(e.sa || '').slice(1), 4), birth = y - age, raw = (h.runs || []).slice(0, 8), m = String(e.bw || '').split('(');
    const r = /(\d+)戦\d*勝?\s*\[\s*(\d+)-(\d+)-(\d+)/.exec((h.prof && h.prof.rec) || '');
    let N = r ? Number(r[1]) : raw.length, W = r ? Number(r[2]) : raw.filter((x) => num(x.pos) === 1).length;
    if (r) for (const x of raw) if (day(x.date) >= d && !/取|除/.test(x.pos)) { N--; if (num(x.pos) === 1) W--; }   // そのレースより後の成績は、なかったことにする
    const P = raw.map((x) => readRun(x, birth)).filter((q) => q && q.d < d);
    return { e, h, P, N: max(0, N), W: max(0, W), age, kg: num(e.kg), bw: num(m[0]), dbw: m.length > 1 ? num(m[1].replace(')', '')) : null, no: e.no || null, jid: e.jid, j: e.j || '', tr: (e.tr || '') + '/' + (e.trb || '') };
  });
  return { L, race: { d, mo: Number(String(race.date).slice(5, 7)), v: race.place, s: race.surf === '芝' ? 0 : 1, dist: Number(race.dist), g: going != null ? going : GOING[String(race.going || '良')[0]] || 0, cls: cls || 'G1', n: L.length } };
}

const soft = (s) => { const m = max(...s), e = s.map((x) => exp(x - m)), z = sum(e); return e.map((x) => x / z); };
/** 馬単・3連単の売れ方 → 1着に買われた割合（馬番ごと） */
function pool(rows, k) {
  const a = {}; let t = 0;
  for (const r of rows || []) { const o = r[k]; if (o) { a[r[0]] = (a[r[0]] || 0) + 1 / o; t += 1 / o; } }
  return t ? { a, t, n: rows.length } : null;
}

/** 3着までに入る割合（1着・2着・3着の順に、残った馬の中で選ぶ） */
export function topThree(s, lam) {
  const m = max(...s), E = lam.map((k) => s.map((x) => exp(k * (x - m)))), n = s.length, z = E.map(sum), p1 = E[0].map((x) => x / z[0]), out = [...p1];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    if (i === j) continue;
    const p = p1[i] * E[1][j] / (z[1] - E[1][i]); out[j] += p;
    const r = z[2] - E[2][i] - E[2][j]; if (r > 0) for (let k = 0; k < n; k++) if (k !== i && k !== j) out[k] += p * E[2][k] / r;
  }
  return { p1, p3: out };
}

/**
 * 予想する。model＝model.json・race＝レースの JSON・o＝{ cls（格）, odds（odds/<rid>.json）, going（0〜3） }
 * → { kind, list（勝つ割合の高い順）, race } list の1頭＝{ e, no, p（勝つ割合）, p3（3着までに入る割合）, ab（①だけの割合）, mk（みんなの割合。オッズが無ければ null）, mark, parts（組ごとの点）, ... }
 * kind＝'none'（オッズの前）/'yoso'（予想オッズ）/'win'（単勝）/'all'（単勝＋馬単＋3連単）
 */
export function predict(model, race, o = {}) {
  const { L, race: R } = readRace(race, o.cls, o.going);
  if (L.length < 2) return null;
  const T = model.T, X = feats(T, R, L), A = X.map((x) => x.map((v, k) => model.b[k] * (v - model.mu[k]) / model.sd[k])), s = A.map(sum), av = FEATS.map((_, k) => sum(A.map((a) => a[k])) / L.length);
  const od = race.odds || null, yoso = !!od && od.kind === 'yoso', win = L.map((r) => { const w = od && (yoso ? od.winH && od.winH[r.e.hid] : od.win && r.no && od.win[String(r.no)]); return w && w[0] ? w : null; });
  const has = win.filter(Boolean).length >= L.length * 0.6;
  let kind = 'none', z = s.map((x) => x * model.mix.none[0]), mk = null;
  if (has) {
    const q = win.map((w) => (w ? 1 / w[0] : 1 / 400)), t = sum(q), lq = q.map((x) => log(x / t)), c = model.mix.win;
    mk = q.map((x) => x / t); kind = yoso ? 'yoso' : 'win';
    const zw = s.map((x, i) => c[0] * x + c[1] * lq[i]);
    if (yoso) { const mid = (v) => sum(v) / v.length, a = mid(z), b = mid(zw); z = z.map((x, i) => 0.5 * (x - a) + 0.5 * (zw[i] - b)); } else z = zw;   // 予想オッズは本当の売れ方ではないので、半分だけ使う
    const ex = !yoso && o.odds ? pool(o.odds.exa, 2) : null, tr = !yoso && o.odds ? pool(o.odds.tri, 3) : null, a = model.mix.all;
    if (a && ex && tr && ex.n >= L.length * (L.length - 1) * 0.9 && tr.n >= L.length * (L.length - 1) * (L.length - 2) * 0.9) {
      const g = (P, r) => max((P.a[r.no] || 0) / P.t, 1e-5), ze = L.map((r) => log(g(ex, r))), zt = L.map((r) => log(g(tr, r)));
      z = s.map((x, i) => a[0] * x + a[1] * lq[i] + a[2] * ze[i] + a[3] * zt[i]); kind = 'all';
      const m3 = soft(L.map((_, i) => (a[1] * lq[i] + a[2] * ze[i] + a[3] * zt[i]) / (a[1] + a[2] + a[3]))); mk = m3;
    }
  }
  const { p1, p3 } = topThree(z, model.lam), ab = soft(s.map((x) => x * model.mix.none[0]));
  const list = L.map((r, i) => {
    const parts = {}, by = {};
    FEATS.forEach((k, j) => { const c = A[i][j] - av[j]; by[k] = c; parts[GOF[k]] = (parts[GOF[k]] || 0) + c; });
    return { e: r.e, hid: r.e.hid, no: r.no, nm: r.e.nm, p: p1[i], p3: p3[i], z: z[i], ab: ab[i], mk: mk ? mk[i] : null, odds: win[i] ? win[i][0] : null, pop: win[i] ? win[i][1] : null, parts, by, x: Object.fromEntries(FEATS.map((k, j) => [k, X[i][j]])), r, st: r.m.s };
  });
  list.sort((a, b) => b.p - a.p);
  const rank = (k, f) => { [...list].sort((a, b) => f(b) - f(a)).forEach((x, i) => { x[k] = i + 1; }); };
  rank('rk', (x) => x.p); rank('abRk', (x) => x.ab); if (mk) rank('mkRk', (x) => x.mk);
  marks(list, !!mk);
  return { kind, list, race: R, nf: list.length ? list[0].r.m.nf : 0 };
}

/** ◎○▲△☆：勝つ割合の高い順に◎○▲、つぎの2頭が△。☆＝人気のわりに①の点が高い馬（いちばん差のある1頭だけ） */
function marks(list, has) {
  list.forEach((x, i) => { x.mark = i === 0 ? '◎' : i === 1 ? '○' : i === 2 ? '▲' : i < 5 ? '△' : ''; });
  if (!has) return;
  const c = list.filter((x) => x.rk > 3 && x.ab >= 0.04 && x.mkRk - x.abRk >= 3).sort((a, b) => log(b.ab / b.mk) - log(a.ab / a.mk))[0];
  if (c) c.mark = '☆';
}

/** 仮のレースを n 回走らせる → 着順の数え上げ（1着・2着・3着・4着以下）と、組み合わせの回数 */
export function simulate(list, lam, n = 10000, rnd = Math.random) {
  const m = list.length, z = list.map((x) => x.z), M = max(...z), E = lam.map((k) => z.map((x) => exp(k * (x - M)))), cnt = list.map(() => [0, 0, 0]), pair = new Map(), tri = new Map();
  for (let t = 0; t < n; t++) {
    const got = [];
    for (let j = 0; j < 3 && j < m; j++) {
      const e = E[j]; let tot = 0; for (let i = 0; i < m; i++) if (!got.includes(i)) tot += e[i];
      let r = rnd() * tot, pick = -1; for (let i = 0; i < m; i++) { if (got.includes(i)) continue; pick = i; r -= e[i]; if (r <= 0) break; }
      got.push(pick); cnt[pick][j]++;
    }
    const a = got.slice(0, 2).sort((x, y) => x - y).join(), b = [...got].sort((x, y) => x - y).join(); pair.set(a, (pair.get(a) || 0) + 1); tri.set(b, (tri.get(b) || 0) + 1);
  }
  const top = (M2) => [...M2].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, c]) => ({ who: k.split(',').map((i) => list[i]), p: c / n }));
  return { n, cnt, pair: top(pair), tri: top(tri) };
}

let loading = null;
/** model.json を読む（1回だけ） */
export function loadModel(base = new URL('.', import.meta.url).href) {
  loading ||= fetch(base + 'model.json?v=1').then((r) => { if (!r.ok) throw new Error('model ' + r.status); return r.json(); }).catch((e) => { loading = null; throw e; });
  return loading;
}

/** 一覧の行の格 → 計算に使う格 */
export function classOf(row) {
  const g = String((row && row.gr) || 'G1');
  return { G1: 'G1', G2: 'G2', G3: 'G3', L: 'L', OP: 'OP', オープン: 'OP' }[g] || (/3勝/.test(g) ? 'C3' : /2勝/.test(g) ? 'C2' : /1勝/.test(g) ? 'C1' : 'OP');
}

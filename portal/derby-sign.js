// XEVARION II — ホームとアプリの一覧の MagiDerby の札（2026-11-23 ご回答「札だけ入れる」・初代 home-mate.js の derbySale／derbyPayN を写したもの）
//
// ・発売中 … 発売中の GⅠ（レースの前の水曜 0:00〜発走の2分前。枠順の発表前も）がある → 金色の札と輪
//   締切間近 … 締切まで6時間を切った → 赤い札に残り時間（あと○時間○分）
// ・結果 n … 買った馬券のうち、結果が出たのに MagiDerby でまだ確かめていない枚数（MagiDerby で押して確かめると払い戻し）
// ・GⅠ の一覧（derby/index.json＝初代の置き場をそのまま）は、札を出す画面が見えているあいだ10分ごとに読む。
//   MagiDerby の控え（x2a.derby.c:index.json）も使う。馬券は II の記録 derby（core/appdata.js）
// ★ 見た目だけ（買えるかどうかの判定は MagiDerby がサーバーの時刻でする）。
//   発売の決まりは apps/derby/js/md-data.js（saleBack）・md-net.js（N.saleWins）と同じ。片方を変えたらもう一方も
import * as store from '../core/store.js';
import * as power from '../core/power.js';
import { serverNow } from '../core/clock.js';

const OLD_URL = 'https://raw.githubusercontent.com/merurungx-glitch/xevarion/magiscope-data/derby/';   // 前のPCの置き場
// ★ 2026-12-24 ご指定「東京大賞典も買えるように」：地方競馬の大きなレース（tools/nar.py）。md-net.js の N.withNar・N.isNar と同じ決まり
const NAR_URL = 'https://raw.githubusercontent.com/merurungx-glitch/xevarion2/derby-nar/';
const at = (k, url) => { try { const o = localStorage.getItem('x2a.derby.' + k); if (o) return String(o).replace(/\/?$/, '/'); } catch {} return url; };
const narBase = () => at('nar', NAR_URL);
const oldBase = () => at('base', OLD_URL);
const isNar = (rid) => Number(String(rid || '').slice(4, 6)) > 10;
export function withNar(j, n) {
  if (n && n.full) return mix(n, j);   // ★ 2026-12-28 開発のPCの一覧に JRA のぶんもそろっている（取るPCを切りかえたあと・md-net.js の N.full と同じ）
  const L = ((n && n.races) || []).filter((r) => r && r.nm && r.date);
  if (!j || !L.length) return j;
  const y = (r) => String(r.date).slice(0, 4) === String(j.year);
  return { ...j, races: [...j.races, ...L.filter(y)].sort((a, b) => String(a.date).localeCompare(String(b.date))), old: L.filter((r) => !y(r)) };
}
// ★ 2026-12-31 切りかえたあとも、前のPCの一覧のほうが進んでいるレースは、そちらの行を使う（どちらかのPCが動いていれば届く。md-net.js の N.mix と同じ決まり）
const viaOld = new Set();
function mix(n, j) {
  viaOld.clear();
  if (!j || j.year !== n.year) return n;
  const rk = (r) => ({ entry: 1, draw: 2, result: 4 }[r.st] || 0) - (r.part ? 1 : 0);
  const pick = (L, M) => (L || []).map((r) => {
    const q = (M || []).find((x) => x.rid && (r.rid ? x.rid === r.rid : x.nm === r.nm && x.date === r.date));
    return q && rk(q) > rk(r) ? (viaOld.add(q.rid), q) : r;
  });
  const o = { ...n, races: pick(n.races, j.races), follow: pick(n.follow, j.follow) };
  const have = new Set(allRaces(o).map((r) => r.rid));
  for (const q of j.follow || []) if (q.rid && !have.has(q.rid) && Date.now() < dayAt(q.date) + 3 * DAY) { viaOld.add(q.rid); o.follow.push(q); }   // 前のPCだけが見つけた注目馬のレース
  return o;
}
async function fetchIdx(base) {
  try {
    const r = await fetch(base + 'index.json?t=' + Math.floor(Date.now() / 300000), { cache: 'no-cache' });
    const j = r.ok && await r.json();
    if (Array.isArray(j?.races)) return j;
  } catch {}
  return null;
}
/** 2つの置き場の一覧を読んで、手元に控えて、合わせる（どちらも読めなければ null） */
async function load() {
  const [j, n] = await Promise.all([fetchIdx(oldBase()), fetchIdx(narBase())]);
  if (n) cset('nar.json', n);
  if (j) cset((n || cget('nar.json')?.data)?.full ? 'old.json' : 'index.json', j);
  return j || n ? withNar(j, n || cget('nar.json')?.data) : null;
}
const SOON = 6 * 3600000;      // 締切まで6時間を切ったら「締切間近」
const EVERY = 10 * 60000;      // 一覧を読みなおす間（10分）
const JST = 9 * 3600000;
export const SHORT = {
  '優駿牝馬': 'オークス', '東京優駿': '日本ダービー', '天皇賞（春）': '天皇賞・春', '天皇賞（秋）': '天皇賞・秋',
  'フェブラリーステークス': 'フェブラリーS', 'スプリンターズステークス': 'スプリンターズS', 'マイルチャンピオンシップ': 'マイルCS',
  'ジャパンカップ': 'ジャパンC', 'チャンピオンズカップ': 'チャンピオンズC', '阪神ジュベナイルフィリーズ': '阪神JF',
  '朝日杯フューチュリティステークス': '朝日杯FS', 'ホープフルステークス': 'ホープフルS', 'NHKマイルカップ': 'NHKマイルC',
  'ヴィクトリアマイル': 'ヴィクトリアM',
};

let idx = null;
let lastFetch = 0;
let timer = 0;
let offs = [];
const subs = new Set();

function fromCache() {
  const n = cget('nar.json')?.data;
  const j = withNar((n?.full && cget('old.json') || cget('index.json'))?.data, n);
  if (Array.isArray(j?.races)) idx = j;
}

async function refresh(force) {
  if (!force && Date.now() - lastFetch < EVERY - 5000) return;
  if (navigator.onLine === false || document.hidden) return;
  lastFetch = Date.now();
  idx = await load() || idx;
  emit();
}

/** GⅠ（races）・GⅡ（g2・★ 2026-12-30）・注目馬のレース（follow・★ 2026-11-30 ご指定「レジューノワールが出場するレースも購入できるように」） */
export const allRaces = (index) => ['races', 'g2', 'follow', 'old'].flatMap((k) => (index && index[k]) || []);
/** 注目馬で選んだ、GⅠ・GⅡ ではないレースか */
export const starRace = (r) => !!(r.gr && r.gr !== 'G2' && r.fh?.length);
/** いま手元にある一覧（ホームの大きなレースの飾り＝portal/gp.js が使う） */
export const index = () => { if (!idx) fromCache(); return idx; };

/** 発売中の GⅠ・注目馬のレース（無ければ null）。index＝derby/index.json・t＝いまの時刻（ms） */
export function saleOf(index, t) {
  for (const r of allRaces(index)) {
    if (!r || !r.rid || (r.st !== 'draw' && r.st !== 'entry') || !r.date) continue;   // 枠順の発表前（entry）も馬名で買える
    const d = String(r.date).split('-').map(Number);
    const p = String(r.post || '15:40').split(':').map(Number);
    const day0 = Date.UTC(d[0], d[1] - 1, d[2]) - JST;
    const close = day0 + (p[0] * 60 + p[1]) * 60000 - 120000;                          // 締切＝発走の2分前
    const wd = new Date(Date.UTC(d[0], d[1] - 1, d[2])).getUTCDay();
    const back = ((wd - 3 + 7) % 7) || 7;                                               // レースの前の水曜 0:00 から
    if (t >= day0 - back * 86400000 && t < close) return { nm: r.nm, short: starRace(r) ? `⭐${r.fh[0]}` : r.sn || SHORT[r.nm] || r.nm, soon: close - t <= SOON, left: close - t };
  }
  return null;
}

let recStr;
let recTk = null;
/** 馬券（記録 derby の tk）。同じ記録なら読みなおさない */
export function tickets() {
  let s = null;
  try { s = store.get('derby'); } catch { return null; }
  if (s !== recStr) {
    recStr = s;
    try { const o = typeof s === 'string' ? JSON.parse(s) : s; recTk = o && typeof o.tk === 'object' ? o.tk : null; } catch { recTk = null; }
  }
  return recTk;
}
// ★ 2026-12-28 年が変わると、一覧は新しい年のレースに入れかわる → 一覧に無い（前の年の）券は、先取りした控えに全頭の結果があれば「結果が出た」とみなす（md-bet.js の B.settle と同じ）
const fin = new Set();
const done = (rid) => { if (!fin.has(rid)) { const d = cget('race/' + rid + '.json')?.data; if (d?.result && !partial(d)) fin.add(rid); } return fin.has(rid); };
/** 結果が出て、まだ確かめていない馬券の数。tk＝記録の馬券・index＝derby/index.json */
export function resultsOf(tk, index) {
  if (!tk || typeof tk !== 'object') return 0;
  const byRid = {};
  for (const r of allRaces(index)) if (r && r.rid) byRid[r.rid] = r;
  let n = 0;
  for (const k of Object.values(tk)) {
    if (!k) continue;
    if (k.st === 'ready') n++;
    else if (k.st === 'open' && (byRid[k.rid] ? byRid[k.rid].st === 'result' : done(k.rid))) n++;
  }
  return n;
}

/** いまの札 { sale: { nm, short, soon, left } | null, res: 数, sig } */
export function sign() {
  let sale = null;
  let res = 0;
  try { sale = saleOf(idx, serverNow()); res = resultsOf(tickets(), idx); } catch (e) { console.warn('derby-sign', e); }
  const sig = (sale ? sale.nm + (sale.soon ? ':' + Math.ceil(sale.left / 60000) : '') : '') + '|' + res;
  return { sale, res, sig };
}

/** 残り時間 →「あと3時間20分」「あと45分」 */
export function leftStr(ms) {
  const m = Math.max(0, Math.ceil(ms / 60000));
  return m >= 60 ? Math.floor(m / 60) + '時間' + (m % 60 ? (m % 60) + '分' : '') : m + '分';
}

function emit() {
  if (!subs.size) return;
  const s = sign();
  for (const fn of subs) { try { fn(s); } catch (e) { console.error(e); } }
}

function start() {
  fromCache();
  offs = [
    store.on('derby', emit),                                                   // MagiDerby で確かめた・同期で券が届いた
    power.onVisible((v) => { if (v) { fromCache(); emit(); refresh(false); } }),
  ];
  timer = setInterval(() => { emit(); refresh(false); }, 60000);              // 1分ごとに描きなおす（残り時間）・10分ごとに読む
  refresh(false);
}
function stop() {
  clearInterval(timer);
  offs.forEach((f) => f());
  offs = [];
}

// ══ ★ 2026-11-30 夜 ご指定「MagiDerby の結果はオフラインでも開けるように、オンライン時に II にログインした際に、
//      MagiDerby を開いていなくても自動で取得できるように」══
//   → サインインしていて通信できるとき（起動・サインイン・通信がもどったとき・30分ごと）に、MagiDerby の控え（x2a.derby.c:*）へ先に入れておく
//     ・index.json（GⅠ と注目馬のレースの一覧）
//     ・race/<id>.json … ① まだ精算していない馬券のレース ② 結果が出たレース（この3週間）③ これから9日のレース（出馬表）
//     ・馬券を持っている人は、MagiDerby のアプリのファイルも端末に入れる（配った版の Service Worker の「app:derby」・まだなら）
//   控えの形 { at, data }・大きさの上限（150万字・古いレースの控えから消す）・「確定したレース（全頭の結果）は取り直さない」は
//   MagiDerby（apps/derby/js/md-net.js の cset・cMake・N.partial）と同じ。片方を変えたらもう一方も
const CK = 'x2a.derby.c:';
const CACHE_MAX = 1500000;
const PF_EVERY = 30 * 60000;
const DAY = 86400000;
let pfBusy = false;
let pfLast = 0;
let pfStarted = false;

const base = (rid) => (isNar(rid) || (!viaOld.has(rid) && cget('nar.json')?.data?.full) ? narBase() : oldBase());   // full＝JRA のぶんも開発のPCの置き場から
function cget(k) { try { const r = localStorage.getItem(CK + k); return r ? JSON.parse(r) : null; } catch { return null; } }
function cMake(need, keep) {
  const L = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const x = localStorage.key(i);
      if (!x || x.indexOf(CK) !== 0) continue;
      const r = localStorage.getItem(x) || '', m = r.slice(0, 40).match(/"at":(\d+)/);
      L.push({ key: x, len: r.length, at: m ? Number(m[1]) : 0 });
    }
  } catch {}
  let over = L.reduce((t, x) => t + (x.key === keep ? 0 : x.len), 0) + need - CACHE_MAX;
  if (over <= 0) return;
  L.filter((x) => x.key !== keep && x.key.indexOf(CK + 'race/') === 0).sort((a, b) => a.at - b.at).forEach((x) => {
    if (over <= 0) return;
    try { localStorage.removeItem(x.key); over -= x.len; } catch {}
  });
}
function cset(k, data) {
  const s = JSON.stringify({ at: Date.now(), data });
  cMake(s.length, CK + k);
  try { localStorage.setItem(CK + k, s); return true; } catch {}
  try { cMake(s.length + CACHE_MAX / 2, CK + k); localStorage.setItem(CK + k, s); return true; } catch { return false; }
}
const partial = (race) => { const res = race && race.result; if (!res) return false; if (res.part) return true; const need = race.heads || 0; return need > 0 && (res.rows || []).length < need; };
const dayAt = (date) => { const d = String(date || '').split('-').map(Number); return Date.UTC(d[0], d[1] - 1, d[2]) - JST; };

/** 先に取っておくレース：Map(rid → 結果が出ているか) */
function wanted(index, tk, t) {
  const out = new Map();
  const by = {};
  for (const r of allRaces(index)) if (r && r.rid) by[r.rid] = r;
  if (tk) for (const k of Object.values(tk)) if (k && k.rid && (k.st === 'open' || k.st === 'ready')) out.set(k.rid, by[k.rid] ? by[k.rid].st === 'result' : done(k.rid));
  for (const r of Object.values(by)) {
    if (!r.date) continue;
    const d0 = dayAt(r.date);
    if (r.st === 'result' && t - d0 < 21 * DAY) out.set(r.rid, true);
    else if ((r.st === 'entry' || r.st === 'draw') && d0 - t < 9 * DAY && d0 + DAY > t) out.set(r.rid, false);
  }
  return out;
}

async function getRace(rid) {
  const r = await fetch(base(rid) + 'race/' + rid + '.json?t=' + Math.floor(Date.now() / 60000), { cache: 'no-cache' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

/** 先取り（1回）。force＝間をあけずに（サインインした・通信がもどった） */
export async function prefetch({ force = false } = {}) {
  if (pfBusy || !store.userId() || navigator.onLine === false) return false;
  if (!force && Date.now() - pfLast < PF_EVERY - 5000) return false;
  pfBusy = true;
  pfLast = Date.now();
  try {
    const j = await load();
    if (!j) return false;
    idx = j;
    emit();
    const tk = tickets();
    const now = serverNow();
    for (const [rid, fin] of wanted(j, tk, now)) {
      const c = cget('race/' + rid + '.json');
      if (c && c.data && (fin ? c.data.result && !partial(c.data) : Date.now() - (c.at || 0) < 3600000)) continue;   // 確定した控え・1時間以内の控えはそのまま
      try {
        const d = await getRace(rid);
        if (d) cset('race/' + rid + '.json', d);
      } catch { /* 出馬表がまだ（404）など：次の回に */ }
      if (navigator.onLine === false) break;
    }
    if (tk && Object.keys(tk).length) appFiles();
    return true;
  } catch (e) {
    console.warn('derby prefetch', e);
    return false;
  } finally { pfBusy = false; }
}
/** MagiDerby のアプリのファイルを端末に（配った版だけ・まだ全部は入っていないとき） */
async function appFiles() {
  try {
    const swc = await import('../core/swc.js');
    if (!swc.enabled()) return;
    const s = await swc.ask({ t: 'status' });
    const g = s && s.groups && s.groups['app:derby'];
    if (g && g.have < g.n) await swc.ask({ t: 'get', groups: ['app:derby'] });
  } catch (e) { console.warn('derby app files', e); }
}
/** 起動のあとに1回だけ呼ぶ（core/boot.js）：サインイン・通信がもどったとき・30分ごとに先取り */
export function startPrefetch(onAccount) {
  if (pfStarted) return;
  pfStarted = true;
  setTimeout(() => prefetch({ force: true }), 6000);   // 起動の読みこみとぶつけない
  window.addEventListener('online', () => setTimeout(() => prefetch({ force: true }), 3000));
  setInterval(() => { if (!document.hidden) prefetch(); }, PF_EVERY);
  if (onAccount) onAccount((u) => { if (u) setTimeout(() => prefetch({ force: true }), 4000); });
}

/** 札が変わったら知らせる（すぐ1回呼ぶ）。止める関数を返す */
export function onSign(fn) {
  subs.add(fn);
  if (subs.size === 1) start();
  try { fn(sign()); } catch (e) { console.error(e); }
  return () => {
    subs.delete(fn);
    if (!subs.size) stop();
  };
}

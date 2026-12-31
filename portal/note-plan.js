// XEVARION II — 端末への通知の予定（★ 2026-12-28 ご提案「通知を端末に送ることが可能になったので、必要なもので使っても（それぞれオンオフ可能）」）
//
// ・種類（KINDS）：毎日の受け取り忘れ・MagiLex の復習・イベントとガチャ・プレゼント・誕生日・MagiDerby・新しい版。MagiLink のメッセージだけは portal/link-sign.js
// ・しくみ：この端末で「いつ・だれが・何を言うか」の予定（build）を作り、送信役（Cloudflare・tools/push-worker/worker.js の /plan）に預ける
//   → 送信役が5分ごとに見て、時刻になったものを届ける。II を閉じていても届く
//   → 受け取ったあと（ログインボーナスなど）は、予定を作りなおして預けなおす（裏にまわったとき・5分ごと・変わったときだけ送る）
//   → 同じ人のほかの端末で受け取りずみのものは、送信役が「すんだ印」（done）を見てやめる
// ・送信役が新しくない・時計が動いていない・使えない端末：II をひらいているあいだだけ、この端末の時計で知らせる（mode＝'open'）
// ・設定（notePref）と印（notePlan）は、この端末・このアカウントだけ（同期しない）。画面は portal/notify.js
// ★ 文には、あなたの名前を入れない（送信役がしばらく預かるため）。まだ始まっていないものの名前は、画面に出さない（upcoming は種類だけ）
import * as store from '../core/store.js';
import * as push from '../core/link-push.js';
import * as account from '../core/account.js';
import * as daily from '../core/daily.js';
import * as mail from '../core/mail.js';
import * as bond from '../core/bond.js';
import * as chara from '../core/chara.js';
import { EVENTS, HALF } from '../core/event.js';
import { GACHAS } from '../core/gacha.js';
import { LEX_KEYS, lexDay } from '../core/appdata.js';
import { BDAY } from '../core/lines-data.js';
import { serverNow } from '../core/clock.js';
import { BUILD } from '../core/config.js';
import { index as raceIndex, allRaces, starRace, tickets } from './derby-sign.js';
import { NOTE } from './note-lines.js';

store.define('notePref', { sync: false, def: null });   // { k: { 種類: 1 }, h: 知らせる時刻, q: 夜は鳴らさない }
store.define('notePlan', { sync: false, def: null });   // 送信役に預けた予定の印 { sig, at }

export const KINDS = ['daily', 'lex', 'event', 'gift', 'bday', 'derby', 'ver'];
export const HOURS = [8, 12, 18, 20, 22];

const HR = 3600000, JST = 9 * HR, DAY = 86400000, MIN = 60000;
const SPAN = 45 * DAY;      // この先、何日ぶんを預けるか
const MAX = 24;             // いちどに預ける数（送信役の決まりと同じ）
const day0 = (t) => Math.floor((t + JST) / DAY) * DAY - JST;                       // その日の 0:00（日本の時刻）
const dkey = (t) => new Date(t + JST).toISOString().slice(0, 10);

// ---- 設定 ----
export const pref = () => { const p = store.get('notePref') || {}; return { k: { ...(p.k || {}) }, h: HOURS.includes(p.h) ? p.h : 20, q: p.q !== 0 }; };
const save = (p) => { store.set('notePref', { k: p.k, h: p.h, q: p.q ? 1 : 0 }); later(); };
export function setKind(k, on) { const p = pref(); if (on) p.k[k] = 1; else delete p.k[k]; save(p); }
export function setHour(h) { save({ ...pref(), h }); }
export function setQuiet(q) { save({ ...pref(), q: !!q }); }
const lexUsed = () => LEX_KEYS.some((k) => Object.keys(store.get(k)?.days || {}).length);
const derbyUsed = () => !!Object.keys(tickets() || {}).length;
/** まとめてオンにする組（使ったことのないアプリのものと、新しい版は、オフのまま） */
export const starter = () => ({ daily: 1, event: 1, gift: 1, bday: 1, ...(lexUsed() ? { lex: 1 } : {}), ...(derbyUsed() ? { derby: 1 } : {}) });
export function turnOnStarter() { save({ ...pref(), k: starter() }); }
export function turnOffAll() { save({ ...pref(), k: {} }); }
export const allowed = () => 'Notification' in window && Notification.permission === 'granted';
export const active = () => allowed() && KINDS.some((k) => pref().k[k]);

// ---- 予定を作る ----
const names = (l) => (l.length > 2 ? `「${l[0]}」ほか${l.length - 1}つ` : l.map((x) => `「${x}」`).join('と'));
/** この時刻に、復習の時期が来ている問題の数（MagiLex の全科目） */
export function lexDue(t) {
  let n = 0;
  for (const k of LEX_KEYS) for (const r of Object.values(store.get(k)?.q || {})) if (r && r.n > 0 && (r.due || 0) <= t) n++;
  return n;
}
/** 最後に MagiLex で解いた日から、30日より長くたっていたら、復習の知らせは出さない */
const lexFresh = (now) => { const from = dkey(now - 30 * DAY); return LEX_KEYS.some((k) => Object.entries(store.get(k)?.days || {}).some(([d, n]) => n > 0 && d >= from)); };
const leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
/** つぎの m月d日 の 0:00（きょうをふくむ。2/29 は、うるう年でなければ 2/28） */
function nextDate(now, m, d) {
  const y0 = new Date(now + JST).getUTCFullYear();
  const f = (y) => Date.UTC(y, m - 1, m === 2 && d === 29 && !leap(y) ? 28 : d) - JST;
  return f(y0) >= day0(now) ? f(y0) : f(y0 + 1);
}
const raceAt = (r) => { const d = String(r.date).split('-').map(Number), p = String(r.post || '15:40').split(':').map(Number); return Date.UTC(d[0], d[1] - 1, d[2]) - JST + (p[0] * 60 + p[1]) * MIN; };
const raceName = (r) => (starRace(r) ? `${r.fh[0]}のレース` : r.nm);

/** これから知らせるもの → { items: [{ t 時刻, k 種類, n 見出し, b 文, g ひらく画面, i 絵の子, x すんだ印 }], done: [すんだ印] } */
export function build(now = serverNow()) {
  const p = pref(), on = (k) => !!p.k[k], out = [], done = [];
  const main = chara.partner(), base = main ? bond.baseId(main.id) : '';
  const L = NOTE[base] || NOTE._;
  const me = main ? chara.byId(base)?.name || main.name : 'XEVARION II';
  const put = (t, k, b, g, { x = '', n = me, i = main ? main.id : '' } = {}) => { if (t > now && t < now + SPAN) out.push({ t, k, n, b, g, i, x }); };
  /** 夜は鳴らさない：23時〜朝7時 → 朝7時 */
  const calm = (t) => { if (!p.q) return t; const h = (t - day0(t)) / HR; return h >= 23 ? day0(t) + DAY + 7 * HR : h < 7 ? day0(t) + 7 * HR : t; };

  // 毎日：その日の知らせる時刻に、まだ受け取っていないとき（きょう・あした・あさって・3日後・1週間後・2週間後。ひらくたびに作りなおす）
  const today = dkey(now), lb = daily.logbo(now), M = daily.missions(now);
  if (lb.claimed && !M.ready) done.push('D' + today);
  if (lexDay(today) >= 10) done.push('L' + today);
  const lex = on('lex') && lexFresh(now);
  for (const n of [0, 1, 2, 3, 7, 14]) {
    const t = day0(now) + n * DAY + p.h * HR, d = dkey(t);
    const due = lex && !(n === 0 && lexDay(today) >= 10) ? lexDue(t) : 0;
    const b = !on('daily') ? '' : n >= 7 ? L.back : n > 0 || !lb.claimed ? L.day[Math.floor((t + JST) / DAY) % L.day.length] : M.ready ? L.rest : '';
    if (b) put(t, 'daily', due ? `${b}\nMagiLex の復習も ${due}問あります。` : b, n === 0 && lb.claimed ? 'home/missions' : 'home', { x: 'D' + d });
    else if (due) put(t, 'lex', L.lex.replace('{n}', due), 'app/lex', { x: 'L' + d });
  }

  // イベントとガチャ：始まったとき・終わる前の日の19時（同じ時刻のものは、1つにまとめる）
  if (on('event')) {
    const all = [...EVENTS.map((e) => ({ n: e.name, s: e.start, e: e.end, g: 'event' })), { n: HALF.name, s: HALF.start, e: HALF.end, g: 'half' },
      ...GACHAS.filter((g) => g.kind === 'fest').map((g) => ({ n: g.name, s: Date.parse(g.start), e: Date.parse(g.end), g: 'gacha' }))];
    const box = new Map();
    const into = (t, w, e) => { const key = t + w, o = box.get(key) || { t, w, l: [], g: e.g }; o.l.push(e.n); box.set(key, o); };
    for (const e of all) {
      if (e.s > now) into(calm(e.s), 'on', e);
      const t = day0(e.e - 1000) - DAY + 19 * HR;
      if (t > e.s) into(t, 'end', e);
    }
    for (const o of box.values()) put(o.t, 'event', L[o.w].replace('{x}', names(o.l)), o.g);
  }

  // プレゼント：版といっしょに配るもの（時刻になったら届く）・受け取り期限の前の日の19時
  if (on('gift')) {
    for (const m of mail.EVENT_MAILS) if (m.at > now) put(calm(m.at), 'gift', L.gift.replace('{x}', names([m.title])), 'home/mail', { x: 'N' + m.id });
  }
  const box = new Map();
  for (const m of mail.list()) {
    if (m.claimed && now - m.at < 3 * DAY) done.push('N' + m.id);
    if (!m.until) continue;
    const t = day0(m.until - 1000) - DAY + 19 * HR, o = box.get(t) || { t, l: [] };
    if (!m.claimed) o.l.push(m.title);
    box.set(t, o);
  }
  for (const o of box.values()) {
    if (o.t < now) continue;
    if (!o.l.length) done.push('M' + dkey(o.t)); else if (on('gift')) put(o.t, 'gift', L.gifte.replace('{x}', names(o.l)), 'home/mail', { x: 'M' + dkey(o.t) });
  }

  // 誕生日：その日の朝8時（会っている子だけ・その子から）と、あなたの誕生日
  if (on('bday')) {
    for (const [id, [m, d]] of Object.entries(bond.BIRTHDAY)) {
      const c = chara.CHARS.find((v) => (v.id === id || v.base === id) && chara.owned(v.id));
      if (c && BDAY[id]) put(nextDate(now, m, d) + 8 * HR, 'bday', BDAY[id][0].replace(/、?\{name\}/g, ''), 'lobby/' + c.id, { n: chara.byId(id).name, i: c.id });
    }
    const b = bond.playerBirthday();
    if (b) put(nextDate(now, b.m, b.d) + 8 * HR, 'mybd', L.pb, 'home');
  }

  // MagiDerby：前の日の19時・締切の30分ほど前（まだ買っていないレース）／発走の30分あと（買ったレース）。GⅡ は数が多いので、締切の前は知らせない
  const mine = new Set(Object.values(tickets() || {}).filter((k) => k && k.st !== 'void').map((k) => k.rid));
  for (const r of allRaces(raceIndex())) {
    if (!r || !r.date || !r.nm || r.st === 'result') continue;
    const at = raceAt(r);
    if (at < now - DAY || at > now + SPAN) continue;
    if (r.rid && mine.has(r.rid)) {
      done.push('R' + r.rid);
      if (on('derby')) put(at + 30 * MIN, 'derby', L.goal.replace('{x}', raceName(r)), 'app/derby');
    } else if (on('derby')) {
      const x = r.rid ? 'R' + r.rid : '';
      put(day0(at) - DAY + 19 * HR, 'derby', L.race.replace('{x}', raceName(r)), 'app/derby', { x });
      if (r.post && r.gr !== 'G2') put(at - 32 * MIN, 'derby', L.last.replace('{x}', raceName(r)), 'app/derby', { x });
    }
  }
  out.sort((a, b) => a.t - b.t);
  return { items: out.slice(0, MAX), done: [...new Set(done)].slice(0, 14) };
}
/** これから届くもの（種類と時刻だけ）[{ t, k }] */
export const upcoming = (n = 3) => (active() ? build().items.slice(0, n).map(({ t, k }) => ({ t, k })) : []);

// ---- 送信役に預ける ----
const VER_NOTE = { n: 'XEVARION II', b: '新しい版が出ました。ひらくと、新しくできることを見られます。' };
let mode = '';   // 'push'＝閉じていても届く・'open'＝ひらいているあいだだけ・''＝オフか、まだ分からない
export const modeNow = () => mode;
/** 送信役が、時刻の通知に対応していて、時計（Cron）も動いているか */
const alive = (j) => !!j && j.v >= 2 && Math.abs(Date.now() - (Number(j.cron) || 0)) < 2 * DAY;
let busy = null, dirty = false, waitT = 0;
const later = (ms = 1500) => { clearTimeout(waitT); waitT = setTimeout(() => sync(), ms); };
/** 予定を作りなおして、変わっていたら預ける */
export function sync(force = false) {
  if (busy) { dirty = true; return busy; }
  busy = run(force).catch((e) => console.warn('note-plan', e)).finally(() => { busy = null; for (const f of [...subs]) f(); if (dirty) { dirty = false; later(400); } });
  return busy;
}
const subs = new Set();
/** 預けおわった・ようすが変わった */
export const onChange = (fn) => { subs.add(fn); return () => subs.delete(fn); };
async function run(force) {
  const uid = store.userId(), here = () => store.userId() === uid;
  if (!uid) { mode = ''; disarm(); return; }
  const c = store.get('notePlan') || {};
  if (!active()) {
    mode = '';
    disarm();
    if (c.sig && push.hasServer()) { const r = await push.post('/plan', { dev: store.deviceId(), items: [] }); if (r.ok && here()) store.set('notePlan', null); }
    return;
  }
  const j = push.canPush() ? await push.info(force) : null;
  if (!here()) return;
  if (!j && c.sig && push.canPush()) { mode = 'push'; disarm(); return; }   // いまは通信できない：前に預けた予定のまま
  if (alive(j)) {
    const sub = await push.address();
    if (!here()) return;
    if (sub) {
      const p = pref(), b = build();
      const body = { dev: store.deviceId(), sub, items: b.items, done: b.done, v: p.k.ver ? BUILD : '', w: VER_NOTE, q: p.q ? 1 : 0 };
      const sig = hash(JSON.stringify(body));
      if (!force && c.sig === sig && Date.now() - (c.at || 0) < 7 * DAY) { mode = 'push'; disarm(); return; }
      const r = await push.post('/plan', body);
      if (!here()) return;
      if (r.ok) { store.set('notePlan', { sig, at: Date.now() }); mode = 'push'; disarm(); return; }
      if (r.error === 'net' && c.sig) { mode = 'push'; disarm(); return; }
    }
  }
  mode = 'open';
  arm();
}
const hash = (s) => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 33) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
/** サインアウトの前：この端末に、前の人の知らせが届きつづけないように */
export async function pause() {
  clearTimeout(waitT);
  disarm();
  const c = store.get('notePlan');
  if (!c?.sig || !push.hasServer()) return;
  store.set('notePlan', null);
  await push.post('/plan', { dev: store.deviceId(), items: [] });
}

// ---- ひらいているあいだの、この端末の時計（送信役がないとき） ----
let timer = 0, from = 0;   // from＝ここまでの時刻のぶんは、もう知らせた
function disarm() { clearTimeout(timer); timer = 0; from = 0; }
function arm() {
  clearTimeout(timer);
  const now = serverNow();
  from = from ? Math.min(now, Math.max(from, now - 10 * MIN)) : now;   // 10分より前のものは、いまさら出さない（端末がねむっていたとき）
  const l = build(from).items;   // 出す直前に作りなおす（受け取りずみのものは、もう入らない）
  from = now;
  for (const x of l) if (x.t <= now) io?.show(x);
  const next = l.find((x) => x.t > now);
  if (next) timer = setTimeout(arm, Math.min(next.t - now + 200, 30 * MIN));
}

/** ためしに1つ送る → 'push'（送信役から）・'open'（この端末で）・''（出せなかった） */
export async function tryOne() {
  const main = chara.partner(), base = main ? bond.baseId(main.id) : '';
  const x = { t: serverNow(), k: 'try', n: main ? chara.byId(base)?.name || main.name : 'XEVARION II', b: '通知のためし送りです。この形で届きます。', g: 'menu/notify', i: main ? main.id : '', x: '' };
  const j = push.canPush() ? await push.info() : null;
  if (j && j.v >= 2) {
    const sub = await push.address();
    if (sub) { const r = await push.post('/try', { dev: store.deviceId(), sub, item: x }); if (r.ok) return 'push'; }
  }
  return (await io?.osShow(x)) ? 'open' : '';
}

/** II をひらいたら、出したままの通知を片づける（Android のアイコンの数字は、残っている通知の数） */
async function tidy() {
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.();
    for (const n of (await reg?.getNotifications?.()) || []) if (String(n.tag).startsWith('x2note-') && n.tag !== 'x2note-try') n.close();
  } catch { /* 使えない端末 */ }
}

let io = null;
/** portal/link-sign.js から1回。io＝{ show(item) ひらいているときは札・裏のときは端末の通知, osShow(item) いつも端末の通知 } */
export function init(ui) {
  if (io) return;
  io = ui;
  const who = (u) => { clearTimeout(waitT); disarm(); mode = ''; if (u) later(20000); };   // 起動の読みこみ・ログインボーナスとぶつけない
  account.onChange(who);
  who(account.current());
  document.addEventListener('visibilitychange', () => { if (document.hidden) sync(); else { tidy(); later(5000); } });
  window.addEventListener('online', () => later(4000));
  setInterval(() => { if (!document.hidden && store.userId()) sync(); }, 5 * MIN);
}

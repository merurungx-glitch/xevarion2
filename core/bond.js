// XEVARION II — なかよし度・誕生日・時間と季節のあいさつ・アプリで応援（段階3・★ 2026-11-30 第8回のご回答「案のまま」）
//
// ・なかよし度：キャラごとに Lv.1〜10（ハート10個）。ポイントの合計で決まる（LV_PTS）。美月:Christmas・愛菜:Christmas は、もとの子と同じ（同じ子なので）
//     話す（ホーム・ロビーで押す）＋1（1人1日10まで）／その日のメインでログイン ＋2（1日1回）／
//     メインの子といっしょにアプリで遊ぶ ＋3（パーティーの結果・MagiLex で10問・MagiDerby の払い戻し・1日3回まで）／誕生日に話す ＋10（その日はじめて話したとき）
//     毎日遊ぶと、メインの子は約2か月で Lv.10（1日 14 ほど × 60日 ≒ 840）
//   上がるとふえるもの：Lv.2〜 セリフ（毎レベル）・Lv.3 呼び方・Lv.5 プロフィール（図鑑）・Lv.7 ロビーで特別な動き・Lv.10 手紙＋称号「○○の親友」＋金のハート
// ・誕生日（BIRTHDAY）：その日は、その子の特別なあいさつ・メール（持っている人 🎫3＋💎5・まだの人 🎫1・その日から7日）・ケーキの印・お知らせ・話すと ＋10
//   あなたの誕生日（メニューで月と日だけ・年は聞かない）：その日はメインの子がお祝い・メールで 🎫5（1年に1回）
// ・あいさつ：朝 5〜11時・昼 11〜17時・夕方 17〜21時・夜 21〜5時・季節の日（SEASONS）。日付と時刻は日本の時刻（サーバーの時計）
// ・セリフは core/lines-data.js。記録はアカウントで同期（キーは boot.js でこのファイルを読みこんで、同期の最初の読みこみより前に登録する）
//     bond     counter … ポイント（もとの子の id ごと・2台で同時に増やしても消えない）
//     bondDay  lww     … 今日の上限の数え { d: 日付, talk: { id: 回 }, bd: { id: 1 }（誕生日の＋10）, login: id, app: 回, pb: あなたの誕生日のお祝いを言った }
//     bondGot  flags   … 'title:<id>'（称号「○○の親友」・段階4の ID カードで使う）・'letter:<id>'（Lv.10 の手紙を読んだ）
//     bday     lww     … あなたの誕生日 { m, d }
import * as store from './store.js';
import * as chara from './chara.js';
import * as account from './account.js';
import { serverNow } from './clock.js';
import { addLocal } from './mail.js';
import { NICK, GREET, SEASON, BDAY, PBDAY, BOND, PROFILE, LETTER, CHEER, LINES } from './lines-data.js';
import './bond-keys.js';   // キー（bond・bondDay・bondGot・bday・greetSeen）は bond-keys.js（起動で登録）

// ── 表（第8回の案の数字） ──
/** Lv.1〜10 になるのに要るポイントの合計 */
export const LV_PTS = [0, 10, 30, 60, 110, 180, 280, 420, 600, 840];
export const MAX_LV = LV_PTS.length;
export const PTS = { talk: 1, login: 2, app: 3, bday: 10 };
export const CAP = { talk: 10, app: 3 };
/** 誕生日 [月, 日]（もとの子の id） */
export const BIRTHDAY = { miduki: [9, 15], yuzuha: [12, 22], minase: [8, 1], sui: [5, 20], mana: [3, 8], sana: [10, 10], yuduki: [11, 22], rion: [7, 24], takina: [6, 21], chihiro: [4, 12] };   // ★ 2026-12-02 紗奈 10/10・結月 11/22（ご回答）
/** 中秋の名月（お月見）の日。表に無い年は 9/15 */
const TSUKIMI = { 2026: [9, 25], 2027: [9, 15], 2028: [10, 3], 2029: [9, 22], 2030: [9, 12], 2031: [10, 1], 2032: [9, 19] };
/** 季節の日：id（lines-data.js の SEASON）・ホームの小さな飾り（icon）・名前 */
export const SEASONS = [
  { id: 'newyear', icon: '🎍', name: 'お正月', on: (m, d) => m === 1 && d <= 3 },
  { id: 'setsubun', icon: '👹', name: '節分', on: (m, d) => m === 2 && d === 3 },
  { id: 'valentine', icon: '🍫', name: 'バレンタイン', on: (m, d) => m === 2 && d === 14 },
  { id: 'hina', icon: '🎎', name: 'ひなまつり', on: (m, d) => m === 3 && d === 3 },
  { id: 'hanami', icon: '🌸', name: 'お花見', on: (m, d) => m === 4 && d <= 7 },
  { id: 'kodomo', icon: '🎏', name: 'こどもの日', on: (m, d) => m === 5 && d === 5 },
  { id: 'tanabata', icon: '🎋', name: '七夕', on: (m, d) => m === 7 && d === 7 },
  { id: 'natsumatsuri', icon: '🏮', name: '夏祭り', on: (m, d) => m === 8 && d >= 13 && d <= 16 },
  { id: 'tsukimi', icon: '🎑', name: 'お月見', on: (m, d, y) => { const x = TSUKIMI[y] || [9, 15]; return m === x[0] && d === x[1]; } },
  { id: 'halloween', icon: '🎃', name: 'ハロウィン', on: (m, d) => m === 10 && d === 31 },
  { id: 'xmas', icon: '🎄', name: 'クリスマス', on: (m, d) => m === 12 && (d === 24 || d === 25) },
  { id: 'omisoka', icon: '🔔', name: '大みそか', on: (m, d) => m === 12 && d === 31 },
];

// ── 日付（JST・サーバーの時計） ──
const JST = 9 * 3600000;
const DAY = 86400000;
const now = () => serverNow();
export const dayKey = (t = now()) => new Date(t + JST).toISOString().slice(0, 10);
/** [月, 日, 年, 時] */
function parts(t) { const d = new Date(t + JST); return [d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCFullYear(), d.getUTCHours()]; }
const leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const daysIn = (m) => [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] || 0;
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// ── なかよし度 ──
export const baseId = (id) => chara.byId(id)?.base || id;
export const points = (id) => Math.max(0, (store.get('bond') || {})[baseId(id)] || 0);
export function levelOf(p) {
  let lv = 1;
  for (let i = 1; i < LV_PTS.length; i++) if (p >= LV_PTS[i]) lv = i + 1;
  return lv;
}
export const level = (id) => levelOf(points(id));
/** { lv, pts, from（いまの Lv になった点）, to（次の Lv の点・Lv.10 は null） } */
export function progress(id) {
  const pts = points(id), lv = levelOf(pts);
  return { lv, pts, from: LV_PTS[lv - 1], to: lv < MAX_LV ? LV_PTS[lv] : null };
}
/** 持っているか（もとの子か、別の衣装の子のどれか） */
export const ownsAny = (id) => chara.CHARS.some((c) => (c.id === baseId(id) || c.base === baseId(id)) && chara.owned(c.id));

const lvSubs = new Set();
/** なかよし度の Lv が上がったら知らせる fn(もとの子の id, 新しい Lv, 前の Lv)。止める関数を返す */
export function onLevel(fn) { lvSubs.add(fn); return () => lvSubs.delete(fn); }
function addPts(id, n) {
  const b = baseId(id), before = level(b);
  store.add('bond', b, n);
  const after = level(b);
  if (after > before) {
    if (after >= MAX_LV) store.flag('bondGot', 'title:' + b);
    for (const fn of [...lvSubs]) { try { fn(b, after, before); } catch (e) { console.error(e); } }
  }
  return { id: b, gain: n, lv: after, up: after > before };
}
/** 今日の数え（日付が変わったら空から） */
function today() {
  const d = dayKey(), v = store.get('bondDay');
  if (v && v.d === d) return { d, talk: { ...(v.talk || {}) }, bd: { ...(v.bd || {}) }, login: v.login || null, app: Number(v.app) || 0, pb: !!v.pb };
  return { d, talk: {}, bd: {}, login: null, app: 0, pb: false };
}

/** 話した（ホーム・ロビーで押した）→ { id, gain, lv, up, bdayFirst, pbFirst }（セリフは talkLine(id, この戻り値)） */
export function talk(id, { main = false } = {}) {
  if (!store.userId() || !chara.owned(id)) return null;
  const b = baseId(id), s = today();
  let gain = 0, bdayFirst = false, pbFirst = false;
  if (isBirthday(b) && !s.bd[b]) { s.bd[b] = 1; gain = PTS.bday; bdayFirst = true; }
  else if ((s.talk[b] || 0) < CAP.talk) { s.talk[b] = (s.talk[b] || 0) + 1; gain = PTS.talk; }
  if (main && !bdayFirst && isPlayerBirthday() && !s.pb) { s.pb = true; pbFirst = true; }
  store.set('bondDay', s);
  const r = gain ? addPts(b, gain) : { id: b, gain: 0, lv: level(b), up: false };
  return { ...r, bdayFirst, pbFirst };
}
/** その日のメインでログイン（ホームを開いたとき・1日1回）＋2 */
export function login(id) {
  if (!store.userId() || !id || !chara.owned(id)) return null;
  const s = today();
  if (s.login) return null;
  s.login = baseId(id);
  store.set('bondDay', s);
  return addPts(id, PTS.login);
}
/** メインの子といっしょにアプリで遊んだ（1日3回まで）＋3 */
export function appPlayed() {
  const p = chara.partner();
  if (!store.userId() || !p) return null;
  const s = today();
  if (s.app >= CAP.app) return null;
  s.app++;
  store.set('bondDay', s);
  return addPts(p.id, PTS.app);
}

// ── 誕生日 ──
export const birthdayOf = (id) => BIRTHDAY[baseId(id)] || null;
export function isBirthday(id, t = now()) {
  const b = birthdayOf(id), [m, d] = parts(t);
  return !!b && b[0] === m && b[1] === d;
}
/** 今日が誕生日の子（もとの子の id） */
export const birthdayChars = (t = now()) => Object.keys(BIRTHDAY).filter((id) => isBirthday(id, t));
/** あなたの誕生日 { m, d } か null */
export function playerBirthday() {
  const v = store.get('bday');
  return v && v.m >= 1 && v.m <= 12 && v.d >= 1 && v.d <= daysIn(v.m) ? { m: v.m, d: v.d } : null;
}
/** あなたの誕生日を入れる（null で消す）。入れられたら true */
export function setPlayerBirthday(m, d) {
  if (m == null) { store.set('bday', null); return true; }
  m = Math.floor(Number(m)); d = Math.floor(Number(d));
  if (!(m >= 1 && m <= 12 && d >= 1 && d <= daysIn(m))) return false;
  store.set('bday', { m, d });
  return true;
}
/** その年のあなたの誕生日の 0:00（2/29 生まれは、うるう年でない年は 2/28） */
function playerDayAt(y) {
  const b = playerBirthday();
  if (!b) return null;
  const d = b.m === 2 && b.d === 29 && !leap(y) ? 28 : b.d;
  return Date.UTC(y, b.m - 1, d) - JST;
}
export function isPlayerBirthday(t = now()) {
  const at = playerDayAt(parts(t)[2]);
  return at != null && t >= at && t < at + DAY;
}

/** 誕生日のメール（core/mail.js の一覧に混ぜる）。その日の 0:00 から7日間。受け取った印は mailgot（1つのアカウントで1回） */
export function localMails(t = now()) {
  const out = [];
  if (!store.userId()) return out;
  const y = parts(t)[2];
  for (const [id, [m, d]] of Object.entries(BIRTHDAY)) {
    const c = chara.byId(id);
    if (!c) continue;
    for (const yy of [y, y - 1]) {   // 年をまたいでも7日のあいだは受け取れる（12/22 の分を 12/28 に）
      const at = Date.UTC(yy, m - 1, d) - JST;
      if (t < at || t >= at + 7 * DAY) continue;
      const own = ownsAny(id);
      out.push({
        key: `b:${id}-${yy}`, id: `bd-${id}-${yy}`, to: true, at, until: at + 7 * DAY, from: id,
        title: `${c.name}の誕生日（${m}月${d}日）`,
        body: own
          ? `${c.name}の誕生日を、いっしょにお祝いしてくれてありがとう！ ${c.name}からのお礼のプレゼントです。\nこの日にホームやロビーで${c.name}に話しかけると、なかよし度が大きく上がります（＋10）。`
          : `${m}月${d}日は${c.name}の誕生日です。まだ会っていないあなたにも、${c.name}からささやかなプレゼント。\n${c.name}には、ガチャで会えます。`,
        items: own ? { ticket: 3, gem: 5 } : { ticket: 1 },
      });
    }
  }
  for (const yy of [y, y - 1]) {
    const at = playerDayAt(yy);
    if (at == null || t < at || t >= at + 7 * DAY) continue;
    const p = chara.partner();
    out.push({
      key: `p:${yy}`, id: `pbd-${yy}`, to: true, at, until: at + 7 * DAY, from: p ? p.id : null,
      title: 'お誕生日おめでとう！',
      body: `${account.profile()?.name || 'あなた'}さん、お誕生日おめでとうございます！ 開発チームと${p ? p.name : 'みんな'}から、ささやかなプレゼントです。\nすてきな1年になりますように。`,
      items: { ticket: 5 },
    });
  }
  return out;
}
/** 誕生日のお知らせ（portal/news.js の一覧に混ぜる）。その日だけ */
export function birthdayNews(t = now()) {
  const y = parts(t)[2];
  return birthdayChars(t).map((id) => {
    const [m, d] = BIRTHDAY[id], c = chara.byId(id), at = Date.UTC(y, m - 1, d) - JST;
    return {
      id: `n-bd-${id}-${y}`, tab: 'news', at, until: at + DAY, act: 'mail',
      title: `今日は${c.name}の誕生日！`,
      body: `${m}月${d}日は${c.name}の誕生日です。メールでプレゼントを受け取れます（${c.name}に会っている人は 🎫3＋💎5・まだの人は 🎫1・7日のあいだ）。\nホームやロビーで話しかけると、${c.name}の特別なあいさつが聞けて、なかよし度が大きく上がります（＋10）。`,
    };
  });
}

/** いま話せる凸のセリフ（0凸で2つ・1凸ごとに1つ増える・完凸で全部）★ 2026-12-21 core/chara.js から */
export function lines(id) {
  const L = LINES[id] || [];
  return chara.isMax(id) ? L.slice() : L.slice(0, Math.min(L.length, 2 + chara.awk(id)));
}

// ── あいさつ ──
export function slotOf(t = now()) {
  const h = parts(t)[3];
  return h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 17 ? 'noon' : h >= 17 && h < 21 ? 'evening' : 'night';
}
export function seasonOf(t = now()) {
  const [m, d, y] = parts(t);
  return SEASONS.find((s) => s.on(m, d, y)) || null;
}
/** プレイヤーの呼び方（なかよし度 Lv.3 で変わる） */
export function nickname(id) {
  const b = baseId(id), n = NICK[b] || ['さん', ''];
  const name = String(account.profile()?.name || '').trim();
  const suf = level(b) >= 3 ? n[1] : n[0];
  if (suf.startsWith('@')) return suf.slice(1);   // ★ 2026-12-02 名前の代わりの言葉（結月の Lv.1〜2 は「あんた」）
  if (!name) return b === 'takina' ? 'せんぱい' : b === 'sui' || b === 'minase' || b === 'chihiro' ? 'あなた' : b === 'yuduki' ? 'あんた' : b === 'rion' ? 'キミ' : 'きみ';
  return name + suf;
}
const fill = (text, id) => String(text || '').replace(/\{name\}/g, nickname(id));

/** 開いたときのあいさつ：その子の誕生日 → あなたの誕生日（メインの子だけ）→ 季節の日 → 時間 */
export function greetLine(id, { main = false } = {}) {
  const b = baseId(id), t = now();
  if (isBirthday(b, t) && BDAY[b]) return fill(BDAY[b][0], b);
  if (main && isPlayerBirthday(t) && PBDAY[b]) return fill(PBDAY[b], b);
  const s = seasonOf(t);
  if (s && SEASON[s.id] && SEASON[s.id][b]) return fill(SEASON[s.id][b], b);
  const g = GREET[b] && GREET[b][slotOf(t)];
  return g ? fill(pick(g), b) : pick(lines(id)) || '';
}
/** ホームのあいさつを出すか（この端末で、同じ子・同じ時間帯〔季節の日・誕生日〕には1回だけ）。出すなら印を付けて true */
export function shouldGreet(id) {
  const b = baseId(id), t = now(), s = seasonOf(t);
  const k = `${dayKey(t)}:${isBirthday(b, t) ? 'bd' : isPlayerBirthday(t) ? 'pb' : s ? s.id : slotOf(t)}:${b}`;
  if (store.get('greetSeen') === k) return false;
  store.set('greetSeen', k);
  return true;
}
/** 話したときのセリフ（r＝talk() の戻り値）。誕生日（その日はじめて）→ 照れる・喜ぶ／あなたの誕生日（メインの子・その日はじめて）→ お祝い／
 *  ふだんは、凸のセリフ＋なかよし度のセリフ＋時間のあいさつ＋季節のひとことから */
export function talkLine(id, r) {
  const b = baseId(id), t = now();
  if (r && r.bdayFirst && BDAY[b]) return fill(BDAY[b][1], b);
  if (r && r.pbFirst && PBDAY[b]) return fill(PBDAY[b], b);
  const pool = [...lines(id), ...bondLines(b)];
  const g = GREET[b] && GREET[b][slotOf(t)];
  if (g) pool.push(pick(g));
  const s = seasonOf(t);
  if (s && SEASON[s.id] && SEASON[s.id][b]) pool.push(SEASON[s.id][b]);
  if (isBirthday(b, t) && BDAY[b]) pool.push(BDAY[b][1]);
  return fill(pick(pool) || '', b);
}
/** なかよし度で聞けるようになったセリフ（Lv.2〜） */
export const bondLines = (id) => (BOND[baseId(id)] || []).slice(0, Math.max(0, level(id) - 1));
/** 図鑑の TALK：凸のセリフ＋なかよし度のセリフ（呼び方は入れたもの） */
export const talkList = (id) => [...lines(id), ...bondLines(id)].map((l) => fill(l, id));
/** プロフィール（Lv.5〜）か null */
export const profile = (id) => (level(id) >= 5 ? PROFILE[baseId(id)] || null : null);
/** Lv.10 の手紙（段落の配列）か null */
export const letter = (id) => (level(id) >= MAX_LV && LETTER[baseId(id)] ? LETTER[baseId(id)].map((l) => fill(l, id)) : null);
export const letterRead = (id) => !!(store.get('bondGot') || {})['letter:' + baseId(id)];
export function markLetter(id) { if (!letterRead(id)) store.flag('bondGot', 'letter:' + baseId(id)); }
/** 称号「○○の親友」（Lv.10）か '' */
export function titleOf(id) {
  const b = baseId(id), c = chara.byId(b);
  return c && (level(b) >= MAX_LV || (store.get('bondGot') || {})['title:' + b]) ? `${c.name}の親友` : '';
}
/** Lv が上がったときに知らせる、ふえたもの */
export function unlockText(id, lv) {
  const c = chara.byId(baseId(id));
  if (lv >= MAX_LV) return `${c ? c.name : ''}から手紙が届きました。称号「${c ? c.name : ''}の親友」`;
  if (lv === 7) return 'ロビーで特別な動きを見せてくれるように';
  if (lv === 5) return 'プロフィール（好きなもの・苦手なもの）が図鑑で見られるように';
  if (lv === 3) return `呼び方が「${nickname(id)}」に`;
  return 'セリフがふえました';
}

// ── アプリで応援 ──
/** メインの子のひとこと { id, name, text } か null。kind：'open'（開いたとき）・'done'（遊び終えたとき）・appId（そのアプリだけのひとこと） */
export function cheerLine(kind, appId) {
  const p = chara.partner();
  if (!p) return null;
  const b = baseId(p.id), C = CHEER[b];
  if (!C) return null;
  const own = kind === 'open' && appId && C.app && C.app[appId];
  const text = own && Math.random() < 0.6 ? own : pick(C[kind] || C.open);
  return { id: p.id, name: p.name, text: fill(text, b) };
}

addLocal(localMails);   // 誕生日のメールを、メールの一覧に混ぜる

/** どれかが変わったら知らせる（ほかの端末から同期で届いたときも）。止める関数を返す */
export function onChange(fn) {
  const offs = ['bond', 'bondGot', 'bday'].map((k) => store.on(k, () => fn()));
  return () => offs.forEach((f) => f());
}

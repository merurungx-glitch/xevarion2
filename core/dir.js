// XEVARION II — 運営の名簿（★ 2026-12-01 ⑥ ご回答「一覧＋くわしく」）
// ・運営の管理画面（portal/admin.js の「ユーザー」）で、みんなの一覧を出すための小さな行：dir/<uid> = { id, name, face, at, seen, ver }
//     id＝ID・name＝表示名・face＝アイコンの子（なければメイン）・at＝アカウントを作った時刻・seen＝最後に開いた時刻・ver＝使っている版（VER）
// ・書くのは本人だけ（サインインしている端末が自分の行を書く）。読めるのは運営だけ（firebase/database.rules.json の dir）
// ・書くのは1日1回まで（日本の日付）と、表示名・アイコン・版が変わったとき。書けなかったら（ルールを貼る前など）6時間あけてもう一度
// ・この版より前のアカウントは、次に II をひらいたときに名簿に出る（それまでは一覧に出ない）
// ・起動の読みこみには入れない（boot.js がサインインのあとで読む）
import * as store from './store.js';
import * as account from './account.js';
import * as chara from './chara.js';
import * as power from './power.js';
import { backend } from './backend/index.js';
import { serverNow } from './clock.js';
import { VERSION } from './config.js';

store.define('dirMark', { scope: 'user', sync: false });   // この端末で名簿に書いた印 { day, sig }（このアカウント・この端末だけ）

const JST = 9 * 3600000;
const RETRY = 6 * 3600000;
const dayOf = (t) => new Date(t + JST).toISOString().slice(0, 10);
let failedAt = 0;
let busy = false;

/** 名簿の自分の行を書く（必要なときだけ）。書けたら true */
export async function touch({ force = false } = {}) {
  const u = account.current();
  if (!u || busy || navigator.onLine === false) return false;
  if (!force && failedAt && Date.now() - failedAt < RETRY) return false;
  const name = account.profile().name || u.id;
  const face = chara.iconChar()?.id || '';
  const sig = [name, face, VERSION].join('|');
  const day = dayOf(serverNow());
  const mark = store.get('dirMark') || {};
  if (!force && mark.day === day && mark.sig === sig) return false;
  busy = true;
  try {
    const be = await backend();
    const row = { id: u.id, name: name.slice(0, 24), face, seen: be.rt.now(), ver: VERSION };
    if (!mark.at) {   // アカウントを作った時刻（クラウドの profile/createdAt を1回だけ読む）
      const p = await be.getProfile(u.uid).catch(() => null);
      const at = Number(p && p.createdAt);
      if (at > 0) row.at = at;
    } else row.at = mark.at;
    await be.rt.update(`dir/${u.uid}`, row);
    if (account.current()?.uid === u.uid) store.set('dirMark', { day, sig, at: row.at || 0 });
    failedAt = 0;
    return true;
  } catch (e) {
    failedAt = Date.now();
    console.warn('dir: 名簿に書けませんでした（Firebase のルールに dir を貼る前は、こうなります）', e?.message || e);
    return false;
  } finally { busy = false; }
}

/** サインインしたとき・画面が見えたときに touch（boot.js が1回呼ぶ） */
export function start() {
  account.onChange((u) => { if (u) setTimeout(() => touch(), 4000); });
  if (account.current()) setTimeout(() => touch(), 4000);
  power.onVisible((v) => { if (v && account.current()) touch(); });
  // 表示名・アイコン・メインが変わったら（ほかの端末から同期で届いたときも＝変わっていなければ書かない）
  for (const k of ['profile', 'icon', 'partner']) store.on(k, () => { if (account.current()) setTimeout(() => touch(), 1500); });
}

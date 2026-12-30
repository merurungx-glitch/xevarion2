// XEVARION II — アプリとの橋（window.X2）
//
// アプリは iframe（src/apps/<フォルダ>/index.html）の中で動き、親の window.X2 だけを通して II の機能を使う。
// アプリの最初のスクリプトで：  window.X2 = parent.X2;  X2.attach(window);
// ★ ここに無いもの（store・wallet など）はアプリから直接さわらない（決まりを1か所に）
//
//   X2.attach(win)        余白（--x2-st/sr/sb/sl）・動作モード（html[data-power]）・省電力のコマ数と解像度
//   X2.ready()            アプリが描けた → II のロード画面を消す
//   X2.exit()             II にもどる
//   X2.go(route)          II の画面へ切りかえる（'home'・'apps'・'app/lex' など。★ 2026-11-28 公式サイトの中のリンク用）
//   X2.onLeave(fn)        アプリを閉じる直前に呼ぶ（途中の保存など）
//   X2.me()               この端末の本人 { uid, id, name, face, faceSrc }
//   X2.isFav(id)          お気に入りの子か
//   X2.faces()            メンバーのアイコンに選べるキャラ [{ id, name, src }]
//   X2.faceSrc(id)        キャラの顔の絵の URL
//   X2.isMax(id)          この端末の本人がそのキャラを完凸しているか（完凸の光）
//   X2.owned(id)          この端末の本人がそのキャラを持っているか（MagiQuiz の司会）
//   X2.copies(id)         ★ 2026-12-15 そのキャラを何人持っているか（0〜4・凸＝copies−1。MagiCadenza の凸のステータス）
//   X2.level              ★ 2026-12-18 キャラのレベル（アプリで共通＝core/level.js）：MAX・get(id)→{ lv, exp, need }・add(id, n)→{ from, to }（戦いに出た子へ。遊び終えたことにもなる）・on(fn)
//   X2.busy(on)           ★ 2026-12-18 集中しているあいだ（問題をといているところ）：true のあいだ、II の知らせとメインの子のひとことをためる → false で出す
//   X2.asset(path)        src/assets/ の絵の URL（例 'ui/xeva-64.webp'）
//   X2.wallet() / onWallet(fn)   お財布の中身 { xeva, gem, ticket（限定ガチャチケット）, ticketS（恒常ガチャチケット）, lvup, skup, limup, limsh, dtk（馬券チケット） }
//   X2.earn({ xeva, gem, ticket }, why)  アプリのごほうびを本人のお財布へ（1回の上限 EARN_CAP。APPS の earnCap で広げられる＝MagiDerby の払い戻し）
//   X2.spend({ xeva, gem, ticket }, why) アプリでの支払い（MagiDerby の馬券）。足りなければ何も減らさず false
//   X2.appData            アプリの同期する記録（MagiLex・MagiDerby）：load()→JSON・save(json)・on(fn)・pull()（クラウドの最新を今すぐ）・flush()（今すぐ送る）。無いアプリは null（core/appdata.js）
//   X2.now()              サーバーの時刻（ms・Firebase の serverTimeOffset。手元の試験では端末の時計）
//   X2.event              ★ 2026-12-15 月替わりのイベント：info()→{ id, name, coin, end }|null・lexMul()（MagiLex の XEVA の倍率）・mark(k)（MagiCadenza の聖夜ステージ 'cad:clear'・'cad:s3'＝はじめてならコインを渡して数を返す）
//   X2.online()           通信できそうか
//   X2.party.PRIZES       共通の賞金（順位ごと）
//   X2.party.verify(id, pass) → { acc } | { error }   連携（合言葉は保存しない）
//   X2.party.recent() / forget(uid)                     この端末で連携したことのある人
//   X2.party.award([{ uid, amt, why, key }]) → [{ uid, amt, kind:'me'|'cloud'|'wait' }]
//                         ★ 2026-12-01 段階4：本人（この端末でサインインしている人）の why が「1位」で始まれば、実績「1位」に1つ数える
//   X2.record(name, value) 本人の記録を実績へ（★ 2026-12-01 段階4・名前はアプリごとに決まったものだけ＝core/achieve-keys.js の REC）
//                         MagiYacht：best（ふつうの点）・best1（1回モードの点）・yacht（その試合のヨットの数）・game（試合が終わった）
//   X2.tops.get(name) / submit(name, mode, score)   ★ 2026-12-01 ⑧：全端末の最高記録（名前は出さない・点と時刻だけ＝core/tops.js）
//                         get → { n:{ s, at }|null, h:…, cached }・submit → { best, rec（自分の点で更新した）} か null。名前は core/tops.js の TOPS だけ（いまは MagiLex の lexRoute）
//   X2.link               ★ 2026-12-24 MagiLink だけ：トーク・友だち・ID カード（portal/link-api.js）。ほかのアプリでは null
//   X2.music              ★ 2026-12-24 MagiMusic だけ：曲・鳴らす・取りこむ（src/apps/music/lib/api.js）。ほかのアプリでは null
//   X2.bgm.hush / on(fn)  ★ 2026-12-30 MagiMusic の曲が鳴っているあいだは、ゲームの曲（BGM）を消す：hush＝いま消すか・on(fn)＝変わったとき（core/bgm.js）。効果音は消さない
//   X2.power.mode() / profile() / onChange(fn)
//   X2.rooms              部屋（別々の端末で1つの部屋に入る）：create(opts)・join(code)・watchRoom/watchState/watchConnected(cb)・
//                         setReady・setOptions・startGame(state, slots)・pushState・finish（終わりの印・ホスト）・leave・forget（部屋が消えたとき：書かずに手を放す）・awardOnce・isHost・myUid・code・inRoom
//                         部屋の中を直接：get/set/update/txn(sub…)・watch(sub, cb)・now()（サーバーの時刻）
//                         （場所は rooms/<アプリの id>/<4桁>。人数の上限は APPS の roomMax（無ければ 6）。窓を閉じると自動で片づける＝core/rooms.js）
import * as party from '../core/party.js';
import * as rooms from '../core/rooms.js';
import * as power from '../core/power.js';
import * as viewport from '../core/viewport.js';
import * as chara from '../core/chara.js';
import * as wallet from '../core/wallet.js';
import * as appdata from '../core/appdata.js';
import * as sync from '../core/sync.js';
import * as daily from '../core/daily.js';
import * as level from '../core/level.js';   // ★ 2026-12-18 キャラのレベル（アプリで共通）
import * as achKeys from '../core/achieve-keys.js';
import * as ev from '../core/event.js';   // ★ 2026-12-15 月替わりのイベント
import * as bgm from '../core/bgm.js';    // ★ 2026-12-30 MagiMusic の曲が鳴っているあいだ、ゲームの曲を消す
import { toast } from '../ui/toast.js';

/** アプリのごほうび（X2.earn）の1回の上限（まちがいで大きな数を入れないように）。アプリごとに広げるときは routes.js の APPS の earnCap */
const EARN_CAP = { xeva: 20000, gem: 50, ticket: 20, ticketS: 20, lvup: 50, skup: 10, limup: 1, limsh: 5, dtk: 0 };
const { FIELDS } = wallet;
/** X2.level.add の1回の上限（まちがいで大きな数を入れないように） */
const EXP_CAP = 10000;

const abs = (p) => new URL(p, document.baseURI).href;
const faceSrc = (id) => (chara.byId(id) ? abs(chara.art(id, 'face-256')) : '');

/** アプリの requestAnimationFrame を上限のコマ数（省電力 30・ほか 60）に間引く。同じコマの呼び出しはまとめて通す
 *  ★ 2026-12-17 ご報告「Windows PC で電力消費が激しい」：前は 60 のモードでは間引かず、120〜165Hz の画面では そのコマ数ぶん描いていた。
 *  上限の 8割より早いコマは通さない・通した時刻は上限の間隔で進める（60Hz の画面では毎コマ通る・144Hz ではおよそ 60） */
function limitFrames(win) {
  const nat = win.requestAnimationFrame.bind(win);
  const can = win.cancelAnimationFrame.bind(win);
  const map = new Map();
  let n = 0;
  let lastT = -1e9;
  let passT = -1;
  let seenT = -1, gap = 16.7;   // 画面のコマの間隔（ならした値）
  const allow = (t) => {
    if (t === passT) return true;
    if (t !== seenT) { if (seenT > 0 && t - seenT < 100) gap += (t - seenT - gap) * 0.1; seenT = t; }
    const iv = 1000 / power.profile().fps;
    if (gap > iv * 0.66) { lastT = passT = t; return true; }   // 画面が上限の 1.5倍より遅い（60 の上限で 90Hz まで）→ 全部通す（75Hz でがたつかない）
    if (t - lastT >= iv * 0.8) { lastT = Math.max(lastT + iv, t - iv); passT = t; return true; }
    return false;
  };
  win.requestAnimationFrame = (cb) => {
    const id = -(++n);
    const step = (t) => {
      if (!allow(t)) { map.set(id, nat(step)); return; }
      map.delete(id);
      cb(t);
    };
    map.set(id, nat(step));
    return id;
  };
  win.cancelAnimationFrame = (id) => {
    if (id < 0) { const r = map.get(id); if (r) can(r); map.delete(id); } else can(id);
  };
}

/** 省電力のとき、アプリから見える devicePixelRatio を 1 にする（canvas の画素が減る＝電池） */
function saverDpr(win) {
  try {
    const d = Object.getOwnPropertyDescriptor(win, 'devicePixelRatio');
    const v0 = win.devicePixelRatio;
    const real = d && d.get ? () => d.get.call(win) : () => v0;
    Object.defineProperty(win, 'devicePixelRatio', { configurable: true, enumerable: true, get: () => (power.currentMode() === 'saver' ? Math.min(1, real()) : real()) });
  } catch (e) { console.warn('bridge: devicePixelRatio', e); }
}

// ★ 2026-11-30 段階3：done＝遊び終えた（パーティーの結果・MagiDerby の払い戻し）→ メインの子の応援とアプリのなかよし度（portal/app-host.js）
export function makeBridge(app, { exit, ready, go, done, busy, link, param = [] }) {
  const offs = [];
  const leaves = new Set();
  let room = null;   // 部屋（使うアプリだけ・はじめて X2.rooms にさわったときに作る）
  const roomApi = () => (room ||= rooms.open(app.id, { max: app.roomMax || 6 }));   // 部屋の人数の上限（routes.js の APPS の roomMax）
  const cap = { ...EARN_CAP, ...(app.earnCap || {}) };   // ごほうびの1回の上限（MagiDerby は払い戻しが実際の払戻金どおりなので広い）
  const api = Object.freeze({
    v: 1,
    app: app.id,
    param: Object.freeze([...param]),   // ★ 2026-12-24 #/app/<id>/… の「…」（MagiDerby＝ひらくレースの番号）
    attach(win) {
      const de = win.document.documentElement;
      de.dataset.x2App = app.id;   // ui/app.css の字の決まり（MagiDerby だけ端末の字）が見る
      const put = (s) => {
        de.style.setProperty('--x2-st', s.t + 'px');
        de.style.setProperty('--x2-sr', s.r + 'px');
        de.style.setProperty('--x2-sb', s.b + 'px');
        de.style.setProperty('--x2-sl', s.l + 'px');
      };
      put(viewport.insets());
      offs.push(viewport.onChange(put));
      // アプリの中で文字を入れ終えたら、II の文書のスクロールを 0 に戻す（iPhone のアプリ表示・core/viewport.js の pin）
      win.document.addEventListener('focusout', viewport.pinLater);
      const mode = () => { de.dataset.power = power.currentMode(); };
      mode();
      offs.push(power.onChange(mode));
      limitFrames(win);
      saverDpr(win);
      // ★ 2026-12-01 段階5：アプリの中を II の形に（字・XEVARION II へもどる・設定のボタン＝ui/app.css）。アプリの CSS のあとに読む（公式サイトには読ませない）
      if (!app.site) {
        const doc = win.document;
        const skin = () => {
          if (doc.getElementById('x2-skin')) return;
          const l = doc.createElement('link');
          l.id = 'x2-skin';
          l.rel = 'stylesheet';
          l.href = abs('ui/app.css');
          doc.head.appendChild(l);
        };
        if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', skin, { once: true });
        else skin();
      }
    },
    ready: () => ready(),
    exit: () => exit(),
    go: (route) => (go ? go(route) : exit()),
    onLeave(fn) { if (typeof fn === 'function') leaves.add(fn); },
    me() {
      const m = party.me();
      return m && { ...m, faceSrc: faceSrc(m.face) };
    },
    faces: () => chara.list().map((c) => ({ id: c.id, name: c.name, kana: c.kana, key: c.en + (c.alias || ''), src: faceSrc(c.id) })),
    faceSrc,
    isFav: (id) => chara.isFav(id),   // ★ 2026-12-22 お気に入り
    isMax: (id) => !!(chara.byId(id) && chara.isMax(id)),
    owned: (id) => !!(chara.byId(id) && chara.owned(id)),
    shown: (id) => chara.shown(chara.byId(id)),   // ★ 2026-12-21 もう登場した子か（登場の前は、持っている人だけ true）
    copies: (id) => (chara.byId(id) ? chara.copies(id) : 0),
    level: Object.freeze({
      MAX: level.LV_MAX,
      get: (id) => ({ ...level.get(id) }),
      add(id, n) {
        const r = chara.byId(id) ? level.add(id, Math.min(EXP_CAP, Number(n) || 0)) : { from: 1, to: 1 };
        if (done && !app.site) done('battle');
        return r;
      },
      /** ★ 2026-12-21 スキルレベル（1〜5）とその倍率 */
      skill: (id) => (chara.byId(id) ? level.skill(id) : 1),
      SK_MUL: Object.freeze([...level.SK_MUL]),
      on(fn) { const off = level.onChange(() => fn()); offs.push(off); return off; },
    }),
    busy: (on) => { if (busy) busy(!!on); },
    asset: (p) => abs('assets/' + String(p).replace(/^\/+/, '')),
    online: () => navigator.onLine !== false,
    /** お財布の中身 { xeva, gem, ticket } */
    wallet: () => ({ ...wallet.get() }),
    onWallet(fn) { const off = wallet.on(() => fn({ ...wallet.get() })); offs.push(off); return off; },
    /** アプリのごほうび（MagiLex の学習・ビンゴなど）：この端末の本人のお財布へ。items＝{ xeva, gem, ticket }。入れた数を返す */
    earn(items, why) {
      const out = {};
      for (const f of FIELDS) {
        const n = Math.min(cap[f], Math.floor(Number((items || {})[f]) || 0));
        if (n > 0) { wallet.add(f, n); out[f] = n; }
      }
      if (done && app.id === 'derby' && /払い戻し/.test(String(why || '')) && out.xeva) done('derby');   // 当たった
      return out;
    },
    /** アプリでの支払い（MagiDerby の馬券）：全部払えるときだけ減らして true。足りなければ何も減らさず false */
    spend(items, why) {
      const want = [];
      for (const f of FIELDS) {
        const n = Math.floor(Number((items || {})[f]) || 0);
        if (n > 0) want.push([f, n]);
      }
      const have = wallet.get();
      if (!want.length || want.some(([f, n]) => have[f] < n)) return false;
      for (const [f, n] of want) wallet.spend(f, n);
      return true;
    },
    /** サーバーの時刻（ms）。手元の試験（裏方 local）では端末の時計 */
    now: () => rooms.serverNow(),
    /** ★ 2026-12-15 月替わりのイベント（core/event.js） */
    event: Object.freeze({
      info() { const e = ev.active(); return e ? { id: e.id, name: e.name, coin: e.coin, end: e.end, coinSrc: abs(e.coinImg), banner: abs(e.banner), bannerBig: abs(e.bannerBig) } : null; },
      lexMul: () => (app.id === 'lex' && ev.active()?.lexMul) || 1,
      half: () => ev.halfOpen(),   // ★ 2026-12-21 ハーフアニバーサリーのあいだか
      /** ★ 2026-12-21 MagiBurst II のクエストを自分でクリアした（イベントの回数とコイン） */
      count() {
        if (app.id !== 'burst') return 0;
        const n = ev.count('burst');
        if (n) toast(`${ev.active()?.coin || 'コイン'} +${n}`);
        return n;
      },
      mark(k) {
        if (app.id !== 'cadenza') return 0;
        const n = ev.mark(String(k || ''));
        if (n) toast(`${ev.active()?.coin || 'コイン'} +${n}`);
        return n;
      },
    }),
    /** 本人の記録を実績へ（★ 2026-12-01 段階4）。書けたら true */
    record: (name, value) => achKeys.record(app.id, String(name || ''), value),
    /** アプリが持つ、アカウントごとの同期する記録（MagiLex の学習・MagiDerby の馬券）。JSON の文字で load()／save(json)・on(fn)。持たないアプリは null
     *  pull()：クラウドの最新を今すぐ読んで合わせる（読めたら true）・flush()：書いたものを今すぐ送る */
    appData: appdata.keyOf(app.id) ? Object.freeze({
      load: () => appdata.load(app.id),
      save: (json) => appdata.save(app.id, json),
      on(fn) { const off = appdata.on(app.id, fn); offs.push(off); return off; },
      pull: () => sync.pullNow().catch(() => false),
      flush: () => sync.pushNow().then(() => true, () => false),
      /** ★ 2026-12-03 科目ごとの記録（MagiLex の物理＝sub('phy')）。形は同じ（load・save・on・pull・flush）。無い名前は null */
      sub: (name) => (appdata.keyOf(app.id, String(name || '')) ? Object.freeze({
        load: () => appdata.load(app.id, name),
        save: (json) => appdata.save(app.id, json, name),
        on(fn) { const off = appdata.on(app.id, fn, name); offs.push(off); return off; },
        pull: () => sync.pullNow().catch(() => false),
        flush: () => sync.pushNow().then(() => true, () => false),
      }) : null),
    }) : null,
    party: Object.freeze({
      PRIZES: Object.freeze([...party.PRIZES]),
      MAX_AMT: party.MAX_AMT,
      verify: (id, pass) => party.verify(id, pass),
      recent: () => party.recent().map((r) => ({ ...r, faceSrc: faceSrc(r.face) })),
      forget: (uid) => party.forget(uid),
      award: (list) => {   // 1回の賞金＝パーティーゲーム1回（実績「あそんだ回数」）
        daily.note('party');
        if (done) done('party');
        const my = party.me();   // ★ 2026-12-01 段階4：本人が1位なら実績「1位」に1つ（ひとりで遊んだとき〔why が「ひとりで」〕は数えない）
        if (my && (list || []).some((x) => x && x.uid === my.uid && /^\s*1位/.test(String(x.why || '')))) achKeys.partyWin();
        return party.award(list, { app: app.id });
      },
    }),
    /** ★ 2026-12-01 ⑧ 全端末の最高記録（使うときに core/tops.js を読む＝起動を軽く） */
    tops: Object.freeze({
      get: (name) => import('../core/tops.js').then((m) => m.get(app.id, String(name || ''))).catch(() => null),
      submit: (name, mode, score) => import('../core/tops.js').then((m) => m.submit(app.id, String(name || ''), String(mode || ''), score)).catch(() => null),
    }),
    bgm: Object.freeze({
      get hush() { return bgm.hush(); },
      on(fn) { const off = bgm.onChange(fn); offs.push(off); return off; },
    }),
    power: Object.freeze({
      mode: () => power.currentMode(),
      short: () => power.shortFx(),   // 省電力・「演出を短く」
      profile: () => ({ ...power.profile() }),
      onChange(fn) { const off = power.onChange(fn); offs.push(off); return off; },
    }),
    link: link && app.id === 'link' ? link.api : null,
    music: link && app.id === 'music' ? link.api : null,
    get rooms() { return roomApi(); },
  });
  return {
    api,
    /** 閉じる直前：アプリの保存を呼んで、橋の登録を全部外す */
    leave() {
      for (const fn of leaves) { try { fn(); } catch (e) { console.error(e); } }
      leaves.clear();
      link?.leave();
      offs.splice(0).forEach((f) => { try { f(); } catch {} });
      if (room) { room.closeApp().catch(() => {}); room = null; }   // 部屋の監視を止める（ロビーなら出る）
    },
  };
}

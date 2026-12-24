// XEVARION II — MagiLink の画面（src/apps/link/）が使う口（橋の X2.link・★ 2026-12-24）
// ・中身は core/link.js（送る・受け取る・友だち）と portal/link-sign.js（知らせ）。ここは画面に渡す形にそろえるだけ
import * as link from '../core/link.js';
import * as chara from '../core/chara.js';
import * as store from '../core/store.js';
import { ask, openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { setOpener, notes, textOf } from './link-sign.js';

store.define('linkCard', { sync: false, def: '' });   // 見せているカードの中身（変わったときだけ書く）
const face = (id) => (id && chara.byId(id) ? new URL(chara.art(id, 'face-256'), document.baseURI).href : '');
/** スタンプ・リアクションの絵がある子（★ 2026-12-25 tools/build_stamps.py → assets/stamp/）。ない子は、顔のスタンプと絵文字になる */
const ART = new Set(['miduki', 'yuzuha', 'minase', 'sui', 'mana', 'miduki-xmas', 'mana-xmas', 'sana', 'yuduki', 'rion', 'yuduki-xmas', 'takina', 'chihiro']);
const stArt = (id, k = '') => (ART.has(id) && chara.byId(id) ? new URL(`assets/stamp/${id}${k}.webp`, document.baseURI).href : '');
const withFace = (p) => ({ ...p, src: face(p.face), rx: stArt(p.face, '-rx') });

/** 自分の ID カードを、友だちに見せる場所へ（変わったときだけ） */
async function shareCard() {
  if (link.state() !== 'ok') return;
  const { cardData } = await import('./card-data.js');
  const d = await cardData();
  const sig = JSON.stringify([link.pref().card || 'fol', d]);
  if (store.get('linkCard') === sig) return;
  const r = await link.putCard(d);
  if (r && r.ok) store.set('linkCard', sig);
}

export function make(params) {
  const offs = [];
  const urls = new Set();
  let dead = false;
  const blobUrl = async (cv) => {
    const { toBlob } = await import('./idcard.js');
    const b = await toBlob(cv);
    if (!b || dead) return '';
    const u = URL.createObjectURL(b);
    urls.add(u);
    return u;
  };
  link.livePeople(true);   // ひらいているあいだ、友だちの名前とアイコンを見はる
  const cardT = setTimeout(() => { if (!dead) shareCard().catch((e) => console.warn('link card', e)); }, 2500);
  const api = Object.freeze({
    param: Object.freeze([...params]),
    PAGE: link.PAGE,
    TEXT_MAX: link.TEXT_MAX,
    /** QR と「リンクで送る」に使う、この XEVARION II の場所 */
    url: (id) => new URL('./', document.baseURI).href + '#/app/link/add/' + id,
    state: link.state,
    me() { const m = link.me(); return m && { ...withFace(m), mx: !!m.face && chara.isMax(m.face), msg: link.pref().msg || '' }; },   // ★ 2026-12-25 mx＝完凸の子のアイコンは光る（友だちには pf の mx で届く）
    onChange(fn) { const off = link.onChange(fn); offs.push(off); return off; },
    /** fn(uid)＝トークを開く・sees()＝いま一覧が見えているか */
    onGo(fn, sees) { setOpener(fn, sees); offs.push(() => setOpener(null)); },
    // 一覧・友だち
    talks: () => link.talks().map((t) => ({ ...t, text: textOf(t) })),
    person: (uid) => withFace(link.person(uid)),
    follows: link.follows, fans: link.fans, newFans: link.newFans, seeFans: link.seeFans, blocks: link.blocks,
    find: async (id) => { const r = await link.find(id); return r.error ? r : withFace(r); },
    /** ID か名前で探す（途中まででも）→ { list, more, hit } か { error } */
    search: async (t) => { const r = await link.search(t); return r.error ? r : { ...r, list: r.list.map(withFace) }; },
    follow: link.follow, unfollow: link.unfollow, block: link.block,
    pref: link.pref, setPref: link.setPref, toggle: link.toggle, setNick: link.setNick,
    // トーク
    /** 画像：小さくする → { d, w, h, c }・送る・読む → { src, blob } か { error }（★ 2026-12-24） */
    shrink: (f) => import('../core/link-img.js').then((m) => m.shrink(f)),
    sendPics: link.sendPics,
    react: link.react,
    async pic(mid) {
      const r = await link.pic(mid);
      if (r.error || dead) return r.error ? r : { error: 'net' };
      const src = URL.createObjectURL(r.blob);
      urls.add(src);
      return { src, blob: r.blob };
    },
    open: link.openTalk, close: link.closeTalk, older: link.older, send: link.send, retry: link.retry, drop: link.dropOut, unsend: link.unsend, hide: link.hideTalk,
    // スタンプに使える子（持っている子）
    /** 持っているキャラ。自分で決めた順（linkPref.so）→ 決めたあとに来た子は後ろ（★ 2026-12-24 ご要望） */
    chars() {
      const so = link.pref().so, l = chara.list().filter((c) => chara.owned(c.id)).map((c) => ({ id: c.id, name: c.name, el: c.el, src: face(c.id) }));
      if (!Array.isArray(so)) return l;
      const at = new Map(so.map((id, i) => [id, i]));
      return l.map((c, i) => [c, at.get(c.id) ?? so.length + i]).sort((a, b) => a[1] - b[1]).map(([c]) => c);
    },
    /** まだ持っていない子（★ 2026-12-25 スタンプをえらぶ所に鍵つきで見せる）。これから登場する子は chara.list() に入らない */
    charsLeft: () => chara.list().filter((c) => !chara.owned(c.id)).map((c) => ({ id: c.id, name: c.name, el: c.el, src: face(c.id), lk: 1 })),
    char(id) { const c = chara.byId(id); return c ? { id, name: c.name, el: c.el, src: face(id), st: stArt(id) } : null; },
    // ID カード
    async myCard() {
      const [I, C] = await Promise.all([import('./idcard.js'), import('./card-data.js')]);
      return blobUrl(await I.draw(await C.cardData()));
    },
    /** 友だちの ID カード → { src } か { error:'private'|'net' } */
    async card(uid) {
      const r = await link.getCard(uid);
      if (r.error) return r;
      const [I, C] = await Promise.all([import('./idcard.js'), import('./card-data.js')]);
      return { src: await blobUrl(await I.draw(C.safeCard(r.d, link.person(uid)))) };
    },
    async setCard(v) { link.setPref({ card: v }); await shareCard(); },
    // 通知・板・知らせ
    noteState: () => notes.state(),
    notify: (fn) => import('./link-notify.js').then((m) => m.openNotify(fn)),
    ask: (o) => ask(o),
    /** 文字を1行入れてもらう → 文字か null */
    prompt({ title, value = '', max = 16, hint = '', ok = '決定' }) {
      const s = openSheet({ title, body: `<label class="x-field"><input type="text" maxlength="${Number(max)}" autocomplete="off" style="font-size:16px"><small></small></label>`, actions: [{ label: 'やめる', value: null }, { label: ok, kind: 'primary', ok: 1 }], onAction: (a, sh) => sh.close(a.ok ? inp.value : null) });
      const inp = s.el.querySelector('input');
      s.el.querySelector('small').textContent = hint;
      inp.value = value;
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) s.close(inp.value); });
      setTimeout(() => inp.focus(), 280);
      return s.closed.then((v) => (typeof v === 'string' ? v.trim() : null));
    },
    toast,
    /** キーボードが出ているときの、見えている範囲（アプリの窓の中の場所）：fn({ top, height, kb })。
     *  iPhone は、入力欄が見えるように画面ごと押しあげることがある（vv.offsetTop・文書のスクロール）→ 押しあげた先に合わせる */
    onView(fn) {
      const vv = window.visualViewport;
      const f = () => {
        const r = document.getElementById('app').getBoundingClientRect(), full = r.height || innerHeight;
        const kb = vv && vv.scale < 1.05 ? Math.max(innerHeight - vv.height, full - vv.height - 62) : 0;   // 62＝iPhone の「短い箱」（core/viewport.js）のぶん
        fn(kb > 30 ? { top: Math.round(Math.max(0, Math.min(vv.offsetTop - r.top, full - vv.height))), height: Math.round(vv.height), kb } : { top: 0, height: 0, kb: 0 });
      };
      vv?.addEventListener('resize', f);
      vv?.addEventListener('scroll', f);
      addEventListener('scroll', f, { passive: true });
      offs.push(() => { vv?.removeEventListener('resize', f); vv?.removeEventListener('scroll', f); removeEventListener('scroll', f); });
      f();
    },
  });
  return {
    api,
    leave() {
      dead = true;
      clearTimeout(cardT);
      link.livePeople(false);
      link.closeTalk();
      offs.splice(0).forEach((f) => { try { f(); } catch (e) { console.error(e); } });
      urls.forEach((u) => URL.revokeObjectURL(u));
    },
  };
}

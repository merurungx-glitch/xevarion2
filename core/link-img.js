// XEVARION II — MagiLink の画像（★ 2026-12-24 ご要望「画像も送れるように」）。画像を送る・見るときにだけ読む
//
// ・Firebase の無料プラン（保存 1GB・ダウンロード 月10GB。こえるとアプリ全体が止まる）に、かならずおさまる形：
//     img/<送った人>/s<0〜29> = { p: 相手, m: mid, d: 'data:image/…;base64,…', at }   1人30枚ぶんの置き場。新しい画像は、いちばん古い場所に上書きする
//     ix/<送った人>/s<0〜29>  = 時刻                                                  どの場所が古いか（中身を読まずに分かるように）
//   同じ場所は24時間たつまで上書きできない（＝1日30枚まで・ルールでも止めている）→ 1人あたり最大 30枚 × 150KB ＝ 4.5MB
// ・画像専用の置き場（Cloud Storage）は有料プランでしか使えない（2026-12-24 に確認）
// ・送れるのは、おたがいにフォローしている相手だけ（知らない人から画像が届かないように・ルールでも止めている）
// ・送る前に、この端末の中で小さくする（1枚 約110KB まで）。描きなおすので、写真に付いている撮った場所などの情報は消える
// ・見た画像はこの端末にしまう（IndexedDB）→ 何度ひらいても、ダウンロードは1回
// ・メッセージには i ＝「場所.横.縦.色」だけを入れる（色＝4×4 のぼかし・届くまでのあいだ出す）
import { serverNow } from './clock.js';

export const SLOTS = 30;
export const KEEP = 30 * 86400000;     // 30日たったら見られない
const DAY = 86400000 + 90000;          // ルールは24時間。時計のずれのぶん、少し長く待つ
const MAX = 110000;                    // 1枚の大きさ（バイト）。文字にすると約 146,700 字（ルールは 150,000 字まで）
const HOLD = 80;                       // 端末にしまう枚数
const DATA = /^data:(image\/(?:webp|jpeg));base64,([A-Za-z0-9+/]+={0,2})$/;
const denied = (e) => /permission/i.test(String(e?.message || e?.code || e || ''));

// ---- この端末にしまう ----
let dbP = null;
const mem = new Map();   // IndexedDB が使えない端末では、ひらいているあいだだけ
const db = () => (dbP ||= new Promise((res) => {
  try {
    const q = indexedDB.open('x2-link', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('pic');
    q.onsuccess = () => res(q.result);
    q.onerror = q.onblocked = () => res(null);
  } catch { res(null); }
}));
async function run(mode, fn) {
  const d = await db();
  if (!d) return undefined;
  return new Promise((res) => {
    try {
      const tx = d.transaction('pic', mode), q = fn(tx.objectStore('pic'));
      tx.oncomplete = () => res(q.result);
      tx.onerror = tx.onabort = () => res(undefined);
    } catch { res(undefined); }
  });
}
const key = (me, mid) => `${me}/${mid}`;
/** しまう。d＝画像（文字）・'' ＝もう見られない印 */
export async function put(me, mid, d) {
  const k = key(me, mid);
  mem.set(k, d);
  await run('readwrite', (s) => s.put(d, k));
  const ks = ((await run('readonly', (s) => s.getAllKeys())) || []).filter((x) => String(x).startsWith(me + '/')).sort();   // mid は時刻の順
  for (const x of ks.slice(0, Math.max(0, ks.length - HOLD))) { mem.delete(x); await run('readwrite', (s) => s.delete(x)); }
}
export const get = async (me, mid) => { const k = key(me, mid); return mem.has(k) ? mem.get(k) : run('readonly', (s) => s.get(k)); };
export async function del(me, mids) { for (const m of mids) { mem.delete(key(me, m)); await run('readwrite', (s) => s.delete(key(me, m))); } }
/** この端末から記録を消した人（アカウントを消した人）の画像を片づける。サインアウトだけでは消さない（ほかの記録と同じ） */
export async function sweep() {
  const l = (await run('readonly', (s) => s.getAllKeys())) || [], ls = Object.keys(localStorage);
  for (const u of new Set(l.map((k) => String(k).split('/')[0]))) if (!ls.some((k) => k.includes(`u.${u}.`))) await del(u, l.filter((k) => String(k).startsWith(u + '/')).map((k) => String(k).slice(u.length + 1)));
}

// ---- 小さくする ----
let webp = null;
const canWebp = () => { if (webp === null) { const c = document.createElement('canvas'); c.width = c.height = 1; webp = c.toDataURL('image/webp').startsWith('data:image/webp'); } return webp; };   // iPhone は webp を書き出せない → jpeg
const asText = (blob) => new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(String(f.result)); f.onerror = () => rej(f.error); f.readAsDataURL(blob); });
/** 画像のファイル → { d, w, h, c }。画像として読めなければ例外 */
export async function shrink(file) {
  const u = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = u;
    await im.decode();
    const W = im.naturalWidth, H = im.naturalHeight;
    if (!W || !H) throw new Error('size');
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), type = canWebp() ? 'image/webp' : 'image/jpeg';
    // 広さ（縦×横）で決める：とても長いスクリーンショットも、字が読めるくらいの横幅が残る
    for (const [area, qs] of [[1.3e6, [0.82, 0.7, 0.58]], [9e5, [0.64, 0.5]], [6e5, [0.56, 0.42]], [3.6e5, [0.46, 0.32]], [1.8e5, [0.36, 0.22]]]) {
      const k = Math.min(1, Math.sqrt(area / (W * H)), 2800 / Math.max(W, H));
      cv.width = Math.max(1, Math.round(W * k));
      cv.height = Math.max(1, Math.round(H * k));
      g.imageSmoothingQuality = 'high';
      g.fillStyle = '#fff';   // すきとおった所は白に
      g.fillRect(0, 0, cv.width, cv.height);
      g.drawImage(im, 0, 0, cv.width, cv.height);
      for (const q of qs) {
        const b = await new Promise((r) => cv.toBlob(r, type, q));
        if (!b || b.type !== type) throw new Error('encode');
        if (b.size > MAX) continue;
        const w = cv.width, h = cv.height, d = await asText(b);
        const s = document.createElement('canvas');
        s.width = s.height = 4;
        const x = s.getContext('2d');
        x.imageSmoothingQuality = 'high';
        x.drawImage(cv, 0, 0, 4, 4);
        const px = x.getImageData(0, 0, 4, 4).data;
        let c = '';
        for (let i = 0; i < 64; i++) if (i % 4 < 3) c += (px[i] >> 4).toString(16);
        return { d, w, h, c };
      }
    }
    throw new Error('big');
  } finally { URL.revokeObjectURL(u); }
}

// ---- 場所 ----
export const tag = (slot, x) => `${slot}.${x.w}.${x.h}.${x.c}`;
export const slotOf = (i) => { const m = /^(\d{1,2})\./.exec(i || ''); return m && +m[1] < SLOTS ? 's' + +m[1] : ''; };
const places = async (r, me) => { const v = (await r.get(`link/ix/${me}`)) || {}; return Array.from({ length: SLOTS }, (_, i) => [i, Number(v['s' + i]) || 0]); };
const open = (l) => { const n = serverNow(); return l.filter(([, at]) => !at || at < n - DAY); };
/** いま送れる枚数 */
export const room = async (r, me) => open(await places(r, me)).length;
/** 送り待ちの画像に、場所を決める → { i, part(場所のぶんの書きこみ) } か { err } */
export async function ready(r, me, o) {
  const d = await get(me, o.mid);
  if (!d) return { err: 'lost' };   // しまっておいた画像が、端末から消えていた
  let l;
  try { l = open(await places(r, me)); } catch (e) { return { err: denied(e) ? 'denied' : 'net' }; }
  if (!l.length) return { err: 'many' };
  const [n] = l.sort((a, b) => a[1] - b[1])[0], s = 's' + n, at = r.now();
  return { i: o.i.replace(/^-/, n), part: { [`img/${me}/${s}`]: { p: o.peer, m: o.mid, d, at }, [`ix/${me}/${s}`]: at } };
}
/** 画像を読む → { blob } か { error: 'gone'|'net' } */
export async function load(r, me, m) {
  let d = await get(me, m.mid);
  if (d === undefined) {
    const s = slotOf(m.i);
    if (!s || serverNow() - m.at > KEEP) return { error: 'gone' };
    try {
      const path = `link/img/${m.f}/${s}`;
      d = (await (await r()).get(path + '/m')) === m.mid ? await (await r()).get(path + '/d') : '';   // 先に番号だけ見る（上書きされたあとの、ちがう画像を読まない）
    } catch (e) {
      if (!denied(e)) return { error: 'net' };
      d = '';   // 上書きされて、ほかの人あての画像になっている
    }
    if (typeof d !== 'string' || !DATA.test(d)) d = '';
    await put(me, m.mid, d);
  }
  const x = DATA.exec(d || '');
  if (!x) return { error: 'gone' };
  return { blob: new Blob([Uint8Array.from(atob(x[2]), (c) => c.charCodeAt(0))], { type: x[1] }) };
}

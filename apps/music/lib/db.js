// MagiMusic — この端末の中の置き場（IndexedDB の箱 x2-music）（★ 2026-12-24）
// ・songs：曲の情報（アカウントごと）・audio：音のファイル・art：絵・bake：イコライザをかけた音（いつでも作り直せる）・kv：プレイリスト・設定・つづき
// ・★ Firebase には何も送らない（曲は大きく、無料枠をこえるとアプリ全体が止まるため）
const V = 1;
let dbP = null;
export const db = () => (dbP ||= new Promise((res, rej) => {
  const q = indexedDB.open('x2-music', V);
  q.onupgradeneeded = () => {
    const d = q.result;
    d.createObjectStore('songs', { keyPath: 'id' }).createIndex('uid', 'uid');
    for (const s of ['audio', 'art', 'bake', 'kv']) d.createObjectStore(s);
  };
  q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); dbP = null; }; q.result.onclose = () => { dbP = null; }; res(q.result); };
  q.onerror = () => { dbP = null; rej(q.error); };
  q.onblocked = () => { dbP = null; rej(new Error('blocked')); };
}));
/** いくつかの置き場を、まとめて1回で書く（途中で失敗したら、何も書かれない） */
export async function tx(stores, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(stores, mode);
    let out;
    t.oncomplete = () => res(out && 'result' in out ? out.result : out);
    t.onerror = t.onabort = () => rej(t.error || new Error('abort'));
    out = fn(...[].concat(stores).map((s) => t.objectStore(s)));
  });
}
export const get = (s, k) => tx(s, 'readonly', (o) => o.get(k));
export const put = (s, v, k) => tx(s, 'readwrite', (o) => (k === undefined ? o.put(v) : o.put(v, k)));
export const del = (s, k) => tx(s, 'readwrite', (o) => { [].concat(k).forEach((x) => o.delete(x)); });
export const songsOf = (uid) => tx('songs', 'readonly', (o) => o.index('uid').getAll(uid));
export const allSongs = () => tx('songs', 'readonly', (o) => o.getAll());

/** 使っている量・置ける量・「消さないで」が通っているか */
export async function space() {
  const e = (await navigator.storage?.estimate?.().catch(() => null)) || {};
  return { used: e.usage || 0, max: e.quota || 0, kept: !!(await navigator.storage?.persisted?.().catch(() => false)) };
}
export const keep = async () => { try { return (await navigator.storage.persisted()) || (await navigator.storage.persist()); } catch { return false; } };
export const isFull = (e) => /quota/i.test(`${e?.name || ''} ${e?.message || ''} ${e?.inner?.name || ''}`);

// MagiMusic — 曲ごとの音量をそろえる（★ 2026-12-25 ご要望：曲によって元の音量がちがう。差が大きい曲だけを直し、わずかな差は直さない）
// ・測るもの：人の耳の聞こえ方に合わせた大きさ（ITU-R BS.1770 と同じ重みと、静かな所を外す決まり）
//     全体の平均 6 ＋ いちばん盛り上がる所 4 で、1つの数にする（静かな A メロが長い曲を、上げすぎないように）
// ・くらべる相手：この人の曲ぜんぶの、まん中の大きさ（だから、ほとんどの曲は元のまま鳴る）
// ・直しかた：曲のはじめから終わりまで、同じだけ上げる・下げる（曲の中の強弱は変えない）。上げるのは、音が割れない所まで
// ・測るのは1曲につき1回。画面を見ているあいだに、うしろで1曲ずつ。答えは端末の中（kv の <uid>:loud）
import * as lib from './songs.js';
import * as db from './db.js';
import { open } from './media.js';
import { hear } from './pcm.js';

const FREE = 2, FULL = 4, UP = 12, DOWN = 12;   // dB：これより近ければ直さない・これより遠ければ全部直す・上げる／下げるいちばん
const S = lib.S;
const subs = new Set();
export const on = (fn) => { subs.add(fn); };
const tell = () => subs.forEach((f) => f());
let m = {}, uid = null, ref = null, run = null, t = 0, saveT = 0, any = false, want = () => [];
/** 先に測ってほしい曲（これから鳴らす順） */
export const first = (f) => { want = f; };
/** 測った答え [音の番号, 大きさ, 上げられる幅]。まだ・測れなかった → null */
const of = (s) => { const x = m[s.id]; return x && x[0] === s.rev && x.length > 1 ? x : null; };
const todo = (s) => m[s.id]?.[0] !== s.rev;

/** この曲を何 dB 上げるか（−＝下げる・0＝そのまま） */
export function gain(s) {
  const x = S.set.lev && s && ref !== null && of(s);
  if (!x) return 0;
  const d = ref - x[1], a = Math.abs(d);
  if (a <= FREE) return 0;
  const g = d * Math.min(1, (a - FREE) / (FULL - FREE));   // さかい目で、急に変わらないように
  return Math.round(Math.max(-DOWN, Math.min(g, UP, x[2])) * 2) / 2;
}
/** 上げる曲があるか（押したときに Web Audio を用意しておくため） */
export const ups = () => any;
/** 画面に出す数：測った曲・ぜんぶ・そろえている曲 */
export function info() { const l = lib.all(); return { all: l.length, done: l.filter((s) => !todo(s)).length, hit: l.filter((s) => gain(s)).length }; }

function count() {
  const l = lib.all(), v = l.map(of).filter(Boolean).map((x) => x[1]).sort((a, b) => a - b), n = v.length;
  ref = n >= Math.max(2, Math.min(8, l.length)) || (n > 1 && !l.some(todo)) ? (v[(n - 1) >> 1] + v[n >> 1]) / 2 : null;   // はじめの数曲だけで決めない
  any = !!S.set.lev && l.some((s) => gain(s) > 0);
}
const save = (id) => { clearTimeout(saveT); saveT = setTimeout(() => { if (id === S.uid) db.put('kv', Object.fromEntries(Object.entries(m).filter(([k]) => lib.get(k))), `${id}:loud`).catch(() => {}); }, 1200); };
/** 台帳が変わった：答えを読む・足りない曲を測りはじめる */
async function sync() {
  if (uid !== S.uid) {
    run?.abort();
    const id = (uid = S.uid);
    m = {}; ref = null;
    const x = id ? await db.get('kv', `${id}:loud`).catch(() => null) : null;
    if (uid !== id) return;
    m = x || {};
  }
  count();
  tell();
  kick();
}
function kick(ms = 1500) { clearTimeout(t); t = setTimeout(go, ms); }
async function go() {
  if (run || !S.ready || !S.set.lev || document.hidden) return;
  const l = lib.all().filter(todo), w = want(), s = w.map(lib.get).find((x) => x && todo(x)) || l.sort((a, b) => b.at - a.at)[0], id = uid;
  if (!s) return;
  const stop = (run = new AbortController());
  let r = [s.rev];
  try {
    const b = await db.get('audio', s.id);
    if (b) r = [s.rev, ...(await measure(await open(b), stop.signal))];
  } catch (e) { if (e.code !== 'stop') console.warn('music loud', e); }
  run = null;
  if (id !== uid) { kick(); return; }
  if (!stop.signal.aborted) { m[s.id] = r; save(id); count(); tell(); }
  kick(250);
}
lib.on((what, x) => { if (what === 'lib' || (what === 'set' && 'lev' in x)) sync(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) run?.abort(); else kick(); });

// ---------- 測る ----------
/** 耳の聞こえ方の重み（高い音を少し強く・とても低い音を弱く）。[b0, b1, b2, a1, a2] を2つ */
function weight(rate) {
  const f = (hz, q) => { const k = Math.tan((Math.PI * hz) / rate); return [k, k / q, k * k]; };
  const [, p, kk] = f(1681.974450955533, 0.7071752369554196), vh = 10 ** (3.999843853973347 / 20), vb = vh ** 0.4996667741545416, a = 1 + p + kk;
  const [, r, jj] = f(38.13547087602444, 0.5003270373238773), c = 1 + r + jj;
  return [[(vh + vb * p + kk) / a, (2 * (kk - vh)) / a, (vh - vb * p + kk) / a, (2 * (kk - 1)) / a, (1 - p + kk) / a], [1, -2, 1, (2 * (jj - 1)) / c, (1 - r + jj) / c]];
}
const lufs = (z) => (z > 0 ? -0.691 + 10 * Math.log10(z) : -99);
const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const pct = (l, p) => l.slice().sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * p))];
/** src の [大きさ, 上げられる幅]（dB）。静かすぎて決められない → [] */
export async function measure(src, signal) {
  const E = [], K = [];   // 0.1秒ごとの、強さと山
  let co = null, z = [], n = 0, hop = 0, e = 0, k = 0, busy = performance.now();
  for await (const b of hear(src, signal)) {
    if (!co) { co = weight(b.rate); hop = Math.round(b.rate / 10); }
    const C = Math.min(2, b.ch.length), one = b.ch.length === 1 ? 2 : 1;   // 1つの音は、左右から同じに鳴る
    while (z.length < C) z.push([0, 0, 0, 0]);
    for (let p = 0, N = b.ch[0].length; p < N;) {
      const q = Math.min(N, p + hop - n);
      for (let c = 0; c < C; c++) {
        const x = b.ch[c], [[b0, b1, b2, a1, a2], [, , , d1, d2]] = co, s = z[c];
        let [u1, u2, w1, w2] = s;
        for (let i = p; i < q; i++) {
          const v = x[i], y = b0 * v + u1; u1 = b1 * v - a1 * y + u2; u2 = b2 * v - a2 * y;
          const o = y + w1; w1 = -2 * y - d1 * o + w2; w2 = y - d2 * o;
          e += o * o * one;
          if (v > k) k = v; else if (-v > k) k = -v;
        }
        for (const [i, v] of [u1, u2, w1, w2].entries()) s[i] = Math.abs(v) < 1e-30 ? 0 : v;
      }
      n += q - p; p = q;
      if (n === hop) { E.push(e / hop); K.push(k); n = 0; e = 0; k = 0; }
      if (performance.now() - busy > 7) { await new Promise((r) => { setTimeout(r, 6); }); if (signal?.aborted) throw Object.assign(new Error('stop'), { code: 'stop' }); busy = performance.now(); }   // 画面がかたまらないように
    }
  }
  const win = (len, st) => { const o = []; for (let i = 0; i + len <= E.length; i += st) o.push(mean(E.slice(i, i + len))); return o; };
  const B = win(4, 1).filter((x) => lufs(x) > -70);
  if (B.length < 10) return [];
  const th = lufs(mean(B)) - 10, I = lufs(mean(B.filter((x) => lufs(x) > th))), L = win(30, 10).map(lufs).filter((x) => x > I - 20), H = L.length ? pct(L, 0.9) : I;
  const db20 = (x) => 20 * Math.log10(Math.max(x, 1e-4));
  // 上げられる幅：ほとんどの山は割れない所まで。まれな高い山だけは 3dB まで はみ出してよい（player.js の soft がまるくおさえる）
  const up = Math.max(0, Math.min(-db20(pct(K, 0.97)), 3 - db20(Math.max(...K))));
  return [0.6 * I + 0.4 * H, up].map((x) => Math.round(x * 100) / 100);
}

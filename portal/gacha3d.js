// XEVARION II — ガチャの3D演出（src/gacha3d/）を、ガチャの画面につなぐ（★ 2026-12-22 ご指示で試作を本体へ）
// ・3Dの部品と音は、ガチャの画面（と最初の10連）を開いたあとに、裏で読んで用意する（起動では読まない）。画面を出て20秒たったら手ばなす
// ・つぎのときは、いままでの演出（gacha-result.js のカード）にもどる：
//     3Dを描けない／いちばん軽い画質でも重い（この端末に1週間覚えて、そのあとはかりなおす）／8秒たっても用意できない／途中で3Dが止まった（結果の一覧だけ出す）
//   省電力・「演出を短く」・動きを減らす設定のときは、いままでどおり演出なしで結果へ（3Dは読まない）
// ・天井の交換（ショップ）は、いままでの登場の演出のまま
// ・音は、左上のボタンで入・切（この端末に覚える）。ひくボタンを押したときに unlock() を呼ぶ（ブラウザは、押されるまで音を出させない）
import { IS_DEV } from '../core/config.js';
import { t, addWords } from '../core/i18n.js';
import * as store from '../core/store.js';
import * as power from '../core/power.js';
import { sleep } from '../ui/dom.js';
import { anim, short } from '../ui/fx.js';
import { showLoading } from '../ui/loading.js';

addWords({ 'gacha.sndOn': '音を出す', 'gacha.sndOff': '音を消す' });
store.define('gachaSnd', { scope: 'device', def: true });   // 演出の音
store.define('g3q', { scope: 'device', def: null });        // この端末の3Dの画質 { q: 2 高い・1 ふつう・0 軽い・-1 重いので使わない, t: 決めた時刻 }

const WEEK = 7 * 864e5;
const rec = () => { const r = store.get('g3q'); return r && Math.abs(Date.now() - r.t) < WEEK ? r.q : null; };
const keep = (q) => { if (rec() !== q) store.set('g3q', { q, t: Date.now() }); };
const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6L12.5 19V5L7.6 9.5z" fill="currentColor"/><path class="w" d="M16 9a4.2 4.2 0 0 1 0 6M18.6 6.4a7.9 7.9 0 0 1 0 11.2"/><path class="x" d="M16.2 9.4l5 5.2M21.2 9.4l-5 5.2"/></svg>';

let making = null, snd = null, ctx = null;   // making＝舞台の用意（Promise。中身は stage.js の舞台か null）
let uses = 0, bye = 0, nap = 0, fails = 0, onLost = null;
const can = () => !short() && rec() !== -1 && fails < 2;

/** この画面のコマ数（iPhone の低電力モードなどでは 30 までしか出ない）。読みこみで遅れたコマにまどわされないように、速いほうから3番目を見る */
const beat = () => new Promise((res) => {
  const d = [];
  let p = 0;
  const f = (n) => { if (p) d.push(n - p); p = n; if (d.length < 11) requestAnimationFrame(f); else res(d.sort((a, b) => a - b)[2] > 25 ? 30 : 60); };
  requestAnimationFrame(f);
  setTimeout(() => res(60), 1500);
});

/** 舞台を用意する（1回だけ。用意できなければ null） */
function warm() {
  if (!can()) return Promise.resolve(null);
  if (making) return making;
  const me = making = (async () => {
    const [{ createStage }, { createSound }] = await Promise.all([import('../gacha3d/stage.js'), import('../gacha3d/sound.js')]);
    const so = (snd ||= createSound(store.get('gachaSnd')));
    if (so.on) so.load('base');
    let s = null;
    const stopped = () => {   // 端末が3Dを止めた（ほかのアプリを使っているあいだなど）
      if (!document.hidden) fails++;
      if (onLost) onLost();
      else if (making === me) { making = null; s?.dispose(); }   // 見せていないとき：つぎにひくときに作りなおす
    };
    s = await createStage({ snd: so, q: rec() ?? 2, base: await beat(), onLost: stopped });
    so.now = s.now;
    if (IS_DEV) window.__x2g3 = s;   // 手元の試験だけ（docs/testing.md「ガチャの3D演出」）
    keep(s.q === 0 && s.ms > 40 ? -1 : s.q);
    if (rec() === -1 || making !== me) { s.dispose(); return null; }   // 重すぎる・用意のあいだに画面を出た
    return s;
  })().catch((e) => {
    if (making !== me) return null;   // 用意のあいだに画面を出た
    console.warn('ガチャの3D演出は使えません（いままでの演出にします）', e);
    fails++;
    making = null;
    return null;
  });
  return me;
}

/** ガチャの画面を開いているあいだ使う（少したってから、裏で用意をはじめる）。返ってきた関数で手ばなす */
export function use() {
  uses++;
  clearTimeout(bye);
  const id = setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { if (uses) warm(); }, { timeout: 1500 }), 900);
  let on = true;
  return () => {
    if (!on) return;
    on = false;
    clearTimeout(id);
    if (!--uses) bye = setTimeout(drop, 20000);
  };
}
function drop() {
  const m = making;
  making = null;
  m?.then((s) => s?.dispose());
  snd?.drop();
  snd = null;
  ctx?.close().catch(() => {});
  ctx = null;
}

/** 音を出せるようにする。ボタンを押したその場で呼ぶ */
export function unlock() {
  clearTimeout(nap);
  if (!can() || !store.get('gachaSnd')) return;
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return;
  if (!ctx) { try { ctx = new A({ sampleRate: 44100, latencyHint: 'interactive' }); } catch { try { ctx = new A(); } catch { return; } } }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  snd?.open(ctx);
}
/** 音の出口を休ませる（電池のため・ひびきが消えたころに） */
export function rest() {
  clearTimeout(nap);
  nap = setTimeout(() => { if (ctx?.state === 'running') ctx.suspend().catch(() => {}); }, 3200);
}

/**
 * 3Dの演出を見せて、結果の画面で OK が押されるまで待つ
 * @param {HTMLElement} host  演出の板（.gx）
 * @param {object[]} cards    カードの一覧（gacha3d/stage.js の形）
 * @param {{foot: string, ok: string, say: string}} o  結果の下に出すまとめ（HTML）・ボタンの言葉・読み上げ用の文
 * @returns {Promise<'done'|'grid'|'no'>}  おわった・途中で止まった（結果の一覧だけ出す）・使えない（いままでの演出で）
 */
export async function show(host, cards, { foot, ok, say }) {
  if (!can()) return 'no';
  const free = use();   // 見せているあいだは、片づけない
  const wait = showLoading({ delay: 400 });
  let s = null;
  try {
    s = await Promise.race([warm(), sleep(8000)]);
    if (s && snd.on) await Promise.race([snd.load('base'), sleep(2500)]);
  } finally { wait.done(); }
  if (!s || s.lost) { rest(); free(); return 'no'; }

  const go = power.hold();   // 下の画面の動き（花びらなど）は、見えないので止める
  const els = [];
  const add = (tag, cls, html) => { const e = document.createElement(tag); if (tag === 'button') e.type = 'button'; e.className = cls; e.innerHTML = html; host.appendChild(e); els.push(e); return e; };
  const seen = power.onVisible((v) => { if (ctx) (v ? ctx.resume() : ctx.suspend()).catch(() => {}); });
  const tap = () => s.tap();
  let how = 'no';
  try {
    if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); snd.open(ctx); }   // iPhone は、電話などのあとに止まっていることがある
    host.classList.add('g3');
    s.canvas.setAttribute('aria-label', say);
    s.mount(host);
    anim(host, [{ opacity: 0 }, { opacity: 1 }], { d: 240, fill: 'none' });

    const plate = add('div', 'g3-plate', '<small></small><b></b><p><i></i><span></span></p><em></em>');
    plate.lastChild.textContent = t('gacha.tapNext');
    const skip = add('button', 'gx-skip', '');
    skip.textContent = t('gacha.skip');
    const sb = add('button', 'g3-snd', SPEAKER);
    const look = () => { sb.classList.toggle('off', !snd.on); sb.setAttribute('aria-pressed', String(snd.on)); sb.setAttribute('aria-label', t(snd.on ? 'gacha.sndOff' : 'gacha.sndOn')); };
    look();
    sb.addEventListener('click', (e) => { e.stopPropagation(); store.set('gachaSnd', !snd.on); snd.on = !snd.on; unlock(); look(); });
    skip.addEventListener('click', (e) => { e.stopPropagation(); s.skip(); });
    host.addEventListener('click', tap);

    let res = null;
    let pressed;
    const closed = new Promise((r) => { pressed = r; });
    const hooks = {
      /** キャラの名札 */
      plate(r) {
        plate.classList.toggle('on', !!r);
        if (!r) return;
        const [en, nm, row] = plate.children;
        en.textContent = r.en;
        nm.textContent = r.name[0];
        if (r.name[1]) { const s2 = document.createElement('span'); s2.textContent = r.name[1]; nm.appendChild(s2); }
        plate.className = `g3-plate on ${r.el}`;
        row.firstChild.textContent = r.elName;
        row.lastChild.textContent = r.tag;
        row.lastChild.classList.toggle('mx', r.max);
      },
      /** 結果の画面：まとめと OK */
      result() {
        skip.remove();
        res = add('div', 'g3-res', `${foot}<div class="gx-foot"><button type="button" class="x-btn primary" data-ok></button></div>`);
        const b = res.querySelector('[data-ok]');
        b.textContent = ok;
        b.addEventListener('click', (e) => { e.stopPropagation(); pressed('done'); }, { once: true });
        anim(res, [{ opacity: 0 }, { opacity: 1 }], { d: 260 });
      },
      /** 結果のカードを置いてよい所（上のボタンの下から、まとめの上まで） */
      area() {
        const h = host.getBoundingClientRect(), a = sb.getBoundingClientRect(), b = res?.getBoundingClientRect();
        return [(h.width < h.height ? a.top : a.bottom + 4) - h.top, b ? h.bottom - b.top : 0];
      },
    };

    const broken = new Promise((r) => { onLost = () => r('grid'); });
    how = 'grid';   // ここから先でうまくいかなかったら、結果の一覧だけ出す
    snd.cue('press');
    s.play(cards, hooks).catch((e) => { console.error(e); if (!res) onLost?.(); });
    if (!s.lost) how = await Promise.race([closed, broken]);
    snd.hush(how === 'done' ? 0.5 : 0.15);
    if (how === 'done') { fails = 0; await anim(host, [{ opacity: 1 }, { opacity: 0 }], { d: 200 }); }
  } catch (e) {
    console.error(e);
  } finally {   // 何が起きても、下の画面の動きと音の出口をもとにもどす
    onLost = null;
    host.removeEventListener('click', tap);
    const { q, stat, lost } = s;
    s.unmount();
    if (lost) { making = null; s.dispose(); } else if (q === 0 && stat.low > 2) keep(-1); else keep(q);   // 途中で画質を下げたら、次からはその画質で。いちばん軽くても遅かったら、次からは使わない
    els.forEach((e) => e.remove());
    host.classList.remove('g3');
    seen();
    go();
    rest();
    free();
  }
  return how;
}

// XEVARION II — ボタンを押したときの音（★ 2026-12-28 ご提案・メニューの「音」で ON／OFF・種類・大きさ）
// ・音のファイルは持たない（Web Audio でその場で作る、ごく短い小さな音）。起動のあとに読む（boot.js）
// ・鳴らすのは click のとき＝指をはなして決まったとき（列をすべらせただけでは鳴らない）
// ・役目で少しちがう：ふつう／下のタブ／もどる・とじる（低く）／決める（2つ上がる）／スイッチ（入り＝上がる・切り＝下がる）
// ・アプリの窓の中・MagiMusic で曲を鳴らしているあいだは鳴らさない
//   （iPhone のロック画面のバーは「いちばん最後に鳴らしはじめたもの」で決まる＝ここで鳴らすと、曲のバーが動かせなくなる）
import * as prefs from '../core/prefs.js';

export const KINDS = [['crystal', 'クリスタル'], ['pop', 'ポップ'], ['melody', 'オルゴール'], ['wood', 'ウッド']];
const VOL = [0, 0.55, 1.05, 1.75];
const HIT = 'button, a[href], [role="button"], [role="switch"], .x-tap, [data-act]';
const ROLE = { tap: [1], tab: [1.125], back: [0.75], ok: [1, 1.335], on: [1, 1.5], off: [1.335, 1] };
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];   // オルゴール：押すたびに、音が1つずつ進む
let ctx = null, out = null, noise = null, nap = 0, step = 0, dir = 1;

const music = () => [...document.querySelectorAll('audio[data-magimusic]')].some((a) => !a.paused && !a.ended);

function wake() {
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return false;
  if (!ctx) {
    try { ctx = new A({ latencyHint: 'interactive' }); } catch { return false; }
    out = ctx.createGain();
    out.connect(ctx.destination);   // DynamicsCompressor は通さない（作った直後の音だけ、とても小さくなる）。いちばん大きくても 0.2 ほどなので、重なっても割れない
    noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.05), ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  clearTimeout(nap);
  nap = setTimeout(() => { if (ctx.state === 'running') ctx.suspend().catch(() => {}); }, 6000);   // 使わないあいだは休む（電池）
  return true;
}
/** 1つの音：f0→f1 へ動きながら、d 秒で消える */
function tone(t, f0, f1, d, g, type = 'sine', att = 0.002) {
  const o = ctx.createOscillator(), a = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + d * 0.45);
  a.gain.setValueAtTime(0.0001, t);
  a.gain.linearRampToValueAtTime(g, t + att);
  a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(a); a.connect(out);
  o.start(t); o.stop(t + d + 0.02);
}
function tick(t, f, q, g, d = 0.03) {
  const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), a = ctx.createGain();
  s.buffer = noise;
  b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
  a.gain.setValueAtTime(g, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(b); b.connect(a); a.connect(out);
  s.start(t); s.stop(t + d + 0.01);
}
const VOICE = {
  crystal(t, k) { tone(t, 1318.5 * k, 1318.5 * k, 0.2, 0.05); tone(t, 2637 * k, 2637 * k, 0.13, 0.022); tone(t, 3951 * k, 3951 * k, 0.07, 0.01); tick(t, 6200, 1.2, 0.02, 0.014); },
  pop(t, k) { tone(t, 380 * k, 860 * k, 0.11, 0.1, 'sine', 0.003); tick(t, 2400, 0.8, 0.018, 0.01); },
  melody(t, k) { tone(t, 1 * k, 1 * k, 0.42, 0.055, 'triangle'); tone(t, 4 * k, 4 * k, 0.12, 0.014); tick(t, 5200, 1.5, 0.014, 0.01); },
  wood(t, k) { tone(t, 940 * k, 700 * k, 0.05, 0.12, 'sine', 0.001); tick(t, 1500 * k, 3, 0.07, 0.024); },
};
/** 鳴らす。role＝役目（ROLE）・o.kind／o.vol＝ためし聞き */
export function play(role = 'tap', o = {}) {
  const c = { ...prefs.tap(), ...o };
  if (!c.on || !VOICE[c.kind] || !wake()) return;
  out.gain.setValueAtTime(VOL[c.vol] ?? VOL[2], ctx.currentTime);
  const t = ctx.currentTime + 0.004;
  (ROLE[role] || ROLE.tap).forEach((k, i) => {
    let m = k;
    if (c.kind === 'melody') { m = SCALE[step] * (role === 'back' ? 0.5 : 1); if (step + dir < 0 || step + dir >= SCALE.length) dir = -dir; step += dir; }
    VOICE[c.kind](t + i * 0.062, m);
  });
}

function roleOf(b) {
  if (b.matches('.x-tab')) return 'tab';
  if (b.matches('[role="switch"], .x-switch')) return b.classList.contains('on') || b.getAttribute('aria-checked') === 'true' ? 'off' : 'on';   // いまの向き → 押すと逆になる
  if (b.matches('[data-back], [data-x="close"], [aria-label="とじる"], [aria-label="もどる"]') || /^(やめる|とじる|閉じる|もどる|あとで)$/.test(b.textContent.trim())) return 'back';
  if (b.matches('.x-btn.primary')) return 'ok';
  return 'tap';
}
addEventListener('click', (e) => {
  if (!e.isTrusted || !prefs.tap().on || music()) return;
  const b = e.target instanceof Element && e.target.closest(HIT);
  if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true' || b.closest('[data-mute]')) return;
  try { play(roleOf(b)); } catch (err) { console.warn('tap', err?.message); }
}, { passive: true, capture: true });

// XEVARION II — 軽さと電池
// ・動作モード：自動／高画質／バランス／省電力（この端末だけの設定）
// ・動くものはすべて loop() で登録する → 1本の requestAnimationFrame で回し、コマ数の上限をかける
// ・画面が見えていない間は全部止める（描画・音・同期の待ち受けは onVisible で各自止める）
// ・「自動」：OS の「視差効果を減らす」・端末の性能・電池（読める端末だけ）・実際のコマ落ちで下げる
// ★ 2026-12-17 ご報告「特に Windows PC で電力消費が激しい」：
//   ・飾りの動き（舞う花びら など）は ambient のコマ数（バランス＝30・高画質＝60）。loop(fn, { ambient: true })
//   ・アプリの requestAnimationFrame は、どのモードでも上限のコマ数（60）まで（portal/bridge.js・120〜165Hz の画面で毎回描いていた）
//   ・ウィンドウが選ばれていない（ほかのアプリを使っている）と、1分で「さわっていない3分」と同じあつかい（idleMs が3倍で進む）
//   ・3分さわらない（＝休み）と html に data-rest → CSS のくり返しのアニメを止める（ui/components.css）
import * as store from './store.js';

store.define('power', { scope: 'device', def: 'auto' });
store.define('theme', { scope: 'device', def: 'auto' });
store.define('shortFx', { scope: 'device', def: false });

const PROFILES = {
  high: { fps: 60, ambient: 60, particles: 1, lobbyMotion: true },
  balanced: { fps: 60, ambient: 30, particles: 0.5, lobbyMotion: true },
  saver: { fps: 30, ambient: 30, particles: 0, lobbyMotion: false },
};

const listeners = new Set();
const visListeners = new Set();
const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
let mode = 'balanced';
let why = '';
let battery = null;
let dropped = 0;        // コマ落ちで省電力に下げた時刻（0＝下げていない）。★ 2026-11-30 から5分だけ（前はその起動のあいだずっと）
const DROP_MS = 5 * 60000;
let dropTimer = 0;

const weakDevice = () => {
  const m = navigator.deviceMemory;
  const c = navigator.hardwareConcurrency;
  return (m && m <= 2) || (c && c <= 2);
};

function decide() {
  const s = setting();
  if (s !== 'auto') {
    mode = s;
    why = '';
  } else {
    mode = 'balanced';
    why = 'ふつう';
    if (weakDevice()) { mode = 'saver'; why = '端末の性能'; }
    if (battery && !battery.charging && battery.level <= 0.2) { mode = 'saver'; why = '電池が少ない'; }
    if (dropped && performance.now() - dropped < DROP_MS) { mode = 'saver'; why = 'コマ落ち'; }
    else dropped = 0;
  }
  const root = document.documentElement;
  root.dataset.power = mode;
  root.dataset.motion = mqReduce.matches || store.get('shortFx') ? 'reduced' : 'full';
  for (const fn of listeners) fn(mode);
}

export const setting = () => store.get('power') || 'auto';
export function setSetting(v) { store.set('power', v); dropped = 0; decide(); }
export const currentMode = () => mode;
export const reason = () => why;
export const profile = () => PROFILES[mode];
/** 演出を短くするか（省電力・動きを減らす・設定の「演出を短く」） */
export const shortFx = () => mode === 'saver' || document.documentElement.dataset.motion === 'reduced';
export function setShortFx(on) { store.set('shortFx', !!on); decide(); }
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// ---- 1本で回す描画のループ ----
const loops = new Set();
let held = 0;           // ★ 2026-12-22 全画面の演出（ガチャの3D）の数。1以上のあいだは止める
let raf = 0;
let last = 0;
let frames = 0;
let fpsT = 0;
let slow = 0;
export let fps = 0;

/** 動くものを登録する。止めるときは返ってきた関数を呼ぶ。opt.ambient＝飾りの動き（動作モードの ambient のコマ数まで） */
export function loop(fn, opt) {
  const L = { fn, ambient: !!(opt && opt.ambient), acc: 0 };
  loops.add(L);
  kick();
  return () => loops.delete(L);
}
/** 自分で毎コマ描く全画面の演出のあいだ、下で動くものを止める（重さと電池のため・コマ落ちの判定にもかけない）。返ってきた関数でもどす */
export function hold() {
  held++;
  let on = true;
  return () => { if (on) { on = false; held--; kick(); } };
}
function kick() {
  if (!raf && loops.size && !document.hidden && !held) {
    last = fpsT = performance.now();
    frames = 0;
    slow = 0;   // ★ 2026-11-30 回ごとに数え直す（前はガチャを何回もひくと、別々の演出の遅いところが積み上がった）
    raf = requestAnimationFrame(tick);
  }
}
function tick(now) {
  raf = 0;
  if (document.hidden || !loops.size || held) return;
  const cap = profile().fps;
  const dt = now - last;
  if (dt >= 1000 / cap - 2) {
    last = now;
    frames++;
    if (now - fpsT >= 1000) {
      fps = Math.round((frames * 1000) / (now - fpsT));
      frames = 0;
      fpsT = now;
      watch(cap);
    }
    const amb = profile().ambient || cap;
    for (const L of [...loops]) {
      let ms = dt;
      if (L.ambient && amb < cap) {   // ★ 12-17 飾りの動きは間引く（たまった時間をまとめて渡す）
        L.acc += dt;
        if (L.acc < 1000 / amb - 2) continue;
        ms = L.acc; L.acc = 0;
      }
      try { L.fn(Math.min(ms, 100), now); } catch (e) { console.error(e); loops.delete(L); }
    }
  }
  raf = requestAnimationFrame(tick);
}
// 自動のとき：5秒続けて「この端末で出せるコマ数」の6割を下回ったら、5分だけ省電力へ
// ★ 2026-11-30 ご報告「ホームのパートナーの動くキャラが表示されないことがある」の真因の1つ：
//   前は上限（60）の6割＝36 を下回ると「コマ落ち」とみなし、その起動のあいだずっと省電力（パートナーは止めた絵）にしていた。
//   iPhone の低電力モードは requestAnimationFrame が 30 コマまでなので、ガチャの演出を何回か見ると（遅い秒が回をまたいで積み上がり）
//   省電力に落ちて、パートナーが動かなくなっていた。→ 出せたいちばん多いコマ数（peak・30 より下には見ない）とくらべる・回ごとに数え直す・5分でもどす
let peak = 0;
function watch(cap) {
  peak = Math.max(peak, fps);
  if (setting() !== 'auto' || mode === 'saver') { slow = 0; return; }
  const ref = Math.min(cap, Math.max(30, peak));
  slow = fps < ref * 0.6 ? slow + 1 : 0;
  if (slow >= 5) {
    dropped = performance.now();
    slow = 0;
    decide();
    clearTimeout(dropTimer);
    dropTimer = setTimeout(decide, DROP_MS + 500);   // 5分たったら元のモードにもどす（動作モードの知らせ→パートナーがまた動く）
  }
}

// ---- 見えていない間は止める ----
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else kick();
  for (const fn of visListeners) { try { fn(!document.hidden); } catch (e) { console.error(e); } }
});
export function onVisible(fn) { visListeners.add(fn); return () => visListeners.delete(fn); }

// ---- 最後にさわってからの時間（ロビーを止めるのに使う） ----
// ★ 2026-11-29：アプリの窓（iframe）の中で押したのも数える（portal/app-host.js が noteInput を付ける）。
//   画面が見えるようになったとき（裏からもどったとき）も「さわった」とみなす（前は、アプリで1分以上遊んでもどると
//   ホームのパートナーが「さわっていない」あつかいで止まったまま始まり、絵が出ないことがあった）
let lastInput = performance.now();
export function noteInput() { lastInput = performance.now(); if (document.documentElement.dataset.rest) restCheck(); }
for (const t of ['pointerdown', 'keydown', 'wheel']) addEventListener(t, noteInput, { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden) noteInput(); });
// ★ 12-17 ウィンドウが選ばれていないあいだは3倍で進む（アプリの窓 iframe を選んでいるときは hasFocus が true）。もどったら「さわった」
let blurAt = 0;
const FINE = matchMedia('(pointer: fine)');   // iPhone・iPad は選ばれているかを見ない（アプリ表示などで hasFocus がずれても止めない）
addEventListener('focus', () => { blurAt = 0; noteInput(); });
export const idleMs = () => {
  const now = performance.now();
  let ms = now - lastInput;
  if (FINE.matches && !document.hasFocus()) { if (!blurAt) blurAt = now; ms = Math.max(ms, (now - blurAt) * 3); } else blurAt = 0;   // PC（マウスの端末）だけ
  return ms;
};
// ★ 12-17 3分さわらない＝休み：html に data-rest（CSS のくり返しのアニメを止める）。5秒ごとに見る
export const REST_MS = 3 * 60000;
// ★ 12-18 止めるのは「くり返しのアニメ」（iterations が Infinity）だけ。前は CSS で .x-page の中のアニメをすべて止めていたので、
//   1回だけの出るアニメ（タイトルの絵の tt-fade・tt-zoom など）も止まり、ウィンドウを選ばずに1分おくとタイトルが白いままになった
const restPaused = new Set();
function restPause() {
  if (!document.getAnimations) return;
  for (const a of document.getAnimations()) {
    if (a.playState !== 'running' || restPaused.has(a)) continue;
    const t = a.effect?.getTiming?.();
    const el = a.effect?.target;
    if (!t || t.iterations !== Infinity || !el?.closest?.('.x-page')) continue;
    try { a.pause(); restPaused.add(a); } catch { /* 消えたアニメ */ }
  }
}
function restResume() {
  for (const a of restPaused) { try { if (a.playState === 'paused') a.play(); } catch { /* 消えたアニメ */ } }
  restPaused.clear();
}
function restCheck() {
  const de = document.documentElement;
  const rest = idleMs() >= REST_MS;
  if (rest !== !!de.dataset.rest) { if (rest) de.dataset.rest = '1'; else { delete de.dataset.rest; restResume(); } }
  if (rest) restPause();   // 休みのあいだに始まったくり返しのアニメも、5秒ごとに止める
}
setInterval(() => { if (!document.hidden) restCheck(); }, 5000);

// ---- 中身の色（自動／明るい／暗い） ----
export const theme = () => store.get('theme') || 'auto';
export function setTheme(v) { store.set('theme', v); applyTheme(); }
function applyTheme() {
  const t = theme();
  if (t === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = t;
}

export async function init() {
  applyTheme();
  mqReduce.addEventListener?.('change', decide);
  decide();
  try {
    if (navigator.getBattery) {
      battery = await navigator.getBattery();
      battery.addEventListener('levelchange', decide);
      battery.addEventListener('chargingchange', decide);
      decide();
    }
  } catch {}
}

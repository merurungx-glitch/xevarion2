// XEVARION II — 新春のごあいさつ 2027（★ 2026-12-28 ご依頼「新キャラのたきなと千尋が話して、新春のご挨拶をするシーンを長めに・どこかから振り返って見られるように」）
// ・年が明けて、はじめてホームを開いたときに1回（portal/home.js）。メニューの「思い出」（portal/memory.js）でいつでも見られる
// ・ご指定どおり一枚絵は使わない：LIVE β の2人が、セリフの読みがなに合わせて口を動かして話す（live-rich.js の talk）＋ カメラ ＋
//   景色（夜明け前 → 日の出 → 朝の3枚を重ねて入れかえる）＋ オリジナルの曲（newyear-snd.js）
// ・セリフと順番＝newyear-script.js。1行ずつ：しゃべり終わったら、少し待って次へ（AUTO）・押すと全部の字 → もう一度押すと次へ
// ・カメラ：2人の絵の座標（元の絵の px）を「世界」として、どこを（x・y）どの大きさで（s）映すかを、ばねで動かす。景色は遠いので、少しだけ動く
// ・省電力・WebGL が使えない：2人は止まった絵（カメラと文字で進む）。「演出を短く」・動きを減らす：カメラは動かさず、ふわっと切りかえる
import * as power from '../core/power.js';
import * as bond from '../core/bond.js';
import * as mail from '../core/mail.js';
import * as store from '../core/store.js';
import * as chara from '../core/chara.js';
import * as wallet from '../core/wallet.js';
import { esc, fmt, loadCSS } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { mountLive, cover } from './live.js';
import { picOf, UME } from './scene-bg.js';
import { SCRIPT, speech, fillNames } from './newyear-script.js';
import { createBgm } from './newyear-snd.js';
import { HIT, TITLE } from './newyear-map.js';
import { phrases } from '../ui/say.js';

const SEEN = 'ny27:seen', MAIL = 'e:newyear27';
const FACE = { c: [481, 177], t: [418, 200] };      // 元の絵の中の、顔のまん中
const BODY = { c: -32, t: 38 };                     // 顔から見た、体と髪のまん中（★ 2026-12-28 ご指摘「千尋が左に寄っている」：顔だけで合わせると、体が外へずれて見える）
const WHO = { c: ['chihiro', '千尋', 'CHIHIRO', 'terra'], t: ['takina', 'たきな', 'TAKINA', 'tide'], b: ['', 'たきな ＆ 千尋', '', ''] };
const FONT = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700&family=Shippori+Mincho+B1:wght@700;800&display=swap&text=';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (k) => 1 - (1 - k) ** 3;
const END = Symbol('end');
const S = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const SND = S('<path class="f" d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z"/><path class="on" d="M15 9.2a4 4 0 0 1 0 5.6M17.4 6.8a7.4 7.4 0 0 1 0 10.4"/><path class="off" d="m15.4 9.6 4.8 4.8M20.2 9.6l-4.8 4.8"/>');
const SKIP = S('<path class="f" d="M4 6.4v11.2l7.6-5.6zM12.4 6.4v11.2L20 12z"/>');

/** もう見たか（アカウントごと） */
export const seen = () => !!store.get('evGot')[SEEN];
let open = false;
/** 見せる。again＝思い出から。終わったら解決する */
export async function play({ again = false } = {}) {
  if (open) return;
  open = true;
  try { await loadCSS('portal/newyear.css'); while (await scene(again) === 'again'); } finally { open = false; }
}

async function scene(again) {
  const still = power.shortFx() || matchMedia('(prefers-reduced-motion: reduce)').matches;   // カメラを動かさない
  // 去年から遊んでいる人か（セリフが少しちがう）。アカウントを作った日はクラウドから読む＝読めなければ「去年から」
  const oldP = Promise.race([import('../core/achieve.js').then((A) => A.joinedAt()), new Promise((r) => setTimeout(r, 5000))]).then((at) => !(at >= Date.parse('2027-01-01T00:00:00+09:00')), () => true);
  const gift = again ? null : mail.list().find((m) => m.key === MAIL && !m.claimed) || null;
  const cn = bond.nickname('chihiro'), names = { t: bond.nickname('takina'), c: cn === 'あなた' ? '' : cn };
  const music = [...document.querySelectorAll('audio[data-magimusic]')].some((a) => !a.paused && !a.ended);   // MagiMusic で曲を聞いているあいだは、はじめは音なし
  const bgm = createBgm(!music);
  bgm.load();
  if (!document.getElementById('ny-font')) {
    const l = document.createElement('link');
    l.id = 'ny-font'; l.rel = 'stylesheet';
    l.href = FONT + encodeURIComponent([...new Set('2027 A HAPPY NEW YEARCHIHIROTAKINAXEVARION II二〇二七年元日夜明け前の、海のテラス新春のごあいさつ千尋たきな謹賀新年お年玉' + '＆・')].join(''));
    document.head.append(l);
  }

  // ── 部品 ──
  const root = document.createElement('div');
  root.className = 'nyo' + (still ? ' calm' : '');   // ★ 「ny」はホームとロビーの「お正月」の印なので、別の名前
  root.dataset.mute = '';
  root.dataset.act = 'dawn';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', '新春のごあいさつ 2027');
  root.innerHTML = `<div class="ny-w">
      <div class="ny-bg"><img class="dawn" alt=""><img class="rise" alt=""><img class="day" alt=""><canvas></canvas><i class="ny-ray"></i><i class="ny-sun"></i></div>
      ${['c', 't'].map((k) => `<div class="ny-ch ${k}"><img class="still" src="${chara.art(WHO[k][0], 'full-1672')}" alt="" draggable="false"></div>`).join('')}
      <i class="ny-lt"></i><canvas class="ny-fx"></canvas>
    </div>
    <i class="ny-bar"></i><i class="ny-bar b"></i>
    <div class="ny-cap"></div><div class="ny-np"></div>
    <div class="ny-kg" aria-hidden="true">${[...'謹賀新年'].map((c, i) => `<b data-c="${c}" style="--i:${i}">${c}</b>`).join('')}</div>
    <div class="ny-talk"><b class="ny-nm"></b><x-say tail="top" at=".5"></x-say><i class="ny-nx"></i></div>
    <div class="ny-fin"><small>A HAPPY NEW YEAR</small><b data-c="2027">2027</b><span>XEVARION II</span></div>
    <i class="ny-white"></i>
    <div class="ny-top"><button type="button" class="ny-b" data-n="snd" aria-label="音">${SND}</button><button type="button" class="ny-b w on" data-n="auto" aria-pressed="true">AUTO</button><button type="button" class="ny-b w" data-n="skip">SKIP${SKIP}</button></div>
    <i class="ny-pg"><i></i></i>
    <div class="ny-card"><div><small>XEVARION II</small><b>2027</b><h2>新春のごあいさつ</h2><p>たきな ＆ 千尋</p>
      <button type="button" class="ny-go" data-n="go" disabled><i></i><span>準備しています…</span></button>
      <button type="button" class="ny-sub" data-n="later">${again ? 'とじる' : 'あとで見る'}</button>
      <em>音が出ます・4分ほど</em></div></div>`;
  const $ = (q) => root.querySelector(q);
  const bg = $('.ny-bg'), dof = $('.ny-bg canvas'), fx = $('.ny-fx'), talk = $('.ny-talk'), say = $('x-say'), white = $('.ny-white'), cap = $('.ny-cap'), plate = $('.ny-np'), card = $('.ny-card');
  document.body.append(root);

  // ── 時間：over になったら、待っているところは全部 END で終わる ──
  let over = false, closed = false, tapFn = null, auto = true, waiting = false;
  const stops = new Set();
  const quit = (hard = false) => { if (hard) closed = true; if (over) return; over = true; for (const f of [...stops]) f(); };
  const wait = (ms, tap = false) => new Promise((res, rej) => {
    if (over) { rej(END); return; }
    let id = 0;
    const done = (ok) => { clearTimeout(id); stops.delete(stop); if (tapFn === go) tapFn = null; if (ok) res(ok); else rej(END); };
    const stop = () => done(0), go = () => done(2);   // 2＝押した
    stops.add(stop);
    if (tap) tapFn = go;
    if (Number.isFinite(ms)) id = setTimeout(() => done(1), ms);
  });
  const shown = async () => { while (document.hidden && !over) await wait(400); };
  const anim = (el, kf, d, o = {}) => el.animate(kf, { duration: d, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards', ...o });

  // ── 大きさとカメラ ──
  let W = 1, H = 1, tall = true, D = 190, s2 = 0.5, bw = 1, bh = 1;
  const wide = () => W / H > 0.85;
  const SHOT = {
    two: () => ({ x: 0, y: 190, s: s2, fy: 0.29 }),
    greet: () => ({ x: 0, y: 190, s: s2 * 0.97, fy: tall ? 0.35 : 0.33 }),
    c1: () => ({ x: -D + BODY.c, y: 215, s: tall ? Math.min(W / 440, H / 760) : H / 800, fy: 0.36 }),
    c2: () => ({ x: -D + BODY.c * 0.6, y: 205, s: tall ? Math.min(W / 345, H / 640) : H / 640, fy: 0.37 }),
    t1: () => ({ x: D + BODY.t, y: 235, s: tall ? Math.min(W / 440, H / 760) : H / 800, fy: 0.36 }),
    t2: () => ({ x: D + BODY.t * 0.6, y: 225, s: tall ? Math.min(W / 345, H / 640) : H / 640, fy: 0.37 }),
    sky: () => ({ x: 0, y: 190 - (H * 0.95) / s2, s: s2, fy: 0.29, bz: 1.24, by: 1 }),
    sea: () => ({ x: 0, y: 190 - (H * 0.95) / s2, s: s2, fy: 0.29, bz: tall ? 1.3 : 1.22, by: tall ? 0.5 : 0.1 }),
    end: () => ({ x: 0, y: 150, s: s2 * 0.86, fy: tall ? 0.5 : 0.52, bz: 1.12, by: 0.5 }),
    gift: () => (tall ? { ...SHOT.end(), fy: 0.425 } : { x: (W * 0.215) / (s2 * 0.86), y: 190, s: s2 * 0.86, fy: 0.42 }),   // お年玉のカードが出るとき（顔にかぶらない：縦＝少し上へ・横＝2人は左、カードは右）
  };
  const KEY = ['x', 'y', 's', 'fy', 'bx', 'by', 'bz'];
  let cam = null, to = null, vel = {}, name = 'sky', since = 0, speed = 3.4;
  const target = (n) => { const q = { bx: 0, by: 0, bz: 0, ...SHOT[n]() }; q.bx = clamp(q.x / (D * 1.2), -1, 1); q.bz ||= 1.05 + 0.14 * Math.max(0, q.s / s2 - 1); return q; };
  function shoot(n, { cut = false, w = 3.4 } = {}) {
    name = n; to = target(n); speed = w; since = performance.now();
    solo();
    if (cut || !cam || still) { cam = { ...to }; vel = {}; }
    if (still && root.classList.contains('play')) anim(root.querySelector('.ny-w'), [{ opacity: 0.35 }, { opacity: 1 }], 320, { fill: 'none' });
  }
  function fit() {
    W = root.clientWidth || 1; H = root.clientHeight || 1; tall = !wide(); D = tall ? 190 : 300;
    s2 = tall ? Math.max(W / 850, H / 2100) : H / 1180;
    const r = tall ? 940 / 1670 : 1672 / 941;                          // 絵の 横 ÷ 縦
    bw = Math.max(W, H * r); bh = bw / r;
    bg.style.width = bw + 'px'; bg.style.height = bh + 'px';
    root.classList.toggle('wide', !tall);
    const k = Math.min(1.5, devicePixelRatio || 1);
    fx.width = Math.round(W * k); fx.height = Math.round(H * k);
    pics();
    if (to) { to = target(name); cam = { ...to }; vel = {}; }
  }
  // 景色の3枚（同じ場所・時間だけちがう）と、近くを映すときの「ぼけた背景」
  let picKey = null;
  const load = {};
  function pics() {
    if (picKey === tall) return;
    picKey = tall;
    for (const [c, n] of [['dawn', 'dawn'], ['rise', 'sunrise'], ['day', 'day']]) {
      const im = bg.querySelector('.' + c), src = picOf(n, true, !tall);
      load[c] = new Promise((res) => { im.onload = () => res(im); im.onerror = () => { im.onerror = res; im.src = picOf('day', true, !tall); res(im); }; });
      im.src = src;
    }
    blur();
  }
  function blur() {
    const c = root.dataset.act;
    load[c]?.then((im) => {
      if (closed || !im.naturalWidth || root.dataset.act !== c) return;
      const w = tall ? 72 : 128, h = Math.round((w * im.naturalHeight) / im.naturalWidth), a = document.createElement('canvas'), x = dof.getContext('2d');
      a.width = Math.round(w / 2); a.height = Math.round(h / 2);
      const y = a.getContext('2d');
      y.imageSmoothingQuality = x.imageSmoothingQuality = 'high';
      y.drawImage(im, 0, 0, a.width, a.height);
      dof.width = w * 2; dof.height = h * 2;
      x.drawImage(a, 0, 0, w * 2, h * 2);
    });
  }
  const act = (a) => { root.dataset.act = a; blur(); };

  // ── 2人 ──
  const live = {}, P = { c: { dx: 0, dy: 0, z: 0 }, t: { dx: 0, dy: 0, z: 0 } };
  let ready = 0;
  for (const k of ['c', 't']) {
    live[k] = mountLive($('.ny-ch.' + k), WHO[k][0], { free: true, dpr: 2, fps: 60, onRich: () => { ready++; } });
    if (live[k]) live[k].place(0.5, 0, 0);
  }
  const vis = (k, on) => { P[k].here = on; solo(); };
  /** 横長の画面で1人に寄ったときは、もう1人をかくす（手や髪だけが、画面のはしに映りこむ） */
  function solo() {
    const one = !tall && /^[ct]\d/.test(name) ? name[0] : '';
    for (const k of ['c', 't']) $('.ny-ch.' + k).classList.toggle('in', !!P[k].here && (!one || one === k));
  }
  const hop = (k, n = 1) => { if (n) P[k].hop = { t: 0, n }; };
  const jumpOf = (h, dt) => { h.t += dt / 0.36; if (h.t >= h.n) return null; const u = h.t % 1; return -30 * 4 * u * (1 - u); };

  // ── 花びらと金の粉 ──
  const N = power.profile().particles * (still ? 0 : 1.5), bits = [], x = fx.getContext('2d');
  let wind = 0.5, gust = 0;
  const sprite = (w, draw) => { const c = document.createElement('canvas'); c.width = c.height = w; draw(c.getContext('2d'), w / 2); return c; };
  const PET = UME.map(([a, b]) => sprite(56, (g, r) => {
    const q = g.createRadialGradient(r, r * 1.5, r * 0.1, r, r, r * 1.05);
    q.addColorStop(0, b); q.addColorStop(0.75, a); q.addColorStop(1, b);
    g.fillStyle = q; g.beginPath(); g.moveTo(r, r * 1.86);
    g.bezierCurveTo(r * 0.02, r * 1.3, r * 0.12, r * 0.16, r, r * 0.2); g.bezierCurveTo(r * 1.88, r * 0.16, r * 1.98, r * 1.3, r, r * 1.86); g.fill();
  }));
  const GOLD = sprite(32, (g, r) => { const q = g.createRadialGradient(r, r, 0, r, r, r); q.addColorStop(0, '#fff'); q.addColorStop(0.22, 'rgba(255,232,160,.95)'); q.addColorStop(0.5, 'rgba(255,196,84,.35)'); q.addColorStop(1, 'rgba(255,180,60,0)'); g.fillStyle = q; g.fillRect(0, 0, r * 2, r * 2); });
  const rnd = (a, b) => a + Math.random() * (b - a);
  function petal(first) {
    const z = Math.random() ** 1.6;
    bits.push({ p: 1, im: PET[Math.floor(Math.random() * 3)], z, x: first ? rnd(-0.1, 1.1) * W : rnd(-0.5, 0.9) * W, y: first ? rnd(-0.1, 1) * H : -30, s: 7 + 17 * z, r: rnd(0, 6.3), w: rnd(-1.6, 1.6), f: rnd(0, 6.3), g: rnd(1.4, 3), vx: 0, vy: 0, t: 0, d: 99 });
  }
  function burst(n, y0 = 0.36, gold = 0.5) {
    for (let i = 0; i < n * N; i++) {
      const a = rnd(0, 6.283), v = rnd(120, 620) * (tall ? 1 : 1.5), au = Math.random() < gold;
      bits.push({ p: !au, im: au ? GOLD : PET[Math.floor(Math.random() * 3)], z: 0.7, x: W / 2, y: H * y0, s: au ? rnd(5, 17) : rnd(10, 22), r: rnd(0, 6.3), w: rnd(-4, 4), f: rnd(0, 6.3), g: rnd(2, 5), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, t: 0, d: rnd(2.2, 4.6) });
    }
  }
  function drawBits(dt) {
    const k = fx.width / W, want = { dawn: 8, rise: 20, day: 15 }[root.dataset.act] * N * (tall ? 1 : 1.7);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, fx.width, fx.height);
    if (!N) return;
    let n = 0;
    for (const b of bits) if (b.p && b.d === 99) n++;
    if (n < want && Math.random() < 0.2) petal(false);
    if (root.dataset.act === 'rise' && Math.random() < 0.1 * N) bits.push({ p: 0, im: GOLD, z: 0.5, x: rnd(0, W), y: rnd(0.35, 1) * H, s: rnd(4, 11), r: 0, w: 0, f: rnd(0, 6.3), g: 1, vx: rnd(-8, 8), vy: rnd(-34, -12), t: 0, d: rnd(2, 4.5) });
    gust *= Math.exp(-dt * 0.8);
    const air = (wind + gust) * 60;
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.t += dt;
      const drag = Math.exp(-dt * 1.7);
      b.vx = b.vx * drag; b.vy *= drag;
      if (b.p) { b.x += (b.vx + air * (0.5 + b.z) + Math.sin(b.t * b.g + b.f) * 26) * dt; b.y += (b.vy + 30 + 46 * b.z) * dt; b.r += b.w * dt; } else { b.x += b.vx * dt; b.y += (b.vy + (b.d < 99 ? 8 : 0)) * dt; }
      if (b.t > b.d || b.y > H + 40 || b.x > W + 60) { bits.splice(i, 1); continue; }
      const a = Math.min(1, b.t * 3, (b.d - b.t) * 1.4) * (b.p ? 0.92 : 0.6 + 0.4 * Math.sin(b.t * 7 + b.f)), c = Math.cos(b.r) * b.s * k, q = Math.sin(b.r) * b.s * k, roll = b.p ? 0.35 + 0.65 * Math.abs(Math.cos(b.t * b.g + b.f)) : 1;
      x.globalAlpha = clamp(a);
      x.globalCompositeOperation = b.p ? 'source-over' : 'lighter';
      x.setTransform(c * roll, q * roll, -q, c, b.x * k, b.y * k);
      x.drawImage(b.im, -0.5, -0.5, 1, 1);
    }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  }

  // ── 毎コマ ──
  let raf = 0, last = performance.now(), dofV = -1;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    if (now - last < 1000 / (power.profile().fps || 60) - 3 || document.hidden) return;
    last = now;
    if (!cam) return;
    for (const k of KEY) {   // ばね（行きすぎない）
      const v = vel[k] || 0, a = speed * speed * (to[k] - cam[k]) - 2 * speed * v;
      vel[k] = v + a * dt; cam[k] += vel[k] * dt;
    }
    const t = now / 1000, push = still ? 1 : 1 + 0.011 * Math.min(9, (now - since) / 1000);
    const s = cam.s * push, cx = cam.x + (still ? 0 : (Math.sin(t * 0.61) * 3 + Math.sin(t * 0.37 + 1) * 3.4) / (1 + cam.s)), cy = cam.y + (still ? 0 : (Math.sin(t * 0.53 + 2) * 3) / (1 + cam.s));
    for (const k of ['c', 't']) {
      const q = P[k], [ax, ay] = FACE[k];
      q.dy = 0;
      if (q.hop) { const j = jumpOf(q.hop, dt); if (j === null) q.hop = null; else q.dy = j; }
      if (q.run !== undefined) { q.run += dt / 1.25; if (q.run >= 1) { q.run = undefined; q.dx = 0; } else { q.dx = 820 * (1 - ease(q.run)); q.dy -= Math.abs(Math.sin(q.run * 13)) * 24 * (1 - q.run); } }
      q.z += ((q.on ? 1 : 0) - q.z) * (1 - Math.exp(-dt * 4));
      const z = s * (1 + 0.022 * q.z), px = W / 2 + ((k === 'c' ? -D : D) + q.dx - cx) * s, py = H * cam.fy + (ay - cy + q.dy) * s;
      live[k]?.place(z, px - ax * z, py - ay * z);
    }
    const bz = cam.bz * (1 + (push - 1) * 0.5), mx = (bw * bz - W) / 2, my = (bh * bz - H) / 2;
    bg.style.transform = `translate(-50%,-50%) translate(${(-clamp(cam.bx - (cx - cam.x) * 0.01, -1, 1) * mx * 0.82).toFixed(2)}px,${(clamp(cam.by, -1, 1) * my).toFixed(2)}px) scale(${bz.toFixed(4)})`;
    const v = Math.round(clamp((cam.s / s2 - 1.12) / 0.5) * 50) / 50;
    if (v !== dofV) { dofV = v; dof.style.opacity = v * 0.92; }
    drawBits(dt);
  }

  // ── 吹き出し ──
  function speak(who, text, times, o) {
    const [, nm, , el] = WHO[who], nmEl = talk.firstElementChild, w = tall ? Math.min(W - 26, 680) : Math.min(660, W * 0.58);
    const fxX = who === 'b' ? W / 2 : W / 2 + ((who === 'c' ? -D : D) - to.x) * to.s, mid = tall ? W / 2 : clamp(W / 2 + (fxX - W / 2) * 0.55, w / 2 + 20, W - w / 2 - 20);
    talk.style.width = w + 'px'; talk.style.left = mid - w / 2 + 'px';
    talk.classList.remove('all', 'end');
    talk.dataset.el = el;
    nmEl.textContent = o.off ? '？？？' : nm;
    say.setAttribute('tail', who === 'b' ? 'none' : o.off ? 'right' : 'top');
    say.setAttribute('at', o.off ? '0.4' : clamp((fxX - (mid - w / 2)) / w, 0.14, 0.86).toFixed(2));
    say.setAttribute('aria-label', text);
    let i = 0;
    say.innerHTML = phrases(text).map((p) => `<span>${[...p].map((c) => `<i style="--d:${times[i++].toFixed(2)}s">${esc(c)}</i>`).join('')}</span>`).join('');
    talk.classList.add('in');
    if (!still) anim(talk, [{ transform: 'translateY(12px) scale(.97)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260, { fill: 'none' });
  }
  const hushTalk = () => talk.classList.remove('in', 'end');
  async function line([who, shot, text0, kana0, o = {}]) {
    await shown();
    power.noteInput();                                       // 3分さわらないと止まる決まりに、かからないように
    const [text, kana] = fillNames(text0, kana0, names), sp = speech(who, text, kana);
    shoot(shot, { cut: o.cut });
    for (const k of ['c', 't']) {
      const me = who === k || who === 'b', side = k === 'c' ? 1 : -1;
      P[k].on = me && who !== 'b';
      if (me) {
        const l = o.look || (o.to ? [side * 1.1, 0.1] : [0, 0]);
        live[k]?.look(l[0], l[1]);
        live[k]?.mood(o.m);
        live[k]?.talk(sp.beats, { cue: o.cue || '', hits: sp.hits });
        hop(k, o.hop);
      } else {
        live[k]?.look(side * 1.05, 0.05);
        live[k]?.mood({ smile: 0.28, tilt: side * 1.5 });
      }
    }
    if (o.plate) namePlate(o.plate);
    if (o.do) DO[o.do]();
    speak(who, text, sp.times, o);
    waiting = false;
    if (await wait(sp.len * 1000 + 80, true) === 2) { talk.classList.add('all'); for (const k of ['c', 't']) live[k]?.quiet(); }   // 押した → 字を全部出す
    talk.classList.add('end');
    waiting = true;
    await wait(auto ? (o.after ?? 560 + text.length * 14) : Infinity, true);
    waiting = false;
  }
  function namePlate(k) {
    const [, nm, en, el] = WHO[k];
    plate.className = `ny-np ${k} ${el}`;
    plate.innerHTML = `<b>${nm}</b><small>${en}</small>`;
    void plate.offsetWidth;
    plate.classList.add('in');
  }

  // ── 話さない場面 ──
  const flash = (a, inMs, outMs) => anim(white, [{ opacity: 0 }, { opacity: a, offset: inMs / (inMs + outMs) }, { opacity: 0 }], inMs + outMs, { easing: 'ease-in-out' }).finished.catch(() => {});
  const caption = async (html, ms) => { cap.innerHTML = html; cap.classList.add('in'); await wait(ms); cap.classList.remove('in'); };
  const letters = (s, d = 0) => [...s].map((c, i) => `<i style="--d:${(d + i * 0.09).toFixed(2)}s">${c}</i>`).join('');
  let sun = [];   // 日の出の動き（終わっても、光は残る）
  const DO = {
    async open() {
      act('dawn');
      if (name !== 'sky' || !cam) shoot('sky', { cut: true });   // はじめのカードのうしろで、もう空を映している
      vis('c', true); vis('t', false);
      live.c?.mood({ smile: 0.1 }); live.c?.look(-1.2, -0.3); live.t?.mood({}); live.t?.look(-1, 0);
      bgm.go('dawn');
      await wait(900);
      const cp = caption(`<b>${letters('二〇二七年 元日')}</b><span>${letters('夜明け前の、海のテラス', 0.9)}</span>`, 3900);
      cp.catch(() => {});
      await wait(2300);
      shoot('two', { w: 1.15 });                             // 空から、カメラがおりてくる
      await cp;
      await wait(500);
    },
    async steps() { hushTalk(); shoot('two'); bgm.steps(); live.c?.look(1.2, 0); live.c?.mood({ smile: 0.3 }); await wait(700); },
    async runin() { hushTalk(); P.t.dx = 820; P.t.run = 0; vis('t', true); gust = 1.6; await wait(1150); },
    async sunrise() {
      hushTalk(); plate.classList.remove('in');
      root.classList.add('film');
      await wait(350);
      vis('c', false); vis('t', false);
      shoot('sea', { w: 1.5 });
      bgm.go('rise');
      const T = HIT * 1000, L = { easing: 'linear' };
      const run = sun = [
        anim(bg.querySelector('.rise'), [{ opacity: 0 }, { opacity: 0.18, offset: 0.35 }, { opacity: 0.6, offset: 0.75 }, { opacity: 1 }], T, L),
        anim($('.ny-sun'), [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.3,.05)' }, { opacity: 0.55, transform: 'translate(-50%,-50%) scale(.75,.16)', offset: 0.5 }, { opacity: 0.9, transform: 'translate(-50%,-50%) scale(1,.5)', offset: 0.9 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.25)' }], T, L),
      ];
      stops.add(clear);
      function clear() { run.forEach((a) => a.finish()); stops.delete(clear); }
      await wait(T - 160);
      flash(0.96, 200, 1900);
      await wait(200);
      act('rise'); clear();
      root.classList.add('lit');
      gust = 5; burst(80, tall ? 0.32 : 0.43, 0.7);
      await wait(2100);
      root.classList.remove('film');
      vis('c', true); vis('t', true);
      await wait(350);
    },
    kinga() { root.classList.add('kinga'); burst(90, 0.3, 0.4); gust = 3; if (!still) flash(0.35, 90, 700); setTimeout(() => root.classList.remove('kinga'), 5200); },
    async day() {
      hushTalk(); root.classList.remove('kinga');
      anim(white, [{ opacity: 0 }, { opacity: 1 }], 800, { easing: 'ease-in' });
      await wait(820);
      act('day'); sun.forEach((a) => a.cancel()); root.classList.remove('lit'); shoot('sky', { cut: true });
      anim(white, [{ opacity: 1 }, { opacity: 0 }], 1300, { easing: 'ease-out' });
      gust = 2.4;
      await wait(1100);
      shoot('two', { w: 1.3 });
      await wait(1900);
    },
    async finale() {
      hushTalk();
      bgm.go('end');
      shoot('end', { w: 1.5 });
      for (const k of ['c', 't']) { P[k].on = false; live[k]?.look(0, 0); live[k]?.mood({ smile: 0.7, blush: 0.15 }); }
      await wait(TITLE * 1000);
      flash(0.8, 110, 1500);
      root.classList.add('title');
      gust = 4; burst(130, 0.3, 0.55);
      for (const k of ['c', 't']) { hop(k, 1); live[k]?.talk([], { cue: k === 'c' ? 'welcome' : 'laugh' }); }
      await wait(4300);
    },
  };

  // ── 押す・キー・画面の変化 ──
  let resolveCard = null;
  const paintSnd = () => { const b = $('[data-n="snd"]'); b.classList.toggle('mute', !bgm.on); b.setAttribute('aria-label', bgm.on ? '音を消す' : '音を出す'); };
  paintSnd();
  const onClick = (e) => {
    if (bgm.on) bgm.open();                                  // 押したときに、音を出す許可をもらう（iPhone）
    const b = e.target.closest?.('[data-n]');
    if (!b) { if (!resolveCard) tapFn?.(); return; }
    if (b.disabled) return;
    const n = b.dataset.n;
    if (n === 'snd') { bgm.set(!bgm.on); paintSnd(); } else if (n === 'auto') { auto = !auto; b.classList.toggle('on', auto); b.setAttribute('aria-pressed', auto); if (auto && waiting) tapFn?.(); } else if (n === 'skip') quit(again); else resolveCard?.(n);
  };
  root.addEventListener('click', onClick);
  const onKey = (e) => {
    if (document.querySelector('.fx-get')) return;
    if (e.key === 'Escape') { e.preventDefault(); if (resolveCard) resolveCard('later'); else quit(again); } else if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest?.('button')) { e.preventDefault(); if (resolveCard) $('.ny-card:not(.out) .ny-go:not(:disabled), .ny-end .ny-go:not(:disabled)')?.click(); else tapFn?.(); }
  };
  addEventListener('keydown', onKey);
  const onHash = () => quit(true);                           // もどるボタンなどで画面が変わった → 閉じる
  addEventListener('hashchange', onHash);
  const onVis = () => { bgm.nap(document.hidden); last = performance.now(); if (!document.hidden) awake(); };
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(fit);
  ro.observe(root);
  let lock = null;
  const awake = () => { navigator.wakeLock?.request('screen').then((w) => { if (closed) w.release(); else lock = w; }).catch(() => {}); };   // AUTO で見ているあいだ、画面が暗くならないように
  const rest = [power.hold(), cover()];
  const ask = () => new Promise((res) => { const off = () => done('later'); const done = (v) => { resolveCard = null; stops.delete(off); res(v); }; if (over) { res('later'); return; } resolveCard = done; stops.add(off); });

  fit();
  shoot('sky', { cut: true });
  raf = requestAnimationFrame(frame);
  requestAnimationFrame(() => root.classList.add('in', 'on'));

  let out = '';
  try {
    // はじめのカード：2人と景色の準備ができたら「はじめる」
    const go = $('.ny-go'), first = ask();
    Promise.race([Promise.all([load.dawn, load.rise, load.day, (async () => { const t0 = performance.now(); while (!closed && ready < 2 && performance.now() - t0 < 7000 && power.profile().lobbyMotion) await new Promise((r) => setTimeout(r, 120)); })()]), new Promise((r) => setTimeout(r, 12000))])
      .then(() => { if (closed) return; go.disabled = false; go.lastElementChild.textContent = 'はじめる'; });
    const a = await first;
    if (!again && !closed) store.flag('evGot', SEEN);        // 見はじめた・「あとで見る」を選んだ → つぎからは自動では出さない
    if (a !== 'go') { if (!again && !closed) toast('メニューの「思い出」から、いつでも見られます', 3200); return ''; }
    awake();
    card.classList.add('out');
    root.classList.add('play');
    const bar = $('.ny-pg > i'), old = await oldP, lines = SCRIPT.filter((L) => { const o = L[4]?.only; return !o || (o === 'first' ? !!gift : o === 'old' ? old : !old); });
    try {
      for (const [i, L] of lines.entries()) {
        bar.style.width = ((i / lines.length) * 100).toFixed(1) + '%';
        if (L.do) await DO[L.do](); else await line(L);
      }
    } catch (e) { if (e !== END) console.error('newyear', e); }
    if (closed) return '';
    out = await ending();
  } finally {
    closed = true;
    cancelAnimationFrame(raf);
    ro.disconnect();
    removeEventListener('keydown', onKey);
    removeEventListener('hashchange', onHash);
    document.removeEventListener('visibilitychange', onVis);
    lock?.release?.().catch(() => {});
    bgm.end(0.8);
    if (out !== 'again') { root.style.pointerEvents = 'none'; await anim(root, [{ opacity: 1 }, { opacity: 0 }], 420, { easing: 'ease' }).finished.catch(() => {}); }
    for (const k in live) live[k]?.destroy();
    rest.forEach((f) => f());
    root.remove();
  }
  if (out?.items) { const { earnCard } = await import('../ui/earn.js'); await earnCard(out.items, { sub: esc(out.title) }); }
  return out === 'again' ? 'again' : '';

  /** おわりのカード：はじめて＝お年玉／思い出から＝もう一度・とじる */
  async function ending() {
    if (over) {                                              // 飛ばした → おわりの場面へ
      over = false;
      hushTalk(); cap.classList.remove('in'); plate.classList.remove('in');
      root.classList.remove('film', 'kinga', 'lit');
      act('day'); sun.forEach((a) => a.cancel()); shoot('end', { cut: true }); vis('c', true); vis('t', true);
      for (const k of ['c', 't']) { P[k].on = false; P[k].run = undefined; P[k].dx = 0; live[k]?.look(0, 0); live[k]?.mood({ smile: 0.6 }); live[k]?.quiet(); }
      bgm.go('day');
      flash(1, 60, 900);
      root.classList.add('title');
    }
    root.classList.add('done');
    if (gift) shoot('gift', { w: 2.6 });
    const where = '<p class="ny-mm">このムービーは、メニューの<b>「思い出」</b>から<span>いつでも見返せます</span></p>';   // ★ 2026-12-28 ご指摘「最後に、どこで見返せるか表示する？」
    const box = document.createElement('div');
    box.className = 'ny-end';
    box.innerHTML = gift
      ? `<h3>お年玉</h3><p>たきなと千尋から、あなたへ</p><ul>${Object.entries(gift.items).map(([k, n]) => `<li><i class="x-cur ${wallet.cls(k)}"></i><b>${k === 'xeva' ? fmt(n) : '×' + fmt(n)}</b></li>`).join('')}</ul>
        <button type="button" class="ny-go" data-n="gift"><i></i><span>お年玉を受け取る</span></button><button type="button" class="ny-sub" data-n="close">あとで受け取る（メールにあります）</button>${where}`
      : `${again ? '' : where}<button type="button" class="ny-go" data-n="close"><i></i><span>とじる</span></button><button type="button" class="ny-sub" data-n="again">もう一度見る</button>`;
    root.append(box);
    requestAnimationFrame(() => box.classList.add('in'));
    for (;;) {
      const a = await ask();
      if (a === 'again') return 'again';
      if (a !== 'gift') return '';
      const b = box.querySelector('.ny-go');
      b.disabled = true;
      b.lastElementChild.textContent = '受け取っています…';
      const items = await mail.claim(MAIL).catch(() => null);
      if (closed) return '';
      if (items) return { items, title: gift.title };
      const left = mail.list().find((m) => m.key === MAIL && !m.claimed);
      if (!left) return '';
      toast('受け取れませんでした。メールから、もう一度ためしてください', 3200);
      return '';
    }
  }
}

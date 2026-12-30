// XEVARION II — 新キャラの登場の演出（★ 2026-12-30 ご依頼「新キャラを実装する際…ホームに豪華な演出を表示するのはどうでしょうか」）
// ・新しい子が登場したあと、はじめてホームを開いたときに1回（portal/home.js）。メニューの「思い出」でいつでも見られる。だれがいつ＝portal/debut-data.js
// ・流れ（曲の小節に合わせて進む・1小節＝debut-snd.js の BAR）：
//     星が落ちる（2小節）→ NEW MEMBERS（2）→ 1人ずつ［目もとのカットイン（1）→ カメラが引いて一枚絵（2）→ 立ち絵で登場（3）］→ ならんで、ガチャへの案内（くり返し）
// ・押すと、つぎの場面へ（曲もその場所へ飛ぶ）。SKIP＝おわりの場面へ
// ・絵は、いつもの横長の絵と立ち絵（LIVE β）だけで作る：目もとのカットインは、横長の絵を目に寄って映し、そのままカメラを引いて全体を見せる
// ・背景は WebGL2 のシェーダー1枚（属性ごとの模様：水面・こもれび・炎・星・宇宙）。使えないときは、色のグラデーション
// ・「演出を短く」・動きを減らす・省電力：おわりの場面だけを、ふわっと出す
import * as power from '../core/power.js';
import * as bond from '../core/bond.js';
import * as chara from '../core/chara.js';
import { byId as gachaById, isOpen, untilStr, lastMinute } from '../core/gacha.js';
import { IS_DEV } from '../core/config.js';
import { esc, loadCSS } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { sayHTML } from '../ui/say.js';
import { ico } from '../ui/icons.js';
import { mountLive, cover } from './live.js';
import { eyeIn, markSeen } from './debut-data.js';
import { createSound, BAR } from './debut-snd.js';
import { createSky } from './debut-gl.js';
import { UME } from './scene-bg.js';

const MS = BAR * 1000, TILT = -11;      // 帯のかたむき（度）
const EL = {   // 属性：名前・3色（うすい・ふつう・こい）
  flare: ['FLARE', '#ffe3d0', '#ff6a4d', '#b3122e'], tide: ['TIDE', '#d9f6ff', '#35a7ff', '#1546c8'], terra: ['TERRA', '#f1ffd0', '#3fca7a', '#0b7a5a'], nova: ['NOVA', '#fff6c9', '#ffc02e', '#d9720a'], void: ['VOID', '#f0dcff', '#9a63ff', '#3d1fa8'],
};
const FONT = 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,900;1,900&display=swap&text=';   // 英字だけ。日本語の丸い字は、吹き出し（ui/say.js）が読む
const END = Symbol('end');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = (a, b) => a + Math.random() * (b - a);
const outExpo = (k) => (k >= 1 ? 1 : 1 - 2 ** (-10 * k));
const inOut = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const S = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const SND = S('<path class="f" d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z"/><path class="on" d="M15 9.2a4 4 0 0 1 0 5.6M17.4 6.8a7.4 7.4 0 0 1 0 10.4"/><path class="off" d="m15.4 9.6 4.8 4.8M20.2 9.6l-4.8 4.8"/>');
const SKIP = S('<path class="f" d="M4 6.4v11.2l7.6-5.6zM12.4 6.4v11.2L20 12z"/>');

let open = false;
/** 見せる。d＝debut-data.js の1つ・go＝画面の切りかえ・again＝思い出から。流したら true */
export async function play(d, { go = null, again = false } = {}) {
  if (open || !d) return false;
  open = true;
  try {
    await loadCSS('portal/debut.css');
    for (;;) { const a = await scene(d, again); if (a === 'gacha') { go ? go('gacha/' + d.gacha) : (location.hash = '#/gacha/' + d.gacha); return true; } if (a !== 'again') return true; }
  } finally { open = false; }
}

async function scene(d, again) {
  const calm = power.shortFx() || !power.profile().lobbyMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cs = d.chars.map((c) => ({ ...c, ch: chara.byId(c.id), el: chara.byId(c.id).el })), many = cs.length > 1;
  const g = gachaById(d.gacha), openNow = !!g && isOpen(g);
  const music = [...document.querySelectorAll('audio[data-magimusic]')].some((a) => !a.paused && !a.ended);   // MagiMusic で曲を聞いているあいだは、はじめは音なし
  const snd = createSound(!music && !calm);
  if (!document.getElementById('db-font')) {
    const l = document.createElement('link');
    l.id = 'db-font'; l.rel = 'stylesheet';
    l.href = FONT + encodeURIComponent([...new Set('NEW MEMBERS FLARETIDETERRANOVAVOID' + cs.map((c) => c.ch.en).join(''))].join(''));
    document.head.append(l);
  }

  const root = document.createElement('div');
  root.className = `dbt${calm ? ' calm' : ''}${many ? ' two' : ''}`;
  root.dataset.mute = '';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', `新しい仲間 ${cs.map((c) => c.ch.name).join('・')}`);
  const word = (s, n) => Array.from({ length: n }, () => `<span>${s}</span>`).join('');
  root.innerHTML = `<canvas class="db-gl"></canvas>
    ${cs.map((c, i) => `<section class="db-c ${c.el}" data-i="${i}" style="--a:${EL[c.el][1]};--b:${EL[c.el][2]};--c:${EL[c.el][3]}">
      <div class="db-mq"><p>${word(EL[c.el][0], 8)}</p><p>${word(EL[c.el][0], 8)}</p></div>
      <div class="db-kv"><img alt="" draggable="false"><i></i></div>
      <div class="db-ed"><i></i><i></i></div>
      <b class="db-cry">${esc(c.cry)}</b>
      <div class="db-cp"><b>${c.copy.map((s) => `<span>${[...s].map((x, j) => `<i style="--j:${j}">${esc(x)}</i>`).join('')}</span>`).join('')}</b></div>
      <div class="db-en" aria-hidden="true">${[0, 1, 2].map((r) => `<p class="r${r}">${[...c.ch.en].map((x, j) => `<i style="--j:${j}">${x}</i>`).join('')}</p>`).join('')}</div>
      <svg class="db-rg" viewBox="-100 -100 200 200" aria-hidden="true"><circle r="92" class="a"/><circle r="84" class="b"/><circle r="97.500" class="c"/></svg>
      <div class="db-ch"><img class="still" src="${chara.art(c.id, 'full-1672')}" alt="" draggable="false"></div>
      <div class="db-nm"><em>NEW</em><b>${esc(c.ch.name)}</b><small>${c.ch.en}</small><span>${ico(c.el)}${EL[c.el][0]}</span></div>
      <x-say class="db-say" tail="top" at=".5">${sayHTML(c.line.replace('{name}', bond.nickname(c.id)))}</x-say>
    </section>`).join('')}
    <canvas class="db-fx"></canvas>
    <div class="db-ti"><small>XEVARION II</small><b>${[...(many ? 'NEW MEMBERS' : 'NEW MEMBER')].map((x, j) => `<i style="--j:${j}">${x === ' ' ? '&nbsp;' : x}</i>`).join('')}</b><p>新しい仲間が、やってきました</p></div>
    <div class="db-wp"><i></i><i></i><i></i></div>
    <i class="db-wh"></i>
    <div class="db-fin"><p>${many ? 'NEW MEMBERS' : 'NEW MEMBER'}</p>${g?.logo?.[0] ? `<img src="${g.logo[0]}" alt="${esc(g.name)}">` : `<b>${esc(g?.name || '')}</b>`}</div>
    <div class="db-end"><ul>${(d.pair || cs.map((c) => c.id).reverse()).map((id) => cs.find((c) => c.id === id)).map((c) => `<li class="${c.el}" style="--b:${EL[c.el][2]};--c:${EL[c.el][3]}">${ico(c.el)}<b>${esc(c.ch.name)}</b></li>`).join('')}</ul>
      ${openNow ? `<p>期間限定ガチャ「${esc(g.name)}」に登場${lastMinute(g) ? `<br><b>${untilStr(lastMinute(g))}</b> まで` : ''}</p>` : ''}
      ${openNow ? '<button type="button" class="db-go" data-n="gacha"><i></i><span>ガチャへ</span></button>' : ''}
      <div class="db-row"><button type="button" data-n="again">もう一度見る</button><button type="button" data-n="close">とじる</button></div>
      <small>メニューの「思い出」から、いつでも見返せます</small></div>
    <div class="db-top"><button type="button" class="db-b" data-n="snd" aria-label="音">${SND}</button><button type="button" class="db-b w" data-n="skip">SKIP${SKIP}</button></div>
    <i class="db-hint">タップでつぎへ</i>`;
  const $ = (q) => root.querySelector(q), sec = [...root.querySelectorAll('.db-c')], fx = $('.db-fx'), white = $('.db-wh'), wp = $('.db-wp');
  document.body.append(root);

  // ── 時間（曲の小節に合わせる）──
  let over = false, closed = false, tapFn = null;
  const stops = new Set();
  const quit = (hard = false) => { if (hard) closed = true; if (over && !hard) return; over = true; for (const f of [...stops]) f(); };
  /** ms まで待つ。押したら 2・時間が来たら 1（tap＝false のときは、押しても待つ） */
  const wait = (ms, tap = false) => new Promise((res, rej) => {
    if (over) { rej(END); return; }
    let id = 0;
    const done = (v) => { clearTimeout(id); stops.delete(stop); if (tapFn === hit) tapFn = null; if (v) res(v); else rej(END); };
    const stop = () => done(0), hit = () => done(2);
    stops.add(stop);
    if (tap) tapFn = hit;
    if (Number.isFinite(ms)) id = setTimeout(() => done(1), Math.max(0, ms));
  });
  const anim = (el, kf, ms, o = {}) => el.animate(kf, { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both', ...o });

  // ── 大きさ ──
  let W = 1, H = 1, tall = true, k = 1;
  const sky = createSky($('.db-gl'), EL);
  root.classList.toggle('nogl', !sky);
  const cam = cs.map(() => null);                 // 一枚絵のカメラ { x, y, s }（絵の中の場所と大きさ）
  const natural = cs.map(() => [1, 1]);
  const live = cs.map(() => null), pos = cs.map(() => null), pre = [];
  let picTall = null;
  function pics() {
    if (picTall === tall) return;
    picTall = tall;
    cs.forEach((c, i) => {
      const im = sec[i].querySelector('.db-kv img');
      pre[i] = new Promise((res) => { im.onload = () => { natural[i] = [im.naturalWidth, im.naturalHeight]; res(true); }; im.onerror = () => { if (im.dataset.b) { res(false); return; } im.dataset.b = 1; im.src = chara.art(c.id, 'banner-940'); }; });
      im.src = `assets/debut/${c.id}-${tall ? 'p' : 'w'}.webp`;
    });
  }
  function fit() {
    W = root.clientWidth || 1; H = root.clientHeight || 1; tall = W / H < 0.85;
    k = Math.min(1.5, devicePixelRatio || 1);
    fx.width = Math.round(W * k); fx.height = Math.round(H * k);
    root.classList.toggle('wide', !tall);
    root.style.setProperty('--bh', bandH() + 'px');
    sky?.size(W, H);
    pics();
  }
  /** 大きな英字の名前を、画面の幅に合わせる（字が読めたあと＝登場の直前にはかる） */
  function fitName(i) {
    const p = sec[i].querySelector('.db-en'), r = p.querySelector('.r1');
    p.style.fontSize = '100px';
    const w = [...r.children].reduce((a, e) => a + e.offsetWidth, 0) || 300;
    p.style.fontSize = Math.min((W * (tall ? 1.12 : 0.98)) / w * 100, H * (tall ? 0.34 : 0.56)) + 'px';
  }
  const bandH = () => (tall ? Math.min(H * 0.25, W * 0.6) : H * 0.42);

  // ── 一枚絵のカメラ ──
  const eyeShot = (i, z = 1, dx = 0) => { const e = eyeIn(cs[i], tall), [nw, nh] = natural[i]; return { x: e[0] * nw + dx * e[2] * nw, y: (e[1] + 0.012) * nh, s: (tall ? W * 0.44 : Math.min(W * 0.25, H * 0.42)) / (e[2] * nw) * z, fx: 0.5, fy: 0.46 }; };
  const fullShot = (i, z = 1, side = 0) => {
    const e = eyeIn(cs[i], tall), [nw, nh] = natural[i], s = Math.max(W / nw, H / nh) * z;
    const x = clamp((tall ? e[0] + side * 0.05 : 0.5 + side * 0.012) * nw, W / 2 / s, nw - W / 2 / s), y = clamp(nh * (tall ? 0.5 : 0.47), H / 2 / s, nh - H / 2 / s);
    return { x, y, s, fx: 0.5, fy: 0.5 };
  };
  let kv = null;   // { i, t0, from, to, ms, ease, open0, open1 }
  function drawKv(now) {
    if (!kv) return;
    const { i } = kv, u = clamp((now - kv.t0) / kv.ms), e = kv.ease(u), A = kv.from, B = kv.to;
    const c = { x: lerp(A.x, B.x, e), y: lerp(A.y, B.y, e), s: Math.exp(lerp(Math.log(A.s), Math.log(B.s), e)), fx: lerp(A.fx, B.fx, e), fy: lerp(A.fy, B.fy, e) };
    cam[i] = c;
    const box = sec[i].querySelector('.db-kv'), im = box.firstElementChild, ed = sec[i].querySelector('.db-ed');
    im.style.transform = `translate(${(W * c.fx - c.x * c.s).toFixed(2)}px,${(H * c.fy - c.y * c.s).toFixed(2)}px) scale(${c.s.toFixed(5)})`;
    const o = kv.open(u), h = o * bandH() / 2 + Math.max(0, o - 1) ** 2 * H * 0.9, sl = Math.tan((TILT * Math.PI) / 180) * W / 2, cy = H * 0.46;   // o：0＝とじた・1＝帯・1より大きい＝画面いっぱいへ
    box.style.clipPath = o >= 2 ? 'none' : `polygon(0 ${(cy - h - sl).toFixed(1)}px, 100% ${(cy - h + sl).toFixed(1)}px, 100% ${(cy + h + sl).toFixed(1)}px, 0 ${(cy + h - sl).toFixed(1)}px)`;
    ed.style.transform = `translateY(${cy}px) rotate(${TILT}deg)`;
    ed.children[0].style.transform = `translateY(${(-h * Math.cos(TILT * Math.PI / 180)).toFixed(1)}px)`;
    ed.children[1].style.transform = `translateY(${(h * Math.cos(TILT * Math.PI / 180)).toFixed(1)}px)`;
    if (u >= 1 && kv.next) { const n = kv.next; kv = null; n(); }
  }

  // ── 立ち絵の場所 ──
  const spot = {
    pose(i) {
      const f = cs[i].face, r = i % 2;
      if (tall) { const s = Math.max(W / 590, H / 1320); return { s, x: W * 0.5 - f[0] * s, y: H * 0.285 - f[1] * s }; }
      const s = H / 1010; return { s, x: W * (r ? 0.3 : 0.7) - f[0] * s, y: H * 0.29 - f[1] * s };
    },
    fin(i) {
      const f = cs[i].face, order = d.pair || cs.map((c) => c.id).reverse(), n = cs.length, j = order.indexOf(cs[i].id);
      if (tall) { const s = many ? Math.max(W / 880, H / 2050) : Math.max(W / 640, H / 1450); return { s, x: W * (many ? lerp(0.25, 0.75, j / (n - 1)) : 0.5) - f[0] * s, y: H * (many ? 0.4 : 0.36) - f[1] * s }; }
      const s = H / 1080; return { s, x: W * (many ? lerp(0.2, 0.485, j / (n - 1)) : 0.36) - f[0] * s, y: H * 0.29 - f[1] * s };
    },
  };
  let at = 'pose', t0 = 0;
  function drawChars(now) {
    cs.forEach((c, i) => {
      const p = spot[at](i), u = (now - t0) / 1000, z = at === 'pose' ? 1.06 - 0.06 * outExpo(clamp(u / 5)) : 1 + 0.01 * Math.sin(u * 0.5 + i);   // ゆっくり引く
      const f = c.face, X = p.x + f[0] * p.s * (1 - z), Y = p.y + f[1] * p.s * (1 - z);
      pos[i] = { s: p.s * z, x: X, y: Y };
      if (live[i]) live[i].place(p.s * z, X, Y); else sec[i].querySelector('.still').style.transform = `translate(${X}px,${Y}px) scale(${p.s * z})`;
    });
  }

  // ── 粒 ──
  const x2 = fx.getContext('2d'), N = power.profile().particles * (calm ? 0 : 1), bits = [];
  const spr = (w, f) => { const c = document.createElement('canvas'); c.width = c.height = w; f(c.getContext('2d'), w / 2); return c; };
  const glow = (a, b) => spr(48, (q, r) => { const G = q.createRadialGradient(r, r, 0, r, r, r); G.addColorStop(0, '#fff'); G.addColorStop(0.2, a); G.addColorStop(0.55, b); G.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = G; q.fillRect(0, 0, 2 * r, 2 * r); });
  const star4 = (a) => spr(64, (q, r) => { q.translate(r, r); const G = q.createRadialGradient(0, 0, 0, 0, 0, r); G.addColorStop(0, '#fff'); G.addColorStop(0.35, a); G.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = G; q.beginPath(); for (let i = 0; i < 8; i++) { const R = i % 2 ? r * 0.1 : r, t = (i * Math.PI) / 4; q.lineTo(Math.cos(t) * R, Math.sin(t) * R); } q.fill(); });
  const SPR = {
    petal: UME.map(([a, b]) => spr(56, (q, r) => { const G = q.createRadialGradient(r, r * 1.5, r * 0.1, r, r, r * 1.05); G.addColorStop(0, b); G.addColorStop(0.75, a); G.addColorStop(1, b); q.fillStyle = G; q.beginPath(); q.moveTo(r, r * 1.86); q.bezierCurveTo(r * 0.02, r * 1.3, r * 0.12, r * 0.16, r, r * 0.2); q.bezierCurveTo(r * 1.88, r * 0.16, r * 1.98, r * 1.3, r, r * 1.86); q.fill(); })),
    tide: [spr(48, (q, r) => { const G = q.createRadialGradient(r * 0.72, r * 0.66, r * 0.05, r, r, r * 0.86); G.addColorStop(0, '#fff'); G.addColorStop(0.35, 'rgba(190,240,255,.75)'); G.addColorStop(0.8, 'rgba(80,180,255,.55)'); G.addColorStop(1, 'rgba(255,255,255,.95)'); q.fillStyle = G; q.beginPath(); q.arc(r, r, r * 0.86, 0, 7); q.fill(); }), glow('rgba(190,240,255,.9)', 'rgba(90,190,255,.25)')],
    terra: ['#9be36a', '#4fc777', '#d8f08a'].map((c) => spr(56, (q, r) => { q.fillStyle = c; q.beginPath(); q.moveTo(r, r * 0.12); q.bezierCurveTo(r * 1.95, r * 0.5, r * 1.6, r * 1.6, r, r * 1.9); q.bezierCurveTo(r * 0.4, r * 1.6, r * 0.05, r * 0.5, r, r * 0.12); q.fill(); q.strokeStyle = 'rgba(255,255,255,.7)'; q.lineWidth = 1.6; q.beginPath(); q.moveTo(r, r * 0.3); q.lineTo(r, r * 1.75); q.stroke(); })),
    flare: [glow('rgba(255,210,120,.95)', 'rgba(255,90,40,.35)'), glow('rgba(255,150,90,.95)', 'rgba(255,60,40,.3)')],
    nova: [star4('rgba(255,222,120,.95)'), glow('rgba(255,232,160,.95)', 'rgba(255,190,60,.3)')],
    void: [star4('rgba(214,170,255,.95)'), glow('rgba(220,180,255,.95)', 'rgba(140,80,255,.3)')],
    snow: [glow('rgba(255,255,255,.95)', 'rgba(210,230,255,.3)')],
    gold: [glow('rgba(255,236,170,.95)', 'rgba(255,190,80,.3)'), star4('rgba(255,236,170,.95)')],
  };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const theme = SPR[d.theme] || SPR.gold;
  function boom(set, n, { x = 0.5, y = 0.4, v = 520, size = 18, up = 120, g = 320, life = 1.8 } = {}) {
    for (let i = 0; i < n * N; i++) { const a = rnd(0, 6.283), q = v * Math.sqrt(Math.random()) * (tall ? 1 : 1.6); bits.push({ im: pick(set), x: W * x, y: H * y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - up, g, s: size * rnd(0.35, 1.25), r: rnd(0, 6.3), w: rnd(-5, 5), t: 0, d: life * rnd(0.6, 1.25), dr: 1.5 }); }
  }
  let rain = null;   // ふりつづく粒 { set, n, dir }
  function drawBits(dt) {
    x2.setTransform(1, 0, 0, 1, 0, 0);
    x2.clearRect(0, 0, fx.width, fx.height);
    if (!N) return;
    if (rain && Math.random() < rain.n * N * dt * (tall ? 1 : 1.8)) { const up = rain.up, z = Math.random() ** 1.5; bits.push({ im: pick(rain.set), x: (rain.edge ? (Math.random() < 0.5 ? rnd(-0.05, 0.2) : rnd(0.8, 1.05)) : rnd(-0.1, 1.1)) * W, y: up ? H + 20 : -20, vx: rnd(-10, 40), vy: (up ? -1 : 1) * (50 + 120 * z), g: 0, s: (8 + 20 * z) * (rain.k || 1), r: rnd(0, 6.3), w: rnd(-1.6, 1.6), t: 0, d: 12, dr: 0, sway: rnd(0, 6.3), fall: 1 }); }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.t += dt; b.vx *= Math.exp(-b.dr * dt); b.vy = b.vy * Math.exp(-b.dr * dt) + b.g * dt;
      b.x += (b.vx + (b.fall ? 26 * Math.sin(b.t * 1.4 + b.sway) : 0)) * dt; b.y += b.vy * dt; b.r += b.w * dt;
      if (b.t > b.d || b.y > H + 60 || b.y < -80) { bits.splice(i, 1); continue; }
      const a = b.fall ? Math.min(1, b.t * 2) : Math.min(1, (b.d - b.t) / 0.5), c = Math.cos(b.r) * b.s * k / 28, s = Math.sin(b.r) * b.s * k / 28, h = b.im.width / 2, q = 28 / h;
      x2.globalAlpha = a;
      x2.setTransform(c * q, s * q, -s * q, c * q, b.x * k, b.y * k);
      x2.drawImage(b.im, -h, -h);
    }
    x2.globalAlpha = 1;
  }

  // ── 毎コマ ──
  let raf = 0, last = performance.now();
  const sk = { e: 0, g: 0, x: 0, q: 0, b: 0, s: 0, w: 9, fx: 0.5, fy: 0.42 };   // 背景：模様・星の落ちぐあい・はじけた光・速い線・輪の大きさ・光のまん中
  let starAt = 0;
  function frame(now) {
    if (closed) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (starAt) sk.q = clamp((now - starAt) / (2 * MS - 60)) ** 2.2;
    sk.b *= Math.exp(-dt * 1.7); sk.w += dt * (1.1 + sk.w * 0.9); sk.s += ((kv && kv.fast ? 1 : 0) - sk.s) * (1 - Math.exp(-dt * 9));
    sky?.draw(now / 1000, sk);
    drawKv(now);
    if (at) drawChars(now);
    drawBits(dt);
  }
  const hitLight = (b = 1, x = 0.5, y = 0.42) => { sk.b = b; sk.w = 0; sk.fx = x; sk.fy = y; };
  const flash = (a = 1, out = 520) => anim(white, [{ opacity: a }, { opacity: 0 }], out, { easing: 'ease-out' });
  /** ななめの帯が画面をよぎる。画面をおおい切ったときに解決する */
  function wipe(c, dir = 1) {
    const col = ['#fff', EL[c.el][2], EL[c.el][1]];
    [...wp.children].forEach((b, i) => { b.style.background = col[i]; anim(b, [{ transform: `translateX(${-135 * dir}%) skewX(-14deg)` }, { transform: `translateX(${135 * dir}%) skewX(-14deg)` }], 620, { delay: i * 55, easing: 'cubic-bezier(.45,.1,.5,.9)' }); });
    return 330;
  }
  const show = (i, cls) => sec.forEach((s, j) => { s.className = `db-c ${cs[j].el}${j === i ? ' ' + cls : ''}`; });

  // ── 場面 ──
  const DO = {
    star() { sk.e = 0; sk.q = 0; starAt = performance.now(); },
    title() { starAt = 0; sk.q = 1; hitLight(1.5); flash(0.95, 900); root.classList.add('ti'); boom(theme, 46, { y: 0.42, v: 620, size: 20 }); boom(SPR.gold, 40, { y: 0.42, v: 760, size: 15 }); rain = { set: theme, n: 9 }; },
    cut(i) {
      const c = cs[i], [e0, e1] = [eyeShot(i, 1.1, i % 2 ? -0.16 : 0.16), eyeShot(i, 1, i % 2 ? 0.1 : -0.1)];
      root.classList.remove('ti'); show(i, 'cut'); sk.e = Object.keys(EL).indexOf(c.el) + 1; sk.x = 0; sk.s = 1; hitLight(0.5); rain = null; bits.length = 0;
      kv = { i, t0: performance.now(), from: e0, to: e1, ms: MS, ease: (u) => u * 0.45 + 0.55 * outExpo(u), open: (u) => outExpo(clamp(u * 5)), fast: true, next: null };
    },
    kv(i) {
      const c = cs[i], A = cam[i] || eyeShot(i), M = fullShot(i, 1.05, i % 2 ? 1 : -1), Z = fullShot(i, tall ? 1.13 : 1.1, i % 2 ? -1 : 1);
      show(i, 'cut kvo'); hitLight(1);
      const slow = () => { kv = { i, t0: performance.now(), from: M, to: Z, ms: MS * 1.9, ease: (u) => u, open: () => 2, fast: false }; };
      kv = { i, t0: performance.now(), from: A, to: M, ms: 620, ease: inOut, open: (u) => 1 + inOut(clamp(u * 1.25)), fast: false, next: slow };
      flash(0.5, 420); boom(SPR[c.el], 26, { y: 0.5, v: 640, size: 24 }); rain = { set: SPR[c.el], n: 12, up: c.el !== 'terra', edge: 1 };
    },
    pose(i) {
      const c = cs[i], r = i % 2;
      kv = null; at = 'pose'; t0 = performance.now(); fitName(i); show(i, 'pose' + (r ? ' alt' : '')); live[i]?.cue('welcome');
      hitLight(1.6, tall ? 0.5 : r ? 0.3 : 0.7, 0.34); flash(1, 620);
      boom(SPR[c.el], 60, { x: tall ? 0.5 : r ? 0.3 : 0.7, y: 0.36, v: 780, size: 24 }); boom(SPR.gold, 22, { x: tall ? 0.5 : r ? 0.3 : 0.7, y: 0.36, v: 620, size: 14 });
      rain = { set: SPR[c.el], n: 7, up: c.el !== 'terra', edge: tall ? 1 : 0, k: 0.85 };
    },
    fin(quick) {
      kv = null; at = 'fin'; t0 = performance.now(); starAt = 0; sk.q = 1; root.classList.remove('ti'); root.classList.add('fin');
      sec.forEach((s, i) => { s.className = `db-c ${cs[i].el} last`; });
      const order = d.pair || cs.map((c) => c.id).reverse(), e = order.map((id) => Object.keys(EL).indexOf(cs.find((c) => c.id === id).el) + 1);
      sk.e = e[0]; sk.g = e[1] || e[0]; sk.x = many ? 1 : 0;
      hitLight(1.4, 0.5, 0.36); flash(1, quick ? 420 : 900);
      cs.forEach((_, i) => live[i]?.cue(i ? 'next' : 'welcome'));
      boom(theme, 70, { y: 0.3, v: 820, size: 22 }); boom(SPR.gold, 50, { y: 0.3, v: 900, size: 16 });
      rain = { set: theme.concat(SPR.gold[0]), n: 11, k: 0.62, edge: tall ? 1 : 0 };
    },
  };

  if (IS_DEV) window.__x2debut = { DO, root, wipe, cs };   // 手元の試験だけ：場面を1つずつ見る

  // ── 押す・画面の変化 ──
  let answer = null;
  const paintSnd = () => { const b = $('[data-n="snd"]'); b.classList.toggle('mute', !snd.on); b.setAttribute('aria-label', snd.on ? '音を消す' : '音を出す'); };
  paintSnd();
  const onClick = (e) => {
    if (snd.on) snd.open();
    const b = e.target.closest?.('[data-n]');
    if (!b) { if (!answer) tapFn?.(); return; }
    const n = b.dataset.n;
    if (n === 'snd') { snd.set(!snd.on); paintSnd(); } else if (n === 'skip') quit(); else answer?.(n);
  };
  root.addEventListener('click', onClick);
  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (answer) answer('close'); else quit(); } else if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest?.('button')) { e.preventDefault(); if (answer) $('.db-go, [data-n="close"]')?.click(); else tapFn?.(); }
  };
  addEventListener('keydown', onKey, true);
  const onHash = () => quit(true);
  addEventListener('hashchange', onHash);
  const onVis = () => { snd.nap(document.hidden); last = performance.now(); };
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(() => { fit(); if (kv) kv.from = kv.to = kv.fast ? eyeShot(kv.i) : fullShot(kv.i, 1.06); });
  ro.observe(root);
  const rest = [power.hold(), cover()];

  fit();
  if (!again) markSeen(d);                    // 流しはじめた → つぎからは自動では流さない
  if (!calm) snd.open();
  cs.forEach((c, i) => {
    live[i] = mountLive(sec[i].querySelector('.db-ch'), c.id, { free: true, dpr: 2, fps: 60, rich: chara.liveBetaOk(c.id) });
  });
  drawChars(performance.now());
  raf = requestAnimationFrame(frame);
  requestAnimationFrame(() => root.classList.add('in'));

  /** 1つの場面：len 小節たったら（または押したら）終わる。early＝早めに終わって帯をよぎらせる */
  let due = 0;
  async function step(name, i, len, mus, early = null) {
    if (!due) { due = performance.now(); snd.seek(mus); }
    DO[name](i);
    due += len * MS;
    let r = await wait(due - performance.now() - (early ? 330 : 0), true);
    if (early) { wipe(...early); const tapped = r === 2; await wait(tapped ? 330 : due - performance.now()); if (tapped) r = 2; }
    if (r === 2) due = 0;                     // 押した → つぎの場面を、いまから始める（曲もその場所へ）
  }

  let out = '';
  try {
    if (!calm) {
      try {
        await step('star', 0, 2, 0);
        // 絵がまだ届いていなければ、題名のまま待つ
        const ok = Promise.all(pre);
        root.classList.add('go');
        await step('title', 0, 2, 2, [cs[0]]);
        let got = false;
        ok.then(() => { got = true; });
        await wait(0);
        if (!got) { await Promise.race([ok, wait(9000)]); due = 0; }
        for (let i = 0; i < cs.length; i++) {
          const b = 4 + 6 * (i % 2);
          if (i > 1) due = 0;                 // 3人目からは、曲を1人目の場所へもどす
          await step('cut', i, 1, b);
          if (!due) { await step('pose', i, 3, b + 3, i < cs.length - 1 ? [cs[i + 1], i % 2 ? 1 : -1] : null); continue; }   // 押した → 登場へ
          await step('kv', i, 2, b + 1, [cs[i], i % 2 ? -1 : 1]);
          await step('pose', i, 3, b + 3, i < cs.length - 1 ? [cs[i + 1], i % 2 ? 1 : -1] : null);
        }
        if (cs.length % 2) due = 0;           // 1人だけのとき：曲を、おわりの場所へ飛ばす
        if (!due) snd.seek(16);
      } catch (e) { if (e !== END) throw e; snd.seek(16); }
    }
    if (closed) return '';
    DO.fin(over || calm);
    root.classList.add('done');
    out = await new Promise((res) => { const off = () => res('close'); answer = (v) => { stops.delete(off); res(v); }; over = false; stops.add(off); });
  } catch (e) {
    console.error('debut', e);
    if (!closed) toast('演出を、とちゅうで終わりにしました', 2400);
  } finally {
    closed = true;
    cancelAnimationFrame(raf);
    ro.disconnect();
    removeEventListener('keydown', onKey, true);
    removeEventListener('hashchange', onHash);
    document.removeEventListener('visibilitychange', onVis);
    snd.end(out === 'again' ? 0.3 : 0.9);
    root.style.pointerEvents = 'none';
    await anim(root, [{ opacity: 1 }, { opacity: 0 }], out === 'again' ? 180 : 380, { easing: 'ease' }).finished.catch(() => {});
    live.forEach((l) => l?.destroy());
    sky?.end();
    rest.forEach((f) => f());
    root.remove();
  }
  return out;
}

// MagiMusic — 再生中の画面・下の小さなプレーヤー・つぎに流す曲・歌詞の表示（★ 2026-12-24）
import { M, S, P, $, $$, esc, ic, img, WIDE, FINE, mss, layer, shut, sheet, pick, sortable, oops } from './ui.js';
import { lyricSheet } from './lyric.js';
import { nap, spanT } from './nap.js';
import { flow } from '../lib/flow.js';
import * as stage from './live.js';
import { songMenu } from './app.js';

const el = $('#now'), mi = $('#mini');
let lay = null, fc = null, lv = false, idleT = 0, sig = '', ly = false, lyAt = -2, hand = 0, drag = false, qs = null;
const REP = { off: 'くり返しなし', all: '全部くり返す', one: '1曲をくり返す' };
export const SPEEDS = [0.5, 0.6, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
export const rateT = (r) => `${r.toFixed(2).replace(/0$/, '')}×`;
export const sleepT = () => { const s = P.sleep; return !s ? 'オフ' : s.end ? '曲の終わり' : s.clock ? `${s.clock}まで` : `あと${Math.max(1, Math.ceil((s.at - Date.now()) / 60000))}分`; };

// ---------- 開く・閉じる（広い画面では、いつも右に出ている） ----------
export function open() { if (!M.now() || WIDE.matches || lay) return; el.classList.add('on'); lay = layer(close); paint(); tint(); }
function close() { el.classList.remove('on'); lay = null; tint(); }
export function wide() { if (WIDE.matches && lay) { shut(lay); close(); } sig = ''; paint(); }
// ---------- 集中モード（★ 2026-12-25 ご要望）：絵と操作だけを、画面いっぱいに ----------
const root = $('#root');
/** light＝ライブモード（光とバーつき・★ 2026-12-25 ご要望・仮の名前）で入る */
export function focus(light = false) {
  if (fc) { shut(fc); unfocus(); return; }
  if (!M.now()) return;
  if (light) lights(true);
  open();
  ly = false;
  root.classList.add('fc');
  fc = layer(unfocus);
  M.full(true);
  sig = ''; paint(); awake();
}
/** ライブモード：集中モードの上に、光とバーを足す。入っているあいだだけ、音の高さを読む */
function lights(v) { lv = v; root.classList.toggle('lv', v); M.show(v); if (!v) stage.off(); }
export function live() { if (!fc) { focus(true); return; } lights(!lv); sig = ''; paint(); }
function unfocus() { fc = null; if (lv) lights(false); ly = false; clearTimeout(idleT); root.classList.remove('fc', 'idle'); M.full(false); sig = ''; paint(); tint(); }
/** しばらく動かさなければ、マウスの矢印と上のボタンをかくす */
function awake() { if (!fc) return; root.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => { if (fc && P.on) root.classList.add('idle'); }, 3000); }
for (const k of ['pointermove', 'pointerdown', 'keydown']) addEventListener(k, awake, { passive: true });
M.onFull((on) => { if (!on && fc) { shut(fc); unfocus(); } });   // Esc で、全画面をやめたとき

const vis = () => WIDE.matches || !!lay || !!fc;   // fc：集中モードのまま、画面を回した・窓をせまくしたとき（★ 2026-12-25 時間と歌詞が止まっていた）
const tint = () => M.tint((lay || fc) && M.now() ? (lv ? NIGHT : M.col(M.now())[1]) : '#fff');
const NIGHT = '#070818';

// ---------- 画面 ----------
function html(s) {
  const n = P.q.length;
  const b = (a, i, t, x = '', c = '') => `<button type="button" class="rb ${c}" data-a="${a}" aria-label="${t}" title="${t}" ${x}>${ic(i)}</button>`;
  return `<div class="nw-t">${fc
    ? `<div class="fcx">${b('stage', 'stage', 'ライブモード（V）', `aria-pressed="${lv}"`)}${s.ly ? b('lyric', 'lyric', '歌詞を出す・かくす（L）', `aria-pressed="${!!S.set.fcLy}"`, 'fcl') : ''}${lv ? b('lvCol', 'tint', '光の色を変える') : ''}</div><i></i>${b('focus', 'small', lv ? 'ライブモードをやめる（Esc）' : '集中モードをやめる（Esc）', '', 'fcb')}`
    : `<div>${b('nowClose', 'down', 'とじる', '', 'dn')}${b('focus', 'big', '集中モード（F）', '', 'fcb')}</div><span>${esc(P.from || 'MagiMusic')}<small>${P.i + 1} / ${n}</small></span><div>${b('stage', 'stage', 'ライブモード（V）')}${b('nowMenu', 'more', 'この曲のメニュー')}</div>`}</div>
    <div class="nw-m"><div class="nw-a">${img(s, 'cov', true)}</div><div class="nw-l scr" tabindex="-1"></div></div>
    <div class="nw-b"><div class="nw-n"><div><b class="tt">${esc(s.title)}</b><small>${esc([s.artist, s.album].filter(Boolean).join(' ・ ')) || '&nbsp;'}</small></div><button type="button" class="rb ht${s.fav ? ' on' : ''}" data-a="fav" aria-pressed="${s.fav}" aria-label="お気に入り">${ic(s.fav ? 'heartOn' : 'heart')}</button></div>
    <div class="sk" role="slider" tabindex="0" aria-label="曲の位置" aria-valuemin="0"><i class="ab"></i><i class="fl"></i><i class="kn"></i></div><div class="tm"><span></span><em class="bk"></em><span></span></div>
    <div class="ct"><button type="button" class="rb sh1" data-a="shuf" aria-label="シャッフル">${ic('shuf')}</button><button type="button" class="rb lg1" data-a="prev" aria-label="前の曲">${ic('prev')}</button><button type="button" class="pp" data-a="toggle"></button><button type="button" class="rb lg1" data-a="next" aria-label="つぎの曲">${ic('next')}</button><button type="button" class="rb rp1" data-a="rep"></button></div>
    <div class="ft"><button type="button" data-a="lyric">${ic('lyric')}歌詞</button><button type="button" data-a="speed">${ic('speed')}<span class="spd"></span></button><button type="button" data-a="sleep">${ic('moon')}<span class="slp"></span></button><button type="button" data-a="ab">${ic('ab')}<span class="abt"></span></button><button type="button" data-a="queue">${ic('list')}つぎの曲</button></div></div>`;
}
export function paint() {
  const s = M.now();
  mini();
  if (!s) { if (fc) { shut(fc); unfocus(); return; } if (lay) { shut(lay); close(); } sig = ''; el.classList.add('no'); el.style.background = ''; el.innerHTML = WIDE.matches ? `<div class="nil"><img class="lg" src="../../assets/apps/music-192.webp" alt=""><p>曲をえらぶと、ここで流れます。</p></div>` : ''; return; }
  if (!vis()) { sig = ''; return; }
  const k = [s.id, s.title, s.artist, s.album, s.art, s.ak, s.fav, s.rev, P.q.length, P.i, P.from, s.ly ? s.ly.l.length : 0].join('|');
  if (k !== sig) {
    const same = sig.split('|')[0] === s.id;
    sig = k;
    el.classList.remove('no');
    el.innerHTML = html(s);
    const [a, b] = M.col(s);
    el.style.background = lv ? NIGHT : `linear-gradient(180deg, ${a}, ${b} 78%)`;
    el.style.setProperty('--cv', fc ? `url("${M.art(s)}")` : 'none');
    seekBar($('.sk', el));
    swipe($('.nw-a', el));
    flow($('.nw-n .tt', el));
    lyrics(s, same);
    if (lv) stage.on(el, s);
    if (lay) tint();
  }
  const q = (c) => $(c, el);
  q('.pp').innerHTML = P.wait ? '<i class="wt"></i>' : ic(P.on ? 'pause' : 'play');
  q('.pp').setAttribute('aria-label', P.on ? '一時停止' : '再生');
  el.classList.toggle('play', P.on);
  q('.sh1').classList.toggle('on', S.set.shuf); q('.sh1').setAttribute('aria-pressed', S.set.shuf);
  const r = S.set.rep;
  q('.rp1').innerHTML = ic('rep') + (r === 'one' ? '<i>1</i>' : ''); q('.rp1').classList.toggle('on', r !== 'off'); q('.rp1').setAttribute('aria-label', REP[r]);
  q('.spd').textContent = rateT(S.set.rate); q('[data-a="speed"]').classList.toggle('on', S.set.rate !== 1);
  q('.slp').textContent = P.sleep ? sleepT() : 'タイマー'; q('[data-a="sleep"]').classList.toggle('on', !!P.sleep);
  q('.abt').textContent = !P.ab ? 'A〜B' : P.ab.b === null ? 'B は？' : 'くり返し中'; q('[data-a="ab"]').classList.toggle('on', !!P.ab);
  bake();
  time();
}
export function mini() {
  const s = M.now(), show = !!s && !WIDE.matches;
  mi.hidden = !show;
  if (!show) return;
  const k = [s.id, s.title, s.artist, s.art, s.ak, P.on, P.wait].join('|');
  if (mi.dataset.k !== k) { mi.dataset.k = k; mi.innerHTML = `<button type="button" class="mt" data-a="nowOpen" aria-label="再生中の画面をひらく">${img(s)}<span><b>${esc(s.title)}</b><small>${esc(s.artist || s.album || P.from || '')}</small></span></button><button type="button" class="rb" data-a="toggle" aria-label="${P.on ? '一時停止' : '再生'}">${P.wait ? '<i class="wt"></i>' : ic(P.on ? 'pause' : 'play')}</button><button type="button" class="rb" data-a="next" aria-label="つぎの曲">${ic('next')}</button><i class="pg"></i>`; flow($('.mt b', mi)); }
  $('.pg', mi).style.transform = `scaleX(${P.dur ? Math.min(1, P.pos / P.dur) : 0})`;
}
let lastSl = '';
/** 鳴っているあいだ、時間・バー・歌詞を1秒に8回まで進める（★ 2026-12-26。端末からの知らせは1秒に4回で、歌詞の行や秒の変わり目がおくれて見えた）。省電力のときは、知らせのときだけ */
setInterval(() => { if (P.on && !P.wait && !drag && !document.hidden && vis() && document.documentElement.dataset.power !== 'saver') time(); }, 125);
export function time() {
  if (!mi.hidden) { const g = $('.pg', mi); if (g) g.style.transform = `scaleX(${P.dur ? Math.min(1, P.pos / P.dur) : 0})`; }
  if (!vis() || !sig || drag) return;
  place(M.pos());
  const t = P.sleep ? sleepT() : '';
  if (t !== lastSl) { lastSl = t; const e = $('.slp', el); if (e) e.textContent = t || 'タイマー'; }
  lyMove();
}
function place(t) {
  const sk = $('.sk', el), d = P.dur || 0, p = d ? Math.min(1, t / d) : 0;
  if (!sk) return;
  sk.style.setProperty('--p', p.toFixed(5));
  const [a, b] = $$('.tm span', el), ta = mss(t), tb = '−' + mss(Math.max(0, d - t));
  if (b.textContent !== tb) b.textContent = tb;
  if (a.textContent !== ta) { a.textContent = ta; sk.setAttribute('aria-valuemax', Math.round(d)); sk.setAttribute('aria-valuenow', Math.round(t)); sk.setAttribute('aria-valuetext', ta); }
  const ab = $('.ab', sk);
  ab.style.left = P.ab && d ? (P.ab.a / d) * 100 + '%' : '0';
  ab.style.width = P.ab && d ? Math.max(0.6, (((P.ab.b ?? t) - P.ab.a) / d) * 100) + '%' : '0';
}
export function bake() { const e = $('.bk', el); if (e) e.textContent = P.bake && P.bake.id === M.now()?.id ? `イコライザをかけています ${Math.round(P.bake.p * 100)}%` : ''; }

/** 時間のバー。★ 2026-12-26 ご報告「移動して反映されるまで、少しおくれる」：前は、指を離してから動かしていた
 *  → バーを押した瞬間に動かす。引いているあいだも、指が止まった所で先に動かしておく（離したときには、もうそこが鳴っている）。つまみをつかんだだけでは動かさない
 *  指のわずかなぶれ（5px まで）では、もう一度動かさない（押した所が2回鳴っていた） */
function seekBar(sk) {
  let t = 0, sent = -1, did = false, from = 0, t0 = 0, rest = 0, x0 = 0, drew = false;
  const go = () => { clearTimeout(rest); if (drag && Math.abs(t - sent) > 0.03) { sent = t; did = true; M.seek(t); } };
  const at = (e) => { const r = sk.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (P.dur || 0); };
  sk.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    const k = $('.kn', sk).getBoundingClientRect(), on = Math.abs(e.clientX - (k.left + k.width / 2)) < 18;
    drag = true; x0 = e.clientX; drew = false; from = M.pos(); t0 = P.on ? Date.now() : 0; sent = -1; did = false;
    sk.setPointerCapture(e.pointerId); sk.classList.add('on');
    t = at(e);
    if (on) sent = t; else { place(t); go(); }
  });
  sk.addEventListener('pointermove', (e) => { if (!drag || (!drew && Math.abs(e.clientX - x0) < 5)) return; drew = true; const x = at(e); if (x === t) return; place((t = x)); clearTimeout(rest); rest = setTimeout(go, 120); });
  const up = (e) => {
    if (!drag) return;
    if (e.type === 'pointerup') go();
    drag = false; clearTimeout(rest); sk.classList.remove('on');
    if (e.type !== 'pointerup' && did) M.seek(from + (t0 ? ((Date.now() - t0) / 1000) * S.set.rate : 0));   // 端末の操作にとられた（下からのスワイプなど）：もとの場所へ
    time();
  };
  sk.addEventListener('pointerup', up); sk.addEventListener('pointercancel', up);
  sk.addEventListener('keydown', (e) => { const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 30, PageDown: -30 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); M.seek(M.pos() + d); } });
}
/** 絵：左右にすべらせると前後の曲・下にすべらせると閉じる・押すと歌詞 */
function swipe(a) {
  let x0 = 0, y0 = 0, on = false, dir = '';
  const im = $('.cov', a);
  a.addEventListener('pointerdown', (e) => { if (e.button) return; on = true; dir = ''; x0 = e.clientX; y0 = e.clientY; a.setPointerCapture(e.pointerId); });
  a.addEventListener('pointermove', (e) => { if (!on) return; const dx = e.clientX - x0, dy = e.clientY - y0; if (!dir && Math.hypot(dx, dy) > 9) dir = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; if (dir === 'x') { im.style.transition = 'none'; im.style.transform = `translateX(${dx * 0.8}px) rotate(${dx * 0.02}deg)`; } });
  const up = (e) => { if (!on) return; on = false; const dx = e.clientX - x0, dy = e.clientY - y0; im.style.transition = ''; im.style.transform = ''; if (e.type === 'pointercancel') return; if (!dir) { ACT.lyric(); return; } if (dir === 'x' && Math.abs(dx) > 60) { if (dx < 0) M.next(); else M.prev(); } else if (dir === 'y' && dy > 80 && lay) { shut(lay); close(); } };
  a.addEventListener('pointerup', up); a.addEventListener('pointercancel', up);
}

// ---------- 歌詞 ----------
function lyrics(s, same) {
  const b = $('.nw-l', el), l = s.ly?.l;
  if (fc) { ly = !!(l && S.set.fcLy); $('.fcl', el)?.setAttribute('aria-pressed', ly); }   // 集中モード：出すかどうかを覚えておく。歌詞のない曲では、絵だけ
  el.classList.toggle('ly', ly);
  el.classList.toggle('lb', !!S.set.lyBig);
  lyAt = -2;
  if (!same) hand = 0;
  if (!l) { b.innerHTML = `<div class="ln"><p>この曲の歌詞は、まだありません。</p><button type="button" class="bt w1" data-a="lyEdit">${ic('pen')}歌詞を入れる</button></div>`; return; }
  const timed = l.some((x) => x[0] !== null);
  b.innerHTML = `<div class="ln${timed ? ' tmd' : ''}">${l.map(([t, x], i) => (t === null || !timed ? `<p class="${x ? '' : 'gap'}">${esc(x) || '&nbsp;'}</p>` : `<button type="button" data-ly="${i}" class="${x ? '' : 'gap'}">${esc(x) || '♪'}</button>`)).join('')}</div>`;
  for (const k of ['pointerdown', 'wheel']) b.addEventListener(k, () => { hand = Date.now(); }, { passive: true });
  b.addEventListener('click', (e) => { const x = e.target.closest('[data-ly]'); if (x) { hand = 0; lyAt = -2; M.seek(l[+x.dataset.ly][0] + 0.01); if (!P.on) M.play(); } });
  lyMove();
}
/** いま歌っている行を光らせて、まん中へ（自分で動かしたあと4秒は、勝手に動かさない） */
function lyMove() {
  if (!ly || !vis()) return;
  const l = M.now()?.ly?.l, b = $('.nw-l', el);
  if (!l || !b || !$('.tmd', b)) return;
  let k = -1;
  for (let i = 0; i < l.length; i++) if (l[i][0] !== null) { if (l[i][0] <= M.pos() + 0.12) k = i; else break; }
  const back = hand && Date.now() - hand > 4000;
  if (k === lyAt && !back) return;
  const rows = $('.ln', b).children;
  if (k !== lyAt) { for (let i = 0; i < rows.length; i++) { rows[i].classList.toggle('on', i === k); rows[i].classList.toggle('done', i < k); } }
  const jump = lyAt === -2;
  lyAt = k;
  if (hand && !back) return;
  hand = 0;
  const r = rows[Math.max(0, k)];
  if (r) b.scrollTo({ top: r.offsetTop - b.clientHeight * 0.4 + r.offsetHeight / 2, behavior: jump || document.documentElement.dataset.power === 'saver' ? 'auto' : 'smooth' });
}

// ---------- つぎに流す曲 ----------
export function queue() { sig = ''; paint(); if (qs?.open) qs.fill(); }
function queueSheet() {
  qs = sheet('流す曲', '<div class="qb"></div>', { cls: 'tall', onClose: () => { qs = null; } });
  const b = $('.qb', qs.body);
  qs.fill = () => {
    const c = M.now(), rest = P.q.slice(P.i + 1), one = (e, i) => { const s = M.song(e.id); return s ? `<div class="row" data-row data-i="${P.i + 1 + i}"><button type="button" class="hit" data-q="jump"><span class="aw">${img(s)}</span><span class="tx"><b>${esc(s.title)}</b><small>${esc(s.artist || '情報なし')}</small></span></button><button type="button" class="rb" data-q="out" aria-label="${esc(s.title)} を外す">${ic('close')}</button><button type="button" class="rb gr" aria-label="${esc(s.title)} を動かす（上下キーでも）">${ic('grip')}</button></div>` : ''; };
    b.innerHTML = `${c ? `<div class="hd"><h3>いま</h3></div><div class="row cur"><div class="hit"><span class="aw">${img(c)}</span><span class="tx"><b>${esc(c.title)}</b><small>${esc(c.artist || '情報なし')}</small></span></div></div>` : ''}<div class="hd"><h3>つぎ（${rest.length}曲）</h3>${rest.length ? '<button type="button" class="bt s m" data-q="clear">全部外す</button>' : ''}</div><div class="rows q2">${rest.slice(0, 200).map(one).join('') || '<p class="tip">つぎの曲はありません。曲の「…」→「最後に足す」で足せます。</p>'}</div>`;
    sortable($('.q2', b), (f, t) => M.move(P.i + 1 + f, P.i + 1 + t));
  };
  b.addEventListener('click', (e) => { const a = e.target.closest('[data-q]'), i = +a?.closest('[data-i]')?.dataset.i; if (!a) return; if (a.dataset.q === 'jump') { M.jump(i); setTimeout(() => qs?.fill(), 60); } else if (a.dataset.q === 'out') M.cutOut(i); else M.clearNext(); });
  qs.fill();
}

export async function speed() { const v = await pick('速さ（音の高さは変わりません）', SPEEDS.map((r) => ({ t: rateT(r), s: r === 1 ? 'ふつう' : '', v: r, on: S.set.rate === r }))); if (v) M.set({ rate: v }); }
const NAPS = [10, 15, 30, 45, 60, 90, 120];
export async function sleepPick() {
  let v = await pick('スリープタイマー', [{ t: 'オフ', v: 0, on: !P.sleep }, { t: 'いまの曲の終わりまで', v: 'end', on: !!P.sleep?.end }, { t: '長さや時刻を決める', s: P.sleep?.clock ? `いまは ${P.sleep.clock} まで` : '「25分」や「23:30 に」のように', v: 'nap', on: !!P.sleep?.at && (!!P.sleep.clock || !NAPS.includes(P.sleep.min)) }, ...NAPS.map((m) => ({ t: m < 60 ? `${m}分` : m === 60 ? '1時間' : m === 90 ? '1時間30分' : '2時間', v: m, on: P.sleep?.min === m }))]);
  if (v === undefined) return;
  if (v === 'nap') { v = await nap(); if (!v) return; M.sleep(v.min, v.clock); M.toast(`${v.clock ? `${v.clock} に` : `${spanT(Math.round(v.min))}たったら`}止めます${P.volOk || S.set.eqOn ? '（最後の10秒で小さく）' : ''}`); return; }
  M.sleep(v);
  if (v) M.toast(v === 'end' ? 'この曲が終わったら止めます' : `${v}分たったら止めます${P.volOk || S.set.eqOn ? '（最後の10秒で小さく）' : ''}`);
}
export const ACT = {
  nowOpen: open, nowClose: () => { if (lay) { shut(lay); close(); } }, nowMenu: (b) => songMenu(b, M.now(), true), focus: () => focus(), stage: live,
  lvCol() { M.set({ lvC: S.set.lvC === 'art' ? 'rain' : 'art' }); stage.song(M.now()); M.toast(S.set.lvC === 'art' ? '光の色：曲の絵に合わせる' : '光の色：にじいろ'); },
  toggle: () => M.toggle(), next: () => M.next(), prev: () => M.prev(),
  fav() { const s = M.now(); M.edit([s.id], { fav: !s.fav }).catch(oops); }, shuf() { M.shuffle(!S.set.shuf); M.toast(S.set.shuf ? 'シャッフルします' : '元の順にもどしました'); },
  rep() { const v = { off: 'all', all: 'one', one: 'off' }[S.set.rep]; M.set({ rep: v }); M.toast(REP[v]); }, speed, sleep: sleepPick,
  lyric() { const s = M.now(); if (!s) return; if (fc) { if (!s.ly) { M.toast('この曲の歌詞は、まだありません'); return; } M.set({ fcLy: !S.set.fcLy }); } else ly = !ly; lyrics(s, false); stage.fit(); }, lyEdit: () => lyricSheet(M.now().id),
  ab() {
    if (!P.ab) { M.setAB({ a: P.pos, b: null }); M.toast(`A＝${mss(P.pos)}。くり返す所の終わりで、もう一度押してください`, 3600); } else if (P.ab.b === null) { if (P.pos - P.ab.a < 0.5) { M.toast('A より後ろで押してください'); return; } M.setAB({ a: P.ab.a, b: P.pos }); M.toast(`${mss(P.ab.a)}〜${mss(P.pos)} をくり返します`); } else { M.setAB(null); M.toast('くり返しをやめました'); }
    time();
  },
  queue: queueSheet,
};

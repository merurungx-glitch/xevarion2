// MagiMusic — 取りこむ・切り抜く（★ 2026-12-24）
import { M, S, $, $$, esc, ic, FINE, mss, long, mb, layer, shut, backTop, sheet, pick, repeat, oops, why, sw } from './ui.js';
import { newPage, scene, titleOf, tagOf, tagList } from './info.js';
import { setTab } from './app.js';

const LOGO = '<img class="lg" src="../../assets/apps/music-192.webp" alt="">';
export function tabHTML() {
  return `<div class="ad"><button type="button" class="drop" data-a="pickFile">${LOGO}<b>動画・音楽ファイルをえらぶ</b><small>まとめて何本でも。MP4・MOV・M4A・MP3・WAV など</small></button>
    <ol class="st3"><li><i>1</i><span><b>えらぶ</b>写真アプリかファイルから</span></li><li><i>2</i><span><b>切り抜く</b>波の絵を見て、使うところを決める</span></li><li><i>3</i><span><b>しまう</b>名前と絵を付ければ、画面を閉じても聴けます</span></li></ol>
    <p class="tip">曲は、この端末の中だけにしまいます（ネットには置きません）。ほかの端末へは、右上の「…」から直接送れます。音だけを取り出すので、もとの動画を消しても聴けます。コピーガードのある動画は取りこめません。</p>
    <div class="ls">${sw(S.set.tags, 'tags', 'ファイルの情報を自動で入れる', 'もとから入っている曲名・アルバム・絵・歌詞などを使います', 'note')}<button type="button" data-a="restore">${ic('open')}<span>控えからもどす<small>書き出しておいた控えのファイル（.zip）から</small></span></button></div></div>`;
}

const inp = document.createElement('input');
inp.type = 'file'; inp.multiple = true; inp.hidden = true;
inp.accept = 'video/*,audio/*,.mp4,.mov,.m4v,.m4a,.mp3,.wav,.aac,.flac,.ogg,.opus,.webm,.mkv,.aif,.aiff';
document.body.appendChild(inp);
inp.addEventListener('change', () => { const l = [...inp.files]; inp.value = ''; take(l); });
/** PC：ファイルを引いて落とす */
export function drop() {
  let n = 0;
  const on = (v) => document.body.classList.toggle('dropping', v), files = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  addEventListener('dragenter', (e) => { if (files(e)) { e.preventDefault(); n++; on(true); } });
  addEventListener('dragleave', () => { n = Math.max(0, n - 1); if (!n) on(false); });
  addEventListener('dragover', (e) => { if (files(e)) e.preventDefault(); });
  addEventListener('drop', (e) => { if (!files(e)) return; e.preventDefault(); n = 0; on(false); take([...e.dataTransfer.files]); });
}
async function take(l) {
  if (!l.length || E) return;
  if (l.length === 1 && /\.zip$/i.test(l[0].name)) { restore(l[0]); return; }
  if (l.length > 1) { batch(l); return; }
  const w = wait('ひらいています…');
  try { const f = await M.open(l[0]); w.close(); editor(f); } catch (e) { w.close(); oops(e); }
}
/** 待っているあいだの、うすい幕 */
export function wait(t) {
  const d = document.createElement('div');
  d.className = 'wtp'; d.innerHTML = `<div><i class="wt"></i><b></b></div>`;
  $('b', d).textContent = t;
  document.body.appendChild(d);
  return { set: (x) => { $('b', d).textContent = x; }, close: () => d.remove() };
}
async function restore(f) {
  const w = wait('控えを読んでいます…');
  try { const r = await M.restore(f, (p) => w.set(`もどしています… ${Math.round(p * 100)}%`)); w.close(); M.toast(`${r.add}曲をもどしました${r.skip ? `（${r.skip}曲は、もうありました）` : ''}`, 4200); if (r.add) setTab('lib'); } catch (e) { w.close(); oops(e); }
}
export const pickBackup = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.zip,application/zip'; i.onchange = () => { if (i.files[0]) restore(i.files[0]); }; i.click(); };

/** 全面の画面を1枚重ねる */
export function page(title, sub, body, foot, { ok, onClose } = {}) {
  const el = document.createElement('section');
  el.className = 'page';
  el.innerHTML = `<header class="pg-h"><button type="button" class="rb wh" data-back aria-label="もどる">${ic('back')}</button><div><h2>${esc(title)}</h2><small>${esc(sub)}</small></div></header><div class="pg-b scr">${body}</div><footer class="pg-f">${foot}</footer>`;
  document.body.appendChild(el);
  void el.offsetWidth;
  el.classList.add('on');
  let open = true;
  const gone = () => { if (!open) return; open = false; el.classList.remove('on'); setTimeout(() => el.remove(), 260); onClose?.(); };
  const lay = layer(gone, ok);
  $('[data-back]', el).addEventListener('click', () => backTop());
  return { el, body: $('.pg-b', el), foot: $('.pg-f', el), get open() { return open; }, close() { shut(lay); gone(); } };
}

// ==================== 切り抜き ====================
let E = null;
export const busy = () => !!E;
/** スペースキー（PC）：切り抜きの画面では、ためし聴き */
export const space = () => { if (!E) return false; E.play(); return true; };
const FADES = [0, 1, 2, 3, 5, 8];
/** f＝ひらいたファイル・song＝切り抜きなおす曲・done(設定)＝まとめて取りこむ画面から来たとき */
function editor(f, { song = null, done = null, was = null } = {}) {
  const e = { f, w: null, dn: 0, dur: f.dur, rg: was ? was.rg.map((x) => ({ ...x })) : [{ a: 0, b: f.dur }], k: 0, v: [0, f.dur], fi: was?.fi || 0, fo: was?.fo || 0, aac: was?.aac || false, touched: false, med: null, stop: 0, enc: true };
  const big = f.kind === 'wav' || (f.dur && f.size / f.dur > 60000 && !f.video);
  const pg = page('切り抜き', f.name, `<div class="ed">
      <div class="vd${f.video ? '' : ' au'}">${f.video ? '<video playsinline preload="auto"></video>' : `<audio preload="auto"></audio>${LOGO}`}<button type="button" class="vp" data-e="play" aria-label="再生"></button><span class="vt">0:00.0</span></div>
      <div class="wb"><canvas class="wv" aria-label="音の波"></canvas><div class="wx"><span></span><span></span></div><canvas class="ov"></canvas><div class="zm"><button type="button" data-e="out" aria-label="広く見る">${ic('minus')}</button><button type="button" data-e="in" aria-label="細かく見る">${ic('plus')}</button><button type="button" data-e="all">全体</button><button type="button" data-e="zsel">えらんだ所</button><span class="rdp"></span></div></div>
      <div class="ab2">${['a', 'b'].map((k) => `<div><small>${k === 'a' ? 'はじめ' : '終わり'}</small><b data-t="${k}"></b><div><button type="button" data-n="${k}-" aria-label="0.1秒前へ">−0.1</button><button type="button" data-n="${k}+" aria-label="0.1秒後ろへ">＋0.1</button><button type="button" data-e="${k}now">いまの所</button></div></div>`).join('')}</div>
      <div class="b2"><button type="button" class="bt s" data-e="try">${ic('play')}はじめから聴く</button><button type="button" class="bt s" data-e="tail">${ic('play')}終わりの3秒</button></div>
      <div class="rgs"></div>
      <div class="b2"><button type="button" class="bt s" data-e="cut">${ic('cut')}ここで分ける</button><button type="button" class="bt s" data-e="mute">前後の無音を切る</button></div>
      <button type="button" class="bt s w" data-e="auto">無音の所で自動に分ける</button>
      <div class="ls fd"><button type="button" data-e="fi"><span>だんだん大きく（フェードイン）</span><em></em></button><button type="button" data-e="fo"><span>だんだん小さく（フェードアウト）</span><em></em></button>${big ? `<button type="button" role="switch" data-e="aac"><span>小さくしてしまう<small>いまの大きさ ${mb(f.size)}。AAC という形にすると、ずっと小さくなります</small></span><i class="sw"></i></button>` : ''}</div>
      <p class="tip fdn">フェードを入れないときは、音を作り直さずにそのまま写します。</p></div>`,
  `<button type="button" class="bt p w" data-e="next">${done ? 'この切り抜きにする' : song ? 'しまう' : 'つぎへ（曲の情報）'}</button>`,
  { ok: async () => !e.touched || M.ask({ title: '切り抜きをやめますか？', text: 'いま決めた切り抜きは、のこりません。', ok: 'やめる', cancel: 'つづける', danger: true }), onClose: () => { cancelAnimationFrame(raf); ro.disconnect(); e.med.pause(); e.med.removeAttribute('src'); e.med.load(); if (e.pv) URL.revokeObjectURL(e.pv); E = null; if (!e.kept) M.close(f.id); } });
  E = e;
  const q = (s) => $(s, pg.el), cv = q('.wv'), ov = q('.ov'), med = (e.med = q('video,audio'));
  let raf = 0;
  M.canEncode().then((v) => { e.enc = v; ui(); });
  med.src = f.url;
  // この端末で動画をうつせないとき（形がちがう）は、音だけでためし聴き
  med.addEventListener('error', async () => { if (e.pv || !pg.open || !med.getAttribute('src')) return; try { e.pv = URL.createObjectURL((await M.take(f.id, {})).blob); if (!pg.open) { URL.revokeObjectURL(e.pv); return; } q('.vd').classList.add('au'); if (f.video) q('.vd').insertAdjacentHTML('beforeend', '<p class="nov">この動画の絵は、この端末では出せません（音は取り出せます）</p>'); med.src = e.pv; } catch (x) { console.warn('music preview', x); e.mute = true; dead(x); } });
  med.addEventListener('play', () => { M.pause(); loop(); ui(); });
  med.addEventListener('pause', () => { e.stop = 0; draw(); ui(); });
  med.addEventListener('seeked', () => { if (med.paused) draw(); });
  med.addEventListener('loadedmetadata', () => { if (!e.dur && Number.isFinite(med.duration)) setDur(med.duration); });
  /** 音も絵も長さも分からない＝ひらけないファイル */
  const dead = (x) => { if (pg.open && e.bad && e.mute && !e.dur) { pg.close(); M.toast(why(x), 4200); } };
  const setDur = (d) => { if (!d || e.dur === d) return; const all = e.rg.length === 1 && e.rg[0].b >= e.dur - 0.01; e.dur = f.dur = d; if (all) e.rg[0].b = d; e.v = [0, d]; ui(); draw(); };
  const cur = () => e.rg[e.k], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lim = (k, w) => (w === 'a' ? [k ? e.rg[k - 1].b : 0, e.rg[k].b - 0.3] : [e.rg[k].a + 0.3, k + 1 < e.rg.length ? e.rg[k + 1].a : e.dur]);
  const put = (w, t) => { const [lo, hi] = lim(e.k, w); cur()[w] = Math.round(clamp(t, lo, hi) * 100) / 100; e.touched = true; ui(); draw(); };
  const seek = (t) => { med.currentTime = clamp(t, 0, Math.max(0, e.dur - 0.02)); draw(); };
  const view = (a, b) => { const n = clamp(b - a, Math.min(2, e.dur), e.dur); a = clamp(a, 0, e.dur - n); e.v = [a, a + n]; draw(); };
  const zoom = (k, at) => { const [a, b] = e.v, c = at ?? (med.currentTime >= a && med.currentTime <= b ? med.currentTime : (a + b) / 2), n = (b - a) * k; view(c - ((c - a) / (b - a)) * n, c - ((c - a) / (b - a)) * n + n); };
  const run = (t, stop) => { med.currentTime = t; e.stop = stop; med.play().catch(() => {}); setTimeout(() => { e.stop = stop; }, 0); };
  e.play = () => { if (!med.paused) { med.pause(); return; } const c = cur(), t = med.currentTime; run(t >= c.a - 0.05 && t < c.b - 0.2 ? t : c.a, c.b); };
  function loop() { cancelAnimationFrame(raf); const go = () => { if (med.paused) return; if (e.stop && med.currentTime >= e.stop) { const s = e.stop; med.pause(); med.currentTime = s; return; } draw(); raf = requestAnimationFrame(go); }; go(); }

  // ---- 波の絵 ----
  const size = (c) => { const r = c.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * k), h = Math.round(r.height * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, r.width, r.height); return [g, r.width, r.height]; };
  const peak = (a, b) => { let m = 0; if (e.w) for (let i = Math.max(0, Math.floor(a * M.PPS)), z = Math.min(e.w.length, Math.max(i + 1, Math.ceil(b * M.PPS))); i < z; i++) if (e.w[i] > m) m = e.w[i]; return m; };
  const PD = 11;   // 波の左右の余白（はしのつまみが切れないように）
  function bars(g, W, H, a, b, st, top, x0 = 0) {
    const gr = g.createLinearGradient(0, 0, W, 0), WW = W - x0 * 2;
    gr.addColorStop(0, '#00a9ee'); gr.addColorStop(0.5, '#0b63fc'); gr.addColorStop(1, '#7832fe');
    for (let x = 0; x < WW; x += st) {
      const t = a + (x / WW) * (b - a), u = a + ((x + st) / WW) * (b - a), h = Math.max(2, (peak(t, u) / (e.mx || 1)) ** 0.8 * (H - top * 2)), m = (t + u) / 2, k = e.rg.findIndex((r) => m >= r.a && m <= r.b);
      g.fillStyle = k === e.k ? gr : k >= 0 ? '#8f9be8' : '#c3cde8';
      g.beginPath(); g.roundRect ? g.roundRect(x0 + x, (H - h) / 2, st - 1, h, 1) : g.rect(x0 + x, (H - h) / 2, st - 1, h); g.fill();
    }
  }
  function draw() {
    if (!pg.open || !e.dur) return;
    const [a, b] = e.v, [g, W, H] = size(cv), X = (t) => PD + ((t - a) / (b - a)) * (W - PD * 2), c = cur();
    g.fillStyle = 'rgba(11,99,252,.09)';
    g.fillRect(X(c.a), 0, X(c.b) - X(c.a), H);
    bars(g, W, H, a, b, 3, 14, PD);
    e.rg.forEach((r, i) => { if (i !== e.k) { g.fillStyle = '#8f9be8'; g.fillRect(X(r.a) - 0.75, 0, 1.5, H); g.fillRect(X(r.b) - 0.75, 0, 1.5, H); } });
    for (const w of ['a', 'b']) { const x = X(c[w]); if (x < 0 || x > W) continue; g.fillStyle = '#0b46d8'; g.fillRect(x - 1.5, 0, 3, H); g.beginPath(); g.arc(x, w === 'a' ? 9 : H - 9, 8.5, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); const y = w === 'a' ? 9 : H - 9, s = w === 'a' ? 1 : -1; g.moveTo(x - 2 * s, y - 3.5); g.lineTo(x + 2 * s, y); g.lineTo(x - 2 * s, y + 3.5); g.stroke(); }
    const px = X(med.currentTime);
    if (px >= 0 && px <= W) { g.fillStyle = '#ff2f74'; g.fillRect(px - 1, 0, 2, H); }
    const [p1, p2] = $$('.wx span', pg.el);
    p1.textContent = mss(a, b - a < 60 ? 1 : 0); p2.textContent = mss(b, b - a < 60 ? 1 : 0);
    const [o, w2, h2] = size(ov);
    bars(o, w2, h2, 0, e.dur, 2, 2);
    o.strokeStyle = '#0b46d8'; o.lineWidth = 2; o.strokeRect((a / e.dur) * w2 + 1, 1, Math.max(6, ((b - a) / e.dur) * w2 - 2), h2 - 2);
    o.fillStyle = '#ff2f74'; o.fillRect((med.currentTime / e.dur) * w2 - 0.75, 0, 1.5, h2);
    q('.vt').textContent = mss(med.currentTime, 1);
  }
  const ro = new ResizeObserver(() => draw());
  ro.observe(cv);
  // 波にさわる：つまみを引く・押して場所を決める・横に引いて動かす・2本指で広げる
  const ps = new Map();
  let mode = '', x0 = 0, v0 = null, d0 = 0, moved = false;
  const T = (x) => { const r = cv.getBoundingClientRect(); return clamp(e.v[0] + ((x - r.left - PD) / (r.width - PD * 2)) * (e.v[1] - e.v[0]), 0, e.dur); };
  cv.addEventListener('pointerdown', (ev) => {
    if (ev.button) return;
    cv.setPointerCapture(ev.pointerId);
    ps.set(ev.pointerId, ev.clientX);
    moved = false; x0 = ev.clientX; v0 = e.v.slice();
    if (ps.size === 2) { const [p, r] = [...ps.values()]; mode = 'pinch'; d0 = Math.max(20, Math.abs(p - r)); return; }
    const r = cv.getBoundingClientRect(), px = (t) => r.left + PD + ((t - e.v[0]) / (e.v[1] - e.v[0])) * (r.width - PD * 2), near = ev.pointerType === 'mouse' ? 12 : 24;
    const da = Math.abs(px(cur().a) - ev.clientX), db = Math.abs(px(cur().b) - ev.clientX);
    mode = Math.min(da, db) > near ? 'pan' : da < db || (da === db && ev.clientX < px(cur().a)) ? 'a' : 'b';
  });
  cv.addEventListener('pointermove', (ev) => {
    if (!ps.has(ev.pointerId)) { if (ev.pointerType === 'mouse') { const r = cv.getBoundingClientRect(), n = (t) => Math.abs(r.left + PD + ((t - e.v[0]) / (e.v[1] - e.v[0])) * (r.width - PD * 2) - ev.clientX) < 12; cv.style.cursor = n(cur().a) || n(cur().b) ? 'ew-resize' : 'pointer'; } return; }
    ps.set(ev.pointerId, ev.clientX);
    const dx = ev.clientX - x0;
    if (Math.abs(dx) > 5) moved = true;
    if (mode === 'pinch' && ps.size === 2) { const [p, r] = [...ps.values()], b = cv.getBoundingClientRect(), mid = v0[0] + (((p + r) / 2 - b.left) / b.width) * (v0[1] - v0[0]), n = ((v0[1] - v0[0]) * d0) / Math.max(20, Math.abs(p - r)), f0 = (mid - v0[0]) / (v0[1] - v0[0]); view(mid - f0 * n, mid - f0 * n + n); } else if (mode === 'a' || mode === 'b') { if (moved) put(mode, T(ev.clientX)); } else if (mode === 'pan' && moved) { const d = (-dx / cv.clientWidth) * (v0[1] - v0[0]); view(v0[0] + d, v0[1] + d); }
  });
  const up = (ev) => { if (!ps.delete(ev.pointerId)) return; if (ev.type === 'pointerup' && mode !== 'pinch' && !moved) { const t = T(ev.clientX), k = e.rg.findIndex((r) => t >= r.a && t <= r.b); if (k >= 0 && k !== e.k) { e.k = k; ui(); } if (!med.paused) med.pause(); seek(t); } if (!ps.size) mode = ''; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (ev) => { ev.preventDefault(); if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) { const d = (ev.deltaX / cv.clientWidth) * (e.v[1] - e.v[0]); view(e.v[0] + d, e.v[1] + d); } else zoom(ev.deltaY > 0 ? 1.18 : 0.85, T(ev.clientX)); }, { passive: false });
  let od = false;
  const om = (ev) => { const r = ov.getBoundingClientRect(), t = ((ev.clientX - r.left) / r.width) * e.dur, n = e.v[1] - e.v[0]; view(t - n / 2, t + n / 2); };
  ov.addEventListener('pointerdown', (ev) => { od = true; ov.setPointerCapture(ev.pointerId); om(ev); });
  ov.addEventListener('pointermove', (ev) => { if (od) om(ev); });
  for (const k of ['pointerup', 'pointercancel']) ov.addEventListener(k, () => { od = false; });

  // ---- 字とボタン ----
  function ui() {
    if (!pg.open) return;
    const c = cur(), fd = (n) => (n ? `${n}秒` : 'なし');
    q('[data-t="a"]').textContent = mss(c.a, 1); q('[data-t="b"]').textContent = mss(c.b, 1);
    q('[data-e="play"]').innerHTML = ic(med.paused ? 'play' : 'pause');
    q('[data-e="play"]').setAttribute('aria-label', med.paused ? '再生' : '一時停止');
    q('.rgs').innerHTML = e.rg.map((r, i) => `<div class="${i === e.k ? 'on' : ''}"><button type="button" data-r="${i}" aria-pressed="${i === e.k}">${e.rg.length > 1 ? `<i>${i + 1}</i>` : ''}<b>${mss(r.a, 1)} 〜 ${mss(r.b, 1)}</b><small>${long(r.b - r.a)}</small></button>${e.rg.length > 1 ? `<button type="button" class="rb" data-rx="${i}" aria-label="${i + 1}つ目を外す">${ic('close')}</button>` : ''}</div>`).join('') + (e.dur - e.rg[e.rg.length - 1].b > 1 ? `<button type="button" class="plus" data-e="more">${ic('plus')}うしろの所も、もう1曲にする</button>` : '');
    const [i1, i2] = $$('.fd em', pg.el);
    i1.textContent = fd(e.fi); i2.textContent = fd(e.fo);
    for (const k of ['fi', 'fo']) q(`[data-e="${k}"]`).disabled = !e.enc;
    if (!e.enc) q('.fdn').textContent = 'この端末では、フェードなどの作り直しはできません（iPhone・iPad は iOS 26 から）。音はそのまま写します。';
    const s = q('[data-e="aac"]');
    if (s) { s.disabled = !e.enc; s.setAttribute('aria-checked', e.aac); }
    if (!done && !song) q('[data-e="next"]').textContent = e.rg.length > 1 ? `つぎへ（${e.rg.length}曲の情報）` : 'つぎへ（曲の情報）';
    q('.rdp').textContent = e.bad ? '波は出せません' : e.dn < 1 ? `波を読んでいます ${Math.round(e.dn * 100)}%` : '';
  }
  const needW = () => { if (!e.w || e.dn < 1) { M.toast('波を読み終わるまで、少し待ってください'); return false; } return true; };
  const doing = {
    play: () => e.play(), in: () => zoom(0.5), out: () => zoom(2), all: () => view(0, e.dur), zsel: () => { const c = cur(), p = Math.max(0.5, (c.b - c.a) * 0.06); view(c.a - p, c.b + p); },
    anow: () => put('a', med.currentTime), bnow: () => put('b', med.currentTime), try: () => run(cur().a, cur().b), tail: () => run(Math.max(cur().a, cur().b - 3), cur().b),
    cut() { const t = Math.round(med.currentTime * 100) / 100, k = e.rg.findIndex((r) => t > r.a + 0.5 && t < r.b - 0.5); if (k < 0) { M.toast('分けたい所を波の上で押してから（赤い線）、もう一度押してください', 3600); return; } const r = e.rg[k]; e.rg.splice(k, 1, { a: r.a, b: t }, { a: t, b: r.b }); e.k = k + 1; e.touched = true; ui(); draw(); M.toast(`${mss(t, 1)} で分けました（全部で${e.rg.length}曲）`); },
    mute() { if (!needW()) return; let n = 0; e.rg.forEach((r) => { const x = M.sound(e.w, r.a, r.b); if (x && x[1] - x[0] > 0.5 && (x[0] > r.a + 0.05 || x[1] < r.b - 0.05)) { r.a = Math.round(x[0] * 100) / 100; r.b = Math.round(x[1] * 100) / 100; n++; } }); if (n) e.touched = true; ui(); draw(); M.toast(n ? '前後の無音を切りました' : '切る無音はありませんでした'); },
    auto() {
      if (!needW()) return;
      const th = Math.max(0.008, e.mx * 0.03), P1 = M.PPS, cuts = [];
      let s = -1;
      for (let i = 0; i <= e.w.length; i++) { const q0 = i < e.w.length && e.w[i] < th; if (q0 && s < 0) s = i; if (!q0 && s >= 0) { if (i - s >= P1 * 1.2) cuts.push([s / P1, Math.min(e.dur, i / P1)]); s = -1; } }
      const out = [];
      let a = 0;
      for (const [x, y] of [...cuts, [e.dur, e.dur]]) { const p = Math.max(0, a - (a ? 0.1 : 0)), z = Math.min(e.dur, x + 0.4); if (x - a >= 15) out.push({ a: Math.round(Math.max(p, out[out.length - 1]?.b || 0) * 100) / 100, b: Math.round(Math.min(z, y) * 100) / 100 }); a = y; }
      if (out.length < 2) { M.toast('曲の切れ目（1秒より長い無音）は、見つかりませんでした', 3400); return; }
      e.rg = out; e.k = 0; e.touched = true; view(0, e.dur); ui(); M.toast(`${out.length}曲に分けました。それぞれ直せます`);
    },
    more() { const l = e.rg[e.rg.length - 1]; e.rg.push({ a: l.b, b: e.dur }); e.k = e.rg.length - 1; e.touched = true; ui(); draw(); },
    async fi() { const v = await pick('だんだん大きく', FADES.map((n) => ({ t: n ? `${n}秒` : 'なし', v: n, on: e.fi === n }))); if (v !== undefined) { e.fi = v; e.touched = true; ui(); } },
    async fo() { const v = await pick('だんだん小さく', FADES.map((n) => ({ t: n ? `${n}秒` : 'なし', v: n, on: e.fo === n }))); if (v !== undefined) { e.fo = v; e.touched = true; ui(); } },
    aac() { e.aac = !e.aac; ui(); },
    async next() {
      med.pause();
      if (!e.dur) { M.toast('ファイルを読み終わるまで、少し待ってください'); return; }
      const set = { rg: e.rg.map((r) => ({ ...r })), fi: e.fi, fo: e.fo, aac: e.aac };
      if (done) { e.kept = true; done(set); pg.close(); return; }
      if (song) { again(set); return; }
      newPage(f, set, med, () => pg.close());
    },
  };
  /** 切り抜きなおし：いまの曲と入れかえるか、新しい曲にするか */
  async function again(set) {
    const one = set.rg.length === 1, v = one ? await pick('切り抜いた曲を', [{ t: 'この曲と入れかえる', s: '名前・絵・プレイリストはそのまま', i: 'rep', v: 'swap' }, { t: '新しい曲としてしまう', s: 'もとの曲ものこす', i: 'plus', v: 'new' }]) : 'new';
    if (!v) return;
    const w = wait('しまっています…');
    try {
      for (let i = 0; i < set.rg.length; i++) {
        const r = set.rg[i], x = await M.take(f.id, { t0: r.a, t1: r.b, fi: set.fi, fo: set.fo, aac: set.aac }, (p) => w.set(`しまっています… ${Math.round(((i + p) / set.rg.length) * 100)}%`));
        if (v === 'swap') await M.swap(song.id, x, r.a);
        else { const s = M.song(song.id), pic = s.art ? await M.shrink(await (await fetch(M.art(s, true))).blob()) : null; await M.add(x, { ...s, title: `${s.title}（${one ? '切り抜き' : i + 1}）`, ly: s.ly ? { l: s.ly.l.map(([t, y]) => [t === null || t < r.a || t > r.b ? null : t - r.a, y]) } : null, fav: false }, pic); }
      }
      w.close(); pg.close();
      M.toast(v === 'swap' ? '入れかえました' : `${set.rg.length}曲をしまいました`);
    } catch (x) { w.close(); oops(x); }
  }
  pg.el.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-e]'), r = ev.target.closest('[data-r]'), rx = ev.target.closest('[data-rx]');
    if (b && !b.disabled) doing[b.dataset.e]?.();
    if (r) { e.k = +r.dataset.r; const c = cur(); if (c.b < e.v[0] || c.a > e.v[1]) view(c.a - 1, c.b + 1); seek(c.a); ui(); }
    if (rx) { e.rg.splice(+rx.dataset.rx, 1); e.k = Math.min(e.k, e.rg.length - 1); e.touched = true; ui(); draw(); }
  });
  for (const b of $$('[data-n]', pg.el)) repeat(b, () => { const k = b.dataset.n[0]; put(k, cur()[k] + (b.dataset.n[1] === '+' ? 0.1 : -0.1)); if (med.paused) { med.currentTime = cur()[k]; } });
  ui();
  M.wave(f.id, (w, p) => { if (!pg.open) return; e.w = w; e.dn = p; e.mx = 0.05; for (const v of w) if (v > e.mx) e.mx = v; setDur(M.durOf(f.id)); ui(); if (med.paused) draw(); }).catch((x) => { if (x?.code === 'stop' || !pg.open) return; e.bad = true; e.dn = 1; ui(); draw(); if (e.dur) M.toast(why(x), 4200); else dead(x); });
}
export async function recut(id) {
  const w = wait('ひらいています…');
  try { const f = await M.reopen(id); w.close(); editor(f, { song: M.song(id) }); } catch (e) { w.close(); oops(e); }
}

// ==================== まとめて取りこむ ====================
async function batch(files) {
  const rows = files.map((f) => ({ file: f, name: f.name, st: 'wait', f: null, set: null, err: '' }));
  let saving = false, mute = false;
  const pg = page('まとめて取りこむ', `${files.length}本`, `<div class="ed"><div class="ls bl"></div>
      <div class="ls">${sw(S.set.tags, '', 'ファイルの情報を自動で入れる', '曲名・アーティスト・アルバム・絵・歌詞など', '', 'data-b="tags"')}${sw(false, '', '前後の無音を切る', '波を読むので、少し時間がかかります', '', 'data-b="mute"')}</div>
      <label class="fld"><small>アーティスト（みんな同じなら）</small><input type="text" data-f="artist" maxlength="120" autocomplete="off" list="dl-artist"></label>
      <label class="fld"><small>アルバム（みんな同じなら）</small><input type="text" data-f="album" maxlength="120" autocomplete="off" list="dl-album"></label>
      <p class="tip">曲名は、ファイルの情報があればその曲名、なければファイルの名前になります。アーティストとアルバムは、ここに書くと、ファイルの情報より先に使います。あとで直せます（何曲かまとめても直せます）。</p></div>`,
  '<button type="button" class="bt p w" data-b="save" disabled>読んでいます…</button>',
  { ok: async () => !saving || M.ask({ title: 'とちゅうでやめますか？', text: 'しまい終わった曲は、のこります。', ok: 'やめる', cancel: 'つづける', danger: true }), onClose: () => rows.forEach((r) => { if (r.f) M.close(r.f.id); }) });
  const btn = $('[data-b="save"]', pg.el), good = () => rows.filter((r) => r.f && r.st !== 'done'), songs = () => good().reduce((a, r) => a + (r.set?.rg.length || 1), 0);
  const draw = () => {
    if (!pg.open) return;
    const who = (r) => { const t = r.f ? tagOf(r.f) : {}; r.t = r.f ? t.title || r.name : r.t || r.name; const l = [t.artist, t.album].filter(Boolean).map(esc).join('／'); return l ? l + ' ・ ' : ''; };   // 自動で入る名前（しまったあとも、同じ名前で出す）
    const some = rows.filter((r) => r.f && tagList(r.f)).length, sm = $('[data-b="tags"] small', pg.el);
    if (some) sm.textContent = `曲名・アーティスト・アルバム・絵・歌詞など（${some}本に入っています）`;
    $('.bl', pg.el).innerHTML = rows.map((r, i) => [who(r), r, i]).map(([w, r, i]) => `<div class="bi ${r.st}"><i>${r.st === 'done' ? ic('check') : r.st === 'bad' ? '!' : i + 1}</i><span><b>${esc(r.t)}</b><small>${r.st === 'wait' ? '読んでいます…' : r.err ? esc(r.err) : r.st === 'now' ? `しまっています… ${r.p || 0}%` : r.st === 'done' ? 'しまいました' : `${w}${r.f.dur ? mss(r.f.dur) : '長さは、しまうときに分かります'}${r.set ? ` → 切り抜きずみ（${r.set.rg.length > 1 ? r.set.rg.length + '曲' : mss(r.set.rg[0].b - r.set.rg[0].a)}）` : ''}`}</small></span>${r.f && r.st === 'ok' && !saving ? `<button type="button" class="bt s m" data-c="${i}">切り抜く</button>` : ''}</div>`).join('');
    if (!saving) { const n = songs(), w = rows.some((r) => r.st === 'wait'); btn.disabled = !n || w; btn.textContent = w ? '読んでいます…' : n ? `${n}曲をしまう` : 'しまえる曲がありません'; }
  };
  draw();
  pg.el.addEventListener('click', (e) => {
    const c = e.target.closest('[data-c]'), b = e.target.closest('[data-b]');
    if (c) { const r = rows[+c.dataset.c]; editor(r.f, { was: r.set, done: (set) => { r.set = set; draw(); } }); }
    if (b?.dataset.b === 'tags' && !saving) { M.set({ tags: !S.set.tags }); b.setAttribute('aria-checked', S.set.tags); draw(); }
    if (b?.dataset.b === 'mute') { mute = !mute; b.setAttribute('aria-checked', mute); }
    if (b?.dataset.b === 'save') save();
  });
  for (const r of rows) { try { r.f = await M.open(r.file); if (!pg.open) { M.close(r.f.id); r.f = null; return; } r.st = 'ok'; } catch (e) { r.st = 'bad'; r.err = why(e); } draw(); }
  async function save() {
    saving = true; btn.disabled = true;
    const m = {}, cv = (k) => $(`[data-f="${k}"]`, pg.el).value.trim();
    if (cv('artist')) m.artist = cv('artist');
    if (cv('album')) m.album = cv('album');
    let ok = 0, last = null;
    for (const r of good()) {
      r.st = 'now';
      draw();
      try {
        const w = mute && !r.set ? await M.wave(r.f.id) : null;
        const set = r.set || { rg: [{ a: 0, b: M.durOf(r.f.id) || Infinity }] };
        if (w) { const x = M.sound(w, 0, M.durOf(r.f.id)); if (x) set.rg[0] = { a: x[0], b: x[1] }; }
        const base = titleOf(r.f), tag = tagOf(r.f);
        for (let i = 0; i < set.rg.length; i++) {
          const g = set.rg[i], x = await M.take(r.f.id, { t0: g.a, t1: g.b, fi: set.fi, fo: set.fo, aac: set.aac }, (p) => { r.p = Math.round(((i + p) / set.rg.length) * 100); draw(); });
          if (!pg.open) return;
          const pic = tag.art ? await M.shrink(tag.art).catch(() => null) : r.f.video ? await scene(r.f.url, g.a + Math.min(x.dur * 0.15, 20)) : null;
          const { art, lyrics, ...t } = tag;
          await M.add(x, { ...t, title: set.rg.length > 1 ? `${base} ${i + 1}` : base, ...m, ly: lyrics && set.rg.length === 1 ? M.lyParse(lyrics) : null }, pic);
          ok++;
        }
        r.st = 'done';
        M.close(r.f.id); r.f = null;
      } catch (e) { r.st = 'bad'; r.err = why(e); if (e?.code === 'full') { last = e; break; } }
      if (!pg.open) return;
      draw();
    }
    saving = false;
    draw();
    if (last) oops(last);
    if (ok) M.toast(`${ok}曲をしまいました`);
    if (rows.every((r) => r.st === 'done')) { pg.close(); setTab('lib'); }
  }
}
export const ACT = { tags: () => M.set({ tags: !S.set.tags }), pickFile: () => inp.click(), restore: pickBackup };

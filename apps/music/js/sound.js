// MagiMusic — 音の設定（イコライザ・速さ・音量・スリープ・閉じたときの鳴らし方）と、「…」の板（控え・置き場）（★ 2026-12-24）
import { M, S, P, $, $$, esc, ic, img, mb, sheet, menu, oops, sw } from './ui.js';
import { SPEEDS, rateT, sleepT, sleepPick } from './now.js';
import { pickBackup } from './add.js';
import { beamSheet } from './beam.js';

const E = M.eq, hz = (f) => (f >= 1000 ? f / 1000 + 'k' : String(f));
let box = null, tgt = 'all', drag = null, sendT = 0;
const one = () => (tgt === 'song' ? M.now() : null);
/** いま直している形（10の数字＋響きの印） */
const G = () => drag || one()?.eq || S.set.g;
const db = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);

export function paint(pane, force) {
  if (force || !box || !pane.contains(box)) {
    pane.innerHTML = `<div class="sd"><section class="cd eq"><div class="ls">${sw(false, 'eqOn', 'イコライザ', '高さごとに、音を大きく・小さくします', 'eq')}</div>
      <div class="seg" role="group" aria-label="どの曲に"><button type="button" data-a="tgt" data-k="all">みんなの曲</button><button type="button" data-a="tgt" data-k="song">この曲だけ</button></div><div class="who"></div>
      <div class="chips scr eqp"></div>
      <div class="eqb"><svg class="cv" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="ar"/><path class="li" vector-effect="non-scaling-stroke"/></svg>${E.BANDS.map((f, i) => `<div class="bd" data-b="${i}"><em></em><div class="tk"><i role="slider" tabindex="0" aria-orientation="vertical" aria-valuemin="-12" aria-valuemax="12" aria-label="${f >= 1000 ? f / 1000 + 'キロ' : f}ヘルツ"></i></div><small>${hz(f)}</small></div>`).join('')}</div>
      <div class="hall"><h4>${ic('live')}会場の響き</h4><div class="seg c3" role="group" aria-label="会場の響き">${['なし', 'ライブ', 'コンサートホール'].map((n, i) => `<button type="button" data-a="hall" data-k="${i}">${n}</button>`).join('')}</div><p class="tip hl" aria-live="polite"></p></div>
      <div class="b2"><button type="button" class="bt s" data-a="eqSave">${ic('plus')}この形をしまう</button><button type="button" class="bt s" data-a="eqFlat">${ic('undo')}<span>そのままに</span></button></div></section>
      <section class="cd"><h3>${ic('speed')}速さ</h3><div class="chips scr sp">${SPEEDS.map((r) => `<button type="button" data-a="rate" data-k="${r}">${rateT(r)}</button>`).join('')}</div><p class="tip">音の高さは変わりません。</p></section>
      ${P.volOk ? `<section class="cd"><h3>${ic('vol')}音量</h3><input type="range" class="rg" data-v min="0" max="100" aria-label="音量"></section>` : ''}
      <section class="cd"><div class="ls">${sw(false, 'soft', 'なめらかに止める・始める', '止めるときは、すっと小さく。つづきは、止めた所から、すぐ元の大きさに', 'soft')}</div><p class="tip sf"></p></section>
      <section class="cd"><div class="ls">${sw(false, 'lev', '曲ごとの音量をそろえる', '音が大きすぎる曲・小さすぎる曲だけを、ほかの曲に近づけます。わずかな差と、曲の中の強弱はそのままです', 'lev')}</div><p class="tip lv" aria-live="off"></p></section>
      <section class="cd"><div class="ls"><button type="button" data-a="sleep">${ic('moon')}<span>スリープタイマー<small>時間がたったら、自動で止めます</small></span><em class="slv"></em></button></div></section>
      <section class="cd"><div class="ls">${sw(M.popOn(), 'pop', 'ほかのアプリの中でもプレーヤーを出す', '右下にうかびます。引いて動かしたり、小さくしたりできます', 'note')}</div></section>
      <section class="cd"><h3>${ic('eq')}画面を閉じたときのイコライザ</h3><div class="ls"><button type="button" role="radio" data-a="mode" data-k="auto"><i class="rd"></i><span>おまかせ<small>ふだんはその場で効かせます。閉じると止まる端末では、曲にかけてから鳴らします</small></span></button><button type="button" role="radio" data-a="mode" data-k="bake"><i class="rd"></i><span>いつも曲にかけてから鳴らす<small>はじめだけ数秒かかります。閉じると音が止まるときは、こちらに</small></span></button></div><p class="tip st"></p></section></div>`;
    box = $('.sd', pane);
    bind();
    const h = $('.eqb', box), bd = $$('.bd', h);
    h.style.setProperty('--n', bd.length);
  }
  sync();
}
/** 画面の数字と場所を、いまの設定に合わせる */
function sync() {
  if (!box?.isConnected) return;
  const s = M.now(), st = M.eqState(), on = S.set.eqOn;
  if (!s) tgt = 'all';
  $('[data-a="eqOn"]', box).setAttribute('aria-checked', on);
  $('.eq', box).classList.toggle('off', !on);
  $$('[data-a="tgt"]', box).forEach((b) => { b.classList.toggle('on', b.dataset.k === tgt); b.setAttribute('aria-pressed', b.dataset.k === tgt); });
  $('.seg [data-k="song"]', box).disabled = !s;
  $('.who', box).innerHTML = tgt === 'song' ? `<div class="mh">${img(s)}<span><b>${esc(s.title)}</b><small>${s.eq ? 'この曲だけの形で鳴らします' : 'いまは「みんなの曲」と同じ。動かすと、この曲だけの形になります'}</small></span></div>` : s?.eq ? `<p class="tip">いまの曲「${esc(s.title)}」には、この曲だけの形が付いています。直すときは「この曲だけ」へ。</p>` : '';
  $('[data-a="pop"]', box).setAttribute('aria-checked', M.popOn());
  const g = G(), k = E.sig(g);
  const ch = M.presets().map((p) => `<button type="button" data-a="eqPick" data-k="${p.id}" class="${E.sig(p.g) === k ? 'on' : ''}" aria-pressed="${E.sig(p.g) === k}">${esc(p.name)}</button>`).join('') + (S.eqs.length ? `<button type="button" class="ed1" data-a="eqMine" aria-label="自分の形を消す">${ic('bin')}</button>` : '');
  const c = $('.eqp', box);
  if (c.innerHTML !== ch && c.dataset.h !== ch) { const x = c.scrollLeft; c.innerHTML = ch; c.dataset.h = ch; c.scrollLeft = x; }
  curve(g);
  const h = g[E.HALL] || 0;
  $$('[data-a="hall"]', box).forEach((b) => { b.classList.toggle('on', +b.dataset.k === h); b.setAttribute('aria-pressed', +b.dataset.k === h); });
  $('.hl', box).textContent = ['曲の音に、会場の響きを足せます。', 'ライブ会場で聴いているような、近くて力のある響きです。', '大きなホールで聴いているような、広がりのある長い響きです。クラシックやサントラに。'][h];
  $('[data-a="eqFlat"] span', box).textContent = tgt === 'song' && s?.eq ? 'みんなと同じに' : 'そのままに';
  $$('.sp button', box).forEach((b) => b.classList.toggle('on', +b.dataset.k === S.set.rate));
  const v = $('[data-v]', box);
  if (v && document.activeElement !== v) { v.value = Math.round(S.set.vol * 100); v.style.setProperty('--f', v.value + '%'); }
  $('.slv', box).textContent = sleepT();
  const sf = $('[data-a="soft"]', box), can = M.gentleOk();
  sf.disabled = !can; sf.setAttribute('aria-checked', can && M.gentle());
  $('.sf', box).innerHTML = !can ? (st.bad ? 'この端末では、画面を閉じると音が止まったので、いまは休んでいます。<button type="button" class="lk" data-a="again">もう一度使ってみる</button>' : S.set.eqMode === 'bake' && st.enc ? 'イコライザを「曲にかけてから鳴らす」のあいだは、この端末では使えません。' : 'この端末では使えません（iPhone・iPad の OS が古いとき）。') : !P.volOk ? '画面を閉じると音が止まるときは、これと「曲ごとの音量をそろえる」をオフにしてください。' : '';
  loud();
  $$('[data-a="mode"]', box).forEach((b) => { b.setAttribute('aria-checked', b.dataset.k === S.set.eqMode); if (b.dataset.k === 'bake') b.disabled = !st.enc; });
  $('.st', box).innerHTML = !st.enc ? 'この端末では「曲にかけてから」は使えません（iPhone・iPad は iOS 26 から）。' : st.bad && S.set.eqMode === 'auto' ? 'この端末では、画面を閉じるとその場のイコライザが止まったので、曲にかけてから鳴らしています。<button type="button" class="lk" data-a="again">もう一度、その場で効かせてみる</button>' : '';
  bake();
}
function curve(g) {
  const n = E.BANDS.length, y = (v) => 50 - (v / (E.MAX + 2)) * 50, pt = [];
  for (let i = 0; i <= 80; i++) { const x = i / 80; pt.push([x * 100, y(Math.max(-E.MAX - 1, Math.min(E.MAX + 1, E.gainAt(g, 32 * 2 ** (x * n - 0.5)))))]); }
  const d = pt.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(2)} ${b.toFixed(2)}`).join('');
  $('.li', box).setAttribute('d', d);
  $('.ar', box).setAttribute('d', `${d}L100 50L0 50Z`);
  $$('.bd', box).forEach((b, i) => { b.style.setProperty('--y', (y(g[i]) / 100).toFixed(4)); $('em', b).textContent = db(g[i]); const k = $('i', b); k.setAttribute('aria-valuenow', g[i]); k.setAttribute('aria-valuetext', `${db(g[i])}デシベル`); });
}
/** 形を決める（now＝すぐ記録する） */
function put(g, now) {
  const s = one();
  if (!S.set.eqOn) turn(true);
  if (!s) { drag = now ? null : g; M.set({ g }); curve(g); if (now) sync(); return; }
  drag = g;
  curve(g);
  clearTimeout(sendT);
  sendT = setTimeout(() => { M.edit([s.id], { eq: g }).then(() => { if (now) { drag = null; sync(); } }).catch(oops); }, now ? 0 : 90);
}
function turn(on) { M.set({ eqOn: on }); if (on && P.on) M.wake(); }
function bind() {
  const h = $('.eqb', box);
  let i = -1, y0 = 0, v0 = 0;
  const set = (k, v, now) => { const g = G().slice(); v = Math.max(-E.MAX, Math.min(E.MAX, Math.round(v * 2) / 2)); if (Math.abs(v) < 0.6 && !now) v = 0; if (g[k] === v && !now) return; g[k] = v; put(g, now); };
  h.addEventListener('pointerdown', (e) => { const b = e.target.closest('.bd'), kn = e.target.closest('.tk i'); if (!b || !kn || e.button) return; e.preventDefault(); i = +b.dataset.b; y0 = e.clientY; v0 = G()[i]; kn.setPointerCapture(e.pointerId); b.classList.add('on'); });
  const at = (e, b) => -((e.clientY - (typeof b === 'number' ? b : 0)) / $('.tk', h).clientHeight) * (E.MAX + 2) * 2;
  h.addEventListener('pointermove', (e) => { if (i >= 0) set(i, v0 + at(e, y0), false); });
  const up = () => { if (i < 0) return; $$('.bd', h)[i].classList.remove('on'); const k = i; i = -1; set(k, G()[k], true); };
  h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  h.addEventListener('click', (e) => { const t = e.target.closest('.tk'); if (!t || e.target.closest('.tk i')) return; const r = t.getBoundingClientRect(); set(+t.parentElement.dataset.b, (0.5 - (e.clientY - r.top) / r.height) * (E.MAX + 2) * 2, true); });
  h.addEventListener('keydown', (e) => { const b = e.target.closest('.bd'), d = { ArrowUp: 0.5, ArrowRight: 0.5, ArrowDown: -0.5, ArrowLeft: -0.5, PageUp: 3, PageDown: -3 }[e.key]; if (!b || (!d && e.key !== 'Home')) return; e.preventDefault(); e.stopPropagation(); set(+b.dataset.b, d ? G()[+b.dataset.b] + d : 0, true); });
  $('[data-v]', box)?.addEventListener('input', (e) => { M.set({ vol: +e.target.value / 100 }); e.target.style.setProperty('--f', e.target.value + '%'); });
}
/** ほかで設定が変わったとき（つまみを動かしている最中は、作り直さない） */
export function changed(x) { if (drag || ('g' in x && Object.keys(x).length === 1) || 'vol' in x) return; sync(); }
export function bake() { const e = box?.isConnected && $('.st', box); if (e && P.bake) e.textContent = `イコライザを曲にかけています ${Math.round(P.bake.p * 100)}%`; else if (e && /かけています \d/.test(e.textContent)) e.textContent = ''; }

/** 曲ごとの音量：いまの様子を1行で */
export function loud() {
  if (!box?.isConnected) return;
  const b = $('[data-a="lev"]', box), can = M.gentleOk(), on = can && S.set.lev, i = on && M.levels(), s = M.now(), d = on && s ? M.levNow() : 0;
  b.disabled = !can;
  b.setAttribute('aria-checked', on);
  const t = !can ? 'いまは使えません（上の「なめらかに止める・始める」と同じ理由です）。' : !on || !i.all ? '' : i.done < i.all ? `曲の大きさを調べています（${i.done}／${i.all}曲）。鳴らしながらでも進みます。` : i.all < 2 ? '2曲目を入れると、くらべられるようになります。' : i.hit ? `${i.all}曲のうち ${i.hit}曲を、ほかの曲に近づけています。` : `${i.all}曲とも近い大きさなので、どれもそのまま鳴らします。`;
  const n = on && s && i.all > 1 ? `いまの曲：${d ? `${d > 0 ? '大きく' : '小さく'}しています（${db(d)}dB）` : 'そのまま'}` : '';
  const h = [t, n].filter(Boolean).join('\n');
  const e = $('.tip.lv', box);
  if (e.textContent !== h) e.textContent = h;
}

export const ACT = {
  lev() { M.set({ lev: !S.set.lev }); if (P.on) M.wake(); sync(); },
  pop() { M.setPop(!M.popOn()); sync(); },
  eqOn: () => { turn(!S.set.eqOn); sync(); }, tgt: (b) => { tgt = b.dataset.k; sync(); },
  eqPick: (b) => { const p = M.presets().find((x) => x.id === b.dataset.k); if (p) put(p.g.slice(), true); },
  async eqSave() { const n = await M.prompt({ title: 'この形をしまう', hint: '名前（16文字まで）', max: 16, ok: 'しまう' }); if (!n) return; try { const g = G().slice(), was = S.set.g; await M.eqSave(n, g); if (tgt === 'song') M.set({ g: was }); sync(); M.toast(`「${n}」をしまいました`); } catch (e) { oops(e); } },
  soft() { M.set({ soft: !M.gentle() }); if (P.on) M.wake(); sync(); },
  hall: (b) => { const g = G().slice(0, E.HALL), k = +b.dataset.k; if (k) g.push(k); put(g, true); },
  eqFlat() { const s = one(); if (s?.eq) M.edit([s.id], { eq: null }).then(sync).catch(oops); else put(E.FLAT.slice(), true); },
  eqMine: (b) => menu(b, S.eqs.map((x) => ({ t: `「${x.name}」を消す`, i: 'bin', bad: true, f: () => M.eqDel(x.id).then(sync).catch(oops) }))),
  rate: (b) => { M.set({ rate: +b.dataset.k }); sync(); }, sleep: () => sleepPick().then(sync),
  mode: (b) => { M.set({ eqMode: b.dataset.k }); if (S.set.eqOn && P.on) M.wake(); sync(); }, again: () => { M.clearBad(); if (P.on) M.wake(); sync(); },
};

// ---------- 「…」の板：表示・控え・置き場 ----------
export async function moreSheet() {
  const all = M.all(), size = all.reduce((a, s) => a + s.size, 0);
  const w = sheet('設定と控え', `<div class="ls">${sw(S.set.lyBig, '', '歌詞の字を大きく', '', 'lyric', 'data-m="big"')}</div>
    <div class="hd"><h3>ほかの端末</h3></div><div class="ls"><button type="button" data-m="beam">${ic('beam')}<span>端末へ送る・受けとる<small>同じアカウントの PC・スマホ・タブレットへ、曲を直接送ります</small></span></button></div>
    <div class="hd"><h3>控え</h3></div><div class="ls"><button type="button" data-m="out" ${all.length ? '' : 'disabled'}>${ic('save')}<span>控えを書き出す<small>曲・絵・歌詞・プレイリストを、1つのファイルに（${all.length}曲・${mb(size)}）</small></span></button><button type="button" data-m="in">${ic('open')}<span>控えからもどす<small>機種変更のときや、曲が消えたとき</small></span></button></div>
    <div class="hd"><h3>置き場</h3></div><div class="sp1"><div class="br"><i></i></div><p></p></div><div class="ls"><button type="button" data-m="bk">${ic('bin')}<span>かけおわった音を空にする<small>イコライザをかけた音の写し。また鳴らすときに作り直します</small></span></button><span class="orp"></span></div>
    <p class="tip">曲は、この端末の中だけにあります。XEVARION II を端末から消したり、ブラウザのデータを消したりすると、曲も消えます。大切な曲は、控えを書き出しておいてください。</p>`, { cls: 'tall' });
  const info = async () => {
    const x = await M.space(), o = await M.orphans().catch(() => ({ n: 0 }));
    if (!w.open) return;
    $('.sp1 i', w.body).style.width = x.max ? Math.max(1, Math.min(100, (x.used / x.max) * 100)) + '%' : '0';
    $('.sp1 p', w.body).textContent = `XEVARION II 全体で ${mb(x.used)}${x.max ? ` ／ この端末で使えるのは、およそ ${mb(x.max)} まで` : ''}${x.kept ? '。端末の空きがへっても、自動では消されません' : ''}`;
    $('.orp', w.body).innerHTML = o.n ? `<button type="button" data-m="orp">${ic('user')}<span>ほかのアカウントの曲を消す<small>この端末で、いまは使われていないアカウントの曲（${o.n}曲・${mb(o.bytes)}）</small></span></button>` : '';
  };
  info();
  w.body.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-m]'), k = b?.dataset.m;
    try {
      if (k === 'big') { M.set({ lyBig: !S.set.lyBig }); b.setAttribute('aria-checked', S.set.lyBig); }
      if (k === 'beam') { w.close(); setTimeout(beamSheet, 60); }
      if (k === 'out') { w.close(); setTimeout(backupSheet, 60); }
      if (k === 'in') pickBackup();
      if (k === 'bk') { await M.dropBakes(); M.toast('空にしました'); info(); }
      if (k === 'orp' && (await M.ask({ title: 'ほかのアカウントの曲を消しますか？', text: 'この端末で使われていないアカウントの曲を消します。<b>もとにはもどせません。</b>', ok: '消す', danger: true }))) { await (await M.orphans()).drop(); info(); }
    } catch (x) { oops(x); }
  });
}
/** 控えを書き出す（大きいときは、いくつかに分ける。1つずつ用意して、押して保存する） */
function backupSheet() {
  const p = M.plan(M.touch ? 300e6 : 1500e6);
  const w = sheet('控えを書き出す', `<p class="tip">${M.touch ? '用意ができたら「保存する」→「"ファイル"に保存」や iCloud Drive などをえらんでください。' : '用意ができたら「保存する」を押すと、ダウンロードのフォルダに入ります。'}${p.length > 1 ? `大きいので ${p.length}つに分けます。もどすときは、1つずつえらんでください。` : ''}</p><div class="ls bl">${p.map((x, i) => `<div class="bi" data-i="${i}"><i>${i + 1}</i><span><b>控え${p.length > 1 ? ` ${i + 1} / ${p.length}` : ''}</b><small>${x.ids.length}曲・${mb(x.bytes)}</small></span><button type="button" class="bt s m">用意する</button></div>`).join('')}</div>`);
  const fs = new Map();
  w.body.addEventListener('click', async (e) => {
    const b = e.target.closest('.bi .bt'), r = b?.closest('.bi'), i = +r?.dataset.i;
    if (!b || b.disabled) return;
    if (fs.has(i)) { const x = await M.save(fs.get(i)); if (x !== 'cancel') { r.classList.add('done'); $('i', r).innerHTML = ic('check'); if (x === 'saved') M.toast('ダウンロードしました'); } return; }
    b.disabled = true;
    try { const f = await M.backup(p[i].ids, i + 1, p.length, (v) => { b.textContent = Math.round(v * 100) + '%'; }); fs.set(i, f); b.textContent = '保存する'; b.className = 'bt p m'; } catch (x) { b.textContent = '用意する'; oops(x); }
    b.disabled = false;
  });
}

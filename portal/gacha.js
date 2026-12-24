// XEVARION II — ガチャの画面（期間限定のフェス ＋ GRAND DEBUT GACHA）
// ★ 2026-12-09 ご回答（相談ボード 第9回のアンケート）＝案1 全画面スライド：
//   ガチャ1つが1画面。ピックアップの子の絵（LD なしの絵）が画面いっぱいで、4.2 秒ごとに次の子へ（さわった子は 9 秒そのまま）。
//   横にすべらせる（PC はホイール・左右のキー・上の名前も）と次のガチャ。下の顔を押すとその子・選んでいる子をもう一度押すとくわしく
//   PC・iPad 横（iPhone の横向きも）：左にピックアップの子の絵をななめの板で並べ（選んだ子が広がる）、右に情報とひくボタン。うしろはバナーをぼかした地
//   文字のロゴは、いただいたバナーの字を切りぬいた絵（core/gacha.js の logo・tools/build_assets.py の board09／GRAND DEBUT は build_grand）。期間限定は雪・GRAND DEBUT は花びら（portal/drift.js の fx）
//   （前の 第8回 案1 ショーケース〔バナー・ピックアップのカードの列・丸い天井のメーター〕は 2026-11-30〜12-09）
// #/gacha/<ガチャの id> で直接ひらける（ホームの看板・まだ会っていない子を押したとき）。見ていたガチャはこの端末に覚える（gachaSel）
import { t, addWords } from '../core/i18n.js';
import * as store from '../core/store.js';
import * as gacha from '../core/gacha.js';
import * as wallet from '../core/wallet.js';
import * as chara from '../core/chara.js';
import { lines } from '../core/bond.js';
import * as power from '../core/power.js';
import { fmt, esc, bindActs, loadCSS } from '../ui/dom.js';
import { openSheet, ask } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { showResult } from './gacha-result.js';
import * as g3 from './gacha3d.js';
import { emptyHTML } from './empty.js';
import { drift } from './drift.js';

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'gacha.std': '恒常',
  'gacha.limited': '期間限定',
  'gacha.until': '{t} まで',
  'gacha.anytime': 'いつでもひけます',
  'gacha.left': 'あと{t}',
  'gacha.days': '{n}日',
  'gacha.hours': '{n}時間',
  'gacha.list': 'ガチャの一覧',
  'gacha.ended': '{name} は終了しました',
  'gacha.one': '1回ひく',
  'gacha.ten': '10回ひく',
  'gacha.rates': '提供割合',
  'gacha.pity': 'チケット交換',
  'gacha.log': 'ひいた記録',
  'gacha.rateHTML': '{pu} 1人 <b>{p}</b>（10回目 <b>{q}</b>）',
  'gacha.tenBadge': '10回目 キャラ{p}%',
  'gacha.toPityLong': '1回ひくと1枚・あと{n}枚で好きな子と交換',
  'gacha.pickup': 'ピックアップ',
  'gacha.puEx': 'ほかに、恒常キャラも出ます（合計 {p}）',   // ★ 2026-12-09
  'gacha.exRow': '恒常キャラ（合計 {p}）',
  'gacha.ratesLeadX': 'ピックアップの{n}人は同じ確率で、10連の10回目は確率が上がります。恒常キャラ（GRAND DEBUT GACHA の{m}人）は、どの回も合計 {p} です。',
  'gacha.puOwn': '持っている・{n}凸',
  'gacha.puHave': '持っている',
  'gacha.puMaxNote': '完凸しています（これから出ると、限界突破の星に変わります）。',
  'gacha.puToMax': '完凸まで、あと{n}人。',
  'gacha.puNotNote': 'まだ会っていません。このガチャで出会えます。',
  'gacha.puDex': '図鑑で見る',
  'gacha.confirmT': '{n}回ひきますか？',
  'gacha.payTicket': '{k} {n}枚',
  'gacha.payGem': 'ジェム {n}',
  'gacha.toExchange': '両替する',
  'gacha.shop': 'ショップ',
  'gacha.logEmpty': 'まだひいていません',
  'gacha.ratesLead': '{n}人とも同じ確率です。10連の10回目はキャラの確率が上がります。',
  'gacha.ratesFest': '期間限定のガチャです（{t} まで）。',
  'gacha.itemXeva': '{n} XEVA',
  'gacha.gemRow': 'ジェム {n}個',
  'gacha.itRow': '{name} ×{n}',
  'gacha.itHead': 'アイテム',
  'gacha.tkNote': '・1回ひくごとに{name}が1枚たまり、{n}枚で、{who}のキャラ1人とショップで交換できます（{keep}）。',
  'gacha.tkWhoFest': '開催中の期間限定ガチャのピックアップ',
  'gacha.tkWhoAlways': 'GRAND DEBUT GACHA',
  'gacha.tkKeepFest': '期間限定ガチャ全部で共通・ガチャが終わってもなくなりません',
  'gacha.tkKeepAlways': 'なくなりません',
});

store.define('gachaSel', { scope: 'device', def: null });

const pct = (p) => (Math.round(p * 10000) / 100).toFixed(2).replace(/\.?0+$/, '') + '%';
/** くわしい板に出す、その子のひとこと（第7回で決めた性格） */
const PROF = {
  miduki: '少しからかうのが好きな、大人のお姉さん。',
  yuzuha: 'すねやすいダウナー系。そっけないけど、本当はかまってほしい。',   // ★ 2026-12-17 新しい絵に合わせた
  minase: 'おっとりした照れ屋。ほめられると、すぐ赤くなる。',
  sui: 'ていねいな言葉で話す、夏のお嬢さま。',
  mana: '面倒見のいいしっかり者。みんなのお姉さん役。',
  'miduki-xmas': '聖なる夜の美月。星の髪かざりで、いつもより少し甘め。',
  'mana-xmas': 'ポインセチアを飾った、クリスマスの愛菜。プレゼントを配る係。',   // ★ 2026-12-17 新しい絵に合わせた
  'yuduki-xmas': '聖なる夜の結月。サンタの服は「べつに、気に入ってなんかない」らしい。',   // ★ 2026-12-17
  sana: 'クールで落ちついた聞き上手。ときどき天然。',   // ★ 2026-12-02
  yuduki: 'すなおになれないツンデレ。本当はさみしがり。',
  rion: 'ノリがよくてポジティブな明るいギャル。ジム通いが日課。',
  takina: '走るのが大好きな、まっすぐで元気な後輩。負けずぎらい。',   // ★ 2026-12-21
  chihiro: 'ほめ上手でおおらかな、絵描きのお姉さん。',
};
const when = (at) => new Date(at).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const untilStr = gacha.untilStr;
const cap = (s) => String(s || '').charAt(0) + String(s || '').slice(1).toLowerCase();
/** ななめの板の形（PC・iPad 横・iPhone の横向き）。ui/components.css の左のメニューと同じ幅の決まり＋背の低い横向き */
const SPLIT = matchMedia('(min-width: 1024px) and (orientation: landscape), (min-width: 1200px), (orientation: landscape) and (max-height: 500px)');
/** GRAND DEBUT の花びらの色（さくら色と白） */
const PINK = [['#ffffff', '#ffe1ee'], ['#ffd1e4', '#ff8fbc'], ['#eaf2ff', '#a9c6ff']];
/** ピックアップの並び：新しく加わった子から（ガチャの chars の後ろから） */
const pus = (g) => [...g.chars].reverse().filter((id) => chara.byId(id));
/** 期間限定の残り（「16日」「5時間」） */
function leftOf(g) {
  const ms = gacha.lastMinute(g) - gacha.now();
  return ms >= 864e5 ? t('gacha.days', { n: Math.floor(ms / 864e5) }) : t('gacha.hours', { n: Math.max(1, Math.ceil(ms / 36e5)) });
}
const stOf = (id) => (chara.isMax(id) ? t('chara.max') : chara.owned(id) ? (chara.awk(id) ? t('chara.awk', { n: chara.awk(id) }) : t('gacha.puHave')) : t('chara.notOwned'));

/** 下の顔（押すとその子の絵に・選んでいる子は名前・属性・持っているかが広がる） */
function faceHTML(g, id, i, on) {
  const c = chara.byId(id);
  const nm = c.base ? chara.byId(c.base)?.name || c.name : c.name;
  return `<button type="button" class="gc-fc ${c.el}${chara.owned(id) ? '' : ' no'}${chara.isMax(id) ? ' mx' : ''}${on ? ' on' : ''}" data-act="pick" data-i="${i}" aria-label="${esc(c.name)}">
    <img src="${chara.art(id, 'face-96')}" alt="" decoding="async">${gacha.newChars(g).includes(id) ? '<em>NEW</em>' : ''}
    <span class="nm"><b>${esc(nm)}${c.ver ? ` <small>${esc(c.ver)}</small>` : ''}${chara.ART_WIP.has(id) ? ` <small class="wip">${chara.WIP_LABEL}</small>` : ''}</b><small>${esc(c.en)}</small><i>${chara.ELEMENTS[c.el].en}</i><u>${stOf(id)}</u></span></button>`;
}
/** ガチャ1つの面（絵は読まずに置いておく＝見るときに data-src から読む） */
function pageHTML(g) {
  const ids = pus(g), fresh = gacha.newChars(g), R = gacha.rates(g), K = gacha.TICKETS[gacha.ticketOf(g)];
  const fest = g.kind === 'fest', logo = g.logo || [];
  return `<section class="gc-pg" data-g="${g.id}" data-i="0" aria-label="${esc(g.name)}">
    <div class="gc-bgb" style="background-image:url(${g.banner})"></div>
    <div class="gc-art">${ids.map((id) => `<img data-src="${chara.art(id, 'banner-940')}" alt="" decoding="async">`).join('')}</div>
    <div class="gc-pan" style="--big:${ids.length > 3 ? 3.2 : 1.5}">${ids.map((id, i) => `<button type="button" class="gc-pn" data-act="pick" data-i="${i}" aria-label="${esc(chara.byId(id).name)}"><img data-src="${chara.art(id, 'banner-940')}" alt="" decoding="async">${fresh.includes(id) ? '<em>NEW</em>' : ''}<span>${esc(cap(chara.byId(id).en))}</span></button>`).join('')}</div>
    <canvas class="gc-fx"></canvas>
    <div class="gc-shade"></div>
    <div class="gc-vname" aria-hidden="true"></div>
    <div class="gc-info">
      <div class="gc-faces">${ids.map((id, i) => faceHTML(g, id, i, !i)).join('')}</div>
      <h2 class="gc-logo${logo.length > 1 ? ' grand' : ''}">${logo.length ? logo.map((src, i) => `<img src="${src}" alt="${i ? '' : esc(g.name)}" decoding="async">`).join('') : `<b>${esc(g.name)}</b>`}</h2>
      <p class="gc-term"><span class="lim${fest ? '' : ' al'}">${fest ? 'LIMITED' : 'STANDARD'}</span><span data-term></span><b data-left hidden></b></p>
      <p class="gc-rate">${t('gacha.rateHTML', { pu: t('gacha.pickup'), p: pct(R.each), q: pct(R.eachTenth) })}${R.extra ? `<span>${t('gacha.puEx', { p: pct(R.extra.rate) })}</span>` : ''}</p>
      <q class="gc-qt"></q>
      <div class="gc-tk ${K.id}"><img src="${K.img}" alt="" decoding="async"><div><b>${esc(K.name)}<span data-tkn></span><s>/ ${g.pity}</s></b><i></i><small data-tks></small></div><button type="button" data-act="pity">${t('gacha.shop')}</button></div>
    </div>
  </section>`;
}

export async function mount(el, { params, go }) {
  await loadCSS('portal/gacha.css');   // ★ 2026-12-01 段階5：ガチャの見た目は開くときに読む（起動を軽く）
  el.classList.add('gc');
  let list = gacha.active();
  if (!list.length) list = [gacha.GRAND_DEBUT];
  // 開くガチャ：#/gacha/<id> → 前に見ていたガチャ → いちばん左（期間限定があればそれ）
  let G = [params[0], store.get('gachaSel')].map(gacha.byId).find((g) => g && list.includes(g)) || list[0];
  if (params[0] && params[0] === G.id) store.set('gachaSel', G.id);

  el.innerHTML = `<div class="gc-pages"></div>
    <header class="gc-top"><h1>GACHA</h1><div class="gc-mny">
      <button type="button" class="x-pill" data-act="wallet" data-earn="gem" aria-label="${t('cur.gem')}"><i class="x-cur gem"></i><span data-v="gem" data-num></span></button>
      <button type="button" class="x-pill" data-act="wallet" data-tk><i class="x-cur ticket"></i><span data-v="ticket" data-num></span></button></div></header>
    <nav class="gc-gt" role="tablist" aria-label="${t('gacha.list')}"></nav>
    <div class="gc-btns">
      <button type="button" class="gc-pull one" data-act="pull" data-n="1"><b>${t('gacha.one')}</b><small data-v="c1"></small></button>
      <button type="button" class="gc-pull ten" data-act="pull" data-n="10"><i class="gc-sh"></i><em data-v="tenth"></em><b>${t('gacha.ten')}</b><small data-v="c10"></small></button>
    </div>
    <nav class="gc-links">
      <button type="button" data-act="rates">${t('gacha.rates')}</button>
      <button type="button" data-act="pity">${t('gacha.pity')}</button>
      <button type="button" data-act="log">${t('gacha.log')}</button>
    </nav>`;

  const v = (k) => el.querySelector(`[data-v="${k}"]`);
  const pagesEl = el.querySelector('.gc-pages');
  const gtEl = el.querySelector('.gc-gt');
  const ac = new AbortController();   // 画面を閉じたら、window に付けた listener を全部外す
  let pgs = [];       // ガチャの面（list と同じ並び）
  let cur = -1;       // いま見ている面
  let ready = false;  // 最初の表示が終わった（それからは、見ているガチャを URL に）
  let busy = false;   // ひいているあいだ
  let drifts = [];

  // 下のタブ（iPhone・iPad 縦）：上のふちをロゴの輪と同じ色の線に
  const tabbar = document.getElementById('tabbar');
  tabbar?.classList.add('gc-tb');

  const costHTML = (n) => {
    const c = gacha.cost(n, G);
    const parts = [];
    for (const [k, m] of Object.entries(c.tk)) parts.push(`<i class="x-cur ${wallet.cls(k)}"></i>${m}`);
    if (c.gems) parts.push(`<i class="x-cur gem"></i>${c.gems}`);
    return parts.join(' ＋ ');
  };
  /** 上のお金・ひくボタンの値段・10回目の札（見ているガチャ・お財布が変わったとき） */
  function paintBtns() {
    const w = wallet.get();
    // ★ 2026-12-21 上のチケットは、見ているガチャで使う種類（期間限定＝限定・いつでも＝恒常）
    const tk = gacha.payKinds(G)[0], tb = el.querySelector('[data-tk]');
    if (tb.dataset.earn !== tk) { tb.dataset.earn = tk; tb.setAttribute('aria-label', t('cur.' + tk)); tb.firstElementChild.className = 'x-cur ' + wallet.cls(tk); }
    for (const k of ['gem', 'ticket']) if (!v(k).dataset.hold) v(k).textContent = fmt(w[k === 'gem' ? k : tk]); // 入手の演出中は描きなおさない
    v('c1').innerHTML = costHTML(1);
    v('c10').innerHTML = costHTML(10);
    v('tenth').textContent = t('gacha.tenBadge', { p: Math.round((G.tenthRate + gacha.extraOf(G).rate) * 100) });
  }
  /** それぞれの面の期間・残り・天井のチケット（ゴールド＝期間限定・シルバー＝GRAND DEBUT） */
  function paintPages() {
    pgs.forEach((pg, i) => {
      const g = list[i], K = gacha.TICKETS[gacha.ticketOf(g)], o = gacha.tickets(K.id);
      pg.querySelector('[data-term]').textContent = g.kind === 'fest' ? t('gacha.until', { t: untilStr(gacha.lastMinute(g)) }) : t('gacha.anytime');
      const lf = pg.querySelector('[data-left]');
      lf.hidden = g.kind !== 'fest';
      if (!lf.hidden) lf.textContent = t('gacha.left', { t: leftOf(g) });
      pg.querySelector('[data-tkn]').textContent = fmt(o);
      pg.querySelector('.gc-tk i').style.setProperty('--p', Math.min(100, (o / g.pity) * 100) + '%');
      pg.querySelector('[data-tks]').textContent = o >= g.pity ? t('gacha.pityReady') : t('gacha.toPityLong', { n: g.pity - o });
      pg.querySelector('.gc-tk').classList.toggle('full', o >= g.pity);
    });
  }
  /** 顔の札（持っている・凸が変わったとき。選んでいる子と列の位置はそのまま） */
  let faceSig = '';
  function paintFaces() {
    const s = list.map((g) => pus(g).map((id) => chara.copies(id)).join()).join('|');
    if (s === faceSig) return;
    faceSig = s;
    pgs.forEach((pg, i) => {
      const row = pg.querySelector('.gc-faces'), sl = row.scrollLeft, k = +pg.dataset.i || 0;
      row.innerHTML = pus(list[i]).map((id, j) => faceHTML(list[i], id, j, j === k)).join('');
      row.scrollLeft = sl;
    });
  }

  const load = (im) => { if (im && !im.getAttribute('src') && im.dataset.src) im.src = im.dataset.src; };
  /** 面の絵を読む（見ている面＝全部の板か、いまの子と次の子／となりの面＝いまの子だけ） */
  function wake(pg, full) {
    const i = +pg.dataset.i || 0;
    if (SPLIT.matches) {
      const pn = pg.querySelectorAll('.gc-pn img');
      if (full) pn.forEach(load); else load(pn[i]);
    } else {
      const ims = pg.querySelectorAll('.gc-art img');
      load(ims[i]);
      if (full && ims.length > 1) load(ims[(i + 1) % ims.length]);
    }
  }
  /** その子の絵に（iPhone＝絵が入れかわる／PC＝その子の板が広がる）。user＝押した（9 秒は自動で次へ送らない） */
  function sel(pg, i, user) {
    const g = gacha.byId(pg.dataset.g), id = pus(g)[i], c = chara.byId(id);
    if (!c) return;
    pg.dataset.i = i;
    if (pgs[cur] === pg) wake(pg, true);
    pg.querySelectorAll('.gc-art img').forEach((im, k) => im.classList.toggle('on', k === i));
    pg.querySelectorAll('.gc-pn').forEach((b, k) => b.classList.toggle('on', k === i));
    const fs = pg.querySelectorAll('.gc-fc');
    fs.forEach((b, k) => b.classList.toggle('on', k === i));
    pg.querySelector('.gc-vname').innerHTML = `${esc(cap(c.en))}${c.ver ? `<small>${esc(c.ver)}</small>` : ''}`;
    pg.querySelector('.gc-qt').innerHTML = `${esc(lines(id)[0] || PROF[id] || '')}<small>${esc(c.en)}${c.ver ? ' · ' + esc(c.ver.toUpperCase()) : ''}</small>`;
    if (user) pg.dataset.hold = performance.now();
    // 顔の列：選んだ子が見えるように、その列だけを横に送る（広がる札の幅が決まってから）
    const row = pg.querySelector('.gc-faces'), f = fs[i];
    if (row && f) setTimeout(() => {
      if (row.scrollWidth <= row.clientWidth + 2) return;
      const x = f.offsetLeft, w = f.offsetWidth;
      if (x < row.scrollLeft + 4) row.scrollTo({ left: x - 8, behavior: 'smooth' });
      else if (x + w > row.scrollLeft + row.clientWidth - 4) row.scrollTo({ left: x + w - row.clientWidth + 8, behavior: 'smooth' });
    }, 330);
  }

  /** 見ている面が変わった */
  function show(k) {
    cur = k;
    G = list[k];
    el.dataset.kind = G.kind;
    gtEl.querySelectorAll('.gc-tab').forEach((b, i) => { b.classList.toggle('on', i === k); b.setAttribute('aria-selected', String(i === k)); });
    pgs.forEach((pg, i) => { if (Math.abs(i - k) <= 1) wake(pg, i === k); });
    paintBtns();
    if (ready) {
      store.set('gachaSel', G.id);
      history.replaceState(null, '', '#/gacha/' + G.id);   // 履歴を増やさずに、いま見ているガチャを URL に
    }
  }

  // ---- 横にすべらせて、ガチャを切りかえる（動いているあいだだけ requestAnimationFrame。省電力・動きを減らすでは、すぐ切りかえる）
  let p = 0, vel = 0, goal = 0, drag = null, raf = 0, moved = 0, lastT = 0, acc = 0;
  const clamp = (x) => Math.max(0, Math.min(pgs.length - 1, x));
  function place() {
    const W = pagesEl.clientWidth || innerWidth;
    pgs.forEach((pg, i) => {
      const d = i - p;
      pg.style.transform = `translate3d(${(d * 100).toFixed(3)}%,0,0)`;
      pg.style.visibility = Math.abs(d) < 1 ? 'visible' : 'hidden';
      pg.style.setProperty('--s', (-d * W * 0.4).toFixed(1) + 'px');
    });
    const k = clamp(Math.round(p));
    if (k !== cur) show(k);
  }
  // ばねは 60 コマ／秒で1歩ずつ（120Hz の画面でも、コマが落ちた端末でも、同じ速さで止まる）
  function step(now) {
    raf = 0;
    acc = Math.min(acc + (now - (lastT || now - 16.7)), 140);
    lastT = now;
    if (!drag) {
      for (; acc >= 16.6; acc -= 16.6) {
        vel += (goal - p) * 0.085;
        vel *= 0.74;
        p += vel;
      }
      if (Math.abs(goal - p) < 0.0006 && Math.abs(vel) < 0.0006) { p = goal; vel = 0; place(); return; }
    } else acc = 0;
    place();
    raf = requestAnimationFrame(step);
  }
  const kick = () => { if (!raf) { lastT = 0; acc = 0; raf = requestAnimationFrame(step); } };
  const goTo = (i) => {
    if (busy) return;
    goal = clamp(i);
    if (power.shortFx()) { p = goal; vel = 0; place(); } else kick();
  };
  const sig = { signal: ac.signal };
  pagesEl.addEventListener('pointerdown', (e) => {
    moved = 0;   // ★ 顔の列を押したときも数えなおす（前にすべらせたぶんが残っていると、次の「押した」が捨てられる）
    if (e.button || busy || pgs.length < 2 || e.target.closest('.gc-faces')) return;
    drag = { x: e.clientX, y: e.clientY, p, on: false, lx: e.clientX, lt: performance.now(), vx: 0 };
  }, sig);
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { drag.on = true; kick(); }
      else if (Math.abs(dy) > 12) { drag = null; return; }
      else return;
    }
    const now = performance.now();
    drag.vx = (e.clientX - drag.lx) / Math.max(1, now - drag.lt);
    drag.lx = e.clientX;
    drag.lt = now;
    moved = Math.abs(dx);
    let q = drag.p - dx / (pagesEl.clientWidth || innerWidth);
    if (q < 0) q *= 0.35;   // はしは少しだけ引っぱれる
    if (q > pgs.length - 1) q = pgs.length - 1 + (q - pgs.length + 1) * 0.35;
    p = q;
  }, { passive: true, signal: ac.signal });
  const up = () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (!d.on) return;
    let g = clamp(Math.round(p - d.vx * 0.35));   // さっとはらうと、少しでも次へ
    if (Math.abs(g - Math.round(d.p)) > 1) g = clamp(Math.round(d.p) + Math.sign(g - d.p));
    goal = g;
    if (power.shortFx()) { p = goal; vel = 0; place(); } else kick();
  };
  addEventListener('pointerup', up, sig);
  addEventListener('pointercancel', up, sig);
  // すべらせたあとの「押した」は捨てる
  pagesEl.addEventListener('click', (e) => { if (moved > 8) { e.stopPropagation(); e.preventDefault(); moved = 0; } }, { capture: true, signal: ac.signal });
  let wl = 0;
  pagesEl.addEventListener('wheel', (e) => {
    if (pgs.length < 2 || e.target.closest('.gc-faces')) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const now = performance.now();
    if (Math.abs(d) < 12 || now - wl < 420) return;
    wl = now;
    goTo(Math.round(goal) + Math.sign(d));
  }, { passive: true, signal: ac.signal });
  addEventListener('keydown', (e) => {
    if ((e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (document.querySelector('.x-sheet.show, .gx') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
    goTo(Math.round(goal) + (e.key === 'ArrowRight' ? 1 : -1));
  }, sig);
  addEventListener('resize', () => place(), sig);

  /** 面を作る（開いたとき・期間限定のガチャが始まった／終わったとき） */
  function build() {
    drifts.forEach((f) => f());
    pagesEl.innerHTML = list.map(pageHTML).join('');
    pgs = [...pagesEl.querySelectorAll('.gc-pg')];
    gtEl.hidden = list.length < 2;
    gtEl.innerHTML = list.map((g, i) => `<button type="button" class="gc-tab${g.kind === 'fest' ? ' fest' : ''}" role="tab" aria-selected="false" data-act="sel" data-i="${i}"><small>${g.kind === 'fest' ? t('gacha.limited') : t('gacha.std')}</small><b>${esc(g.name.replace(/ GACHA$/, ''))}</b></button>`).join('');
    faceSig = '';
    cur = -1;
    drifts = pgs.map((pg, i) => {
      sel(pg, 0);
      const on = () => cur === i;
      const n = SPLIT.matches ? 1.8 : 1;
      return drift(pg.querySelector('.gc-fx'), list[i].fx === 'snow' ? { kind: 'snow', n: Math.round(34 * n), on } : { kind: 'petal', n: Math.round(10 * n), colors: PINK, on });
    });
    paintFaces();
    paintPages();
  }
  /** 一覧が変わっていたら作りなおす（見ていたガチャがあれば、そのまま） */
  function relist() {
    let now = gacha.active();
    if (!now.length) now = [gacha.GRAND_DEBUT];
    if (now.map((g) => g.id).join() === list.map((g) => g.id).join()) return false;
    const keep = G;
    list = now;
    build();
    p = goal = Math.max(0, list.indexOf(keep));
    vel = 0;
    place();
    return true;
  }

  build();
  p = goal = Math.max(0, list.indexOf(G));
  place();
  ready = true;

  // 4.2 秒ごとに次の子へ（見えていない・さわってから 9 秒・3 分さわっていない・省電力・動きを減らす・ひいているあいだは送らない）
  const rot = setInterval(() => {
    const pg = pgs[cur];
    if (!pg || busy || drag || document.hidden || power.shortFx() || power.idleMs() > 180e3) return;
    if (performance.now() - (+pg.dataset.hold || 0) < 9000) return;
    const n = pg.querySelectorAll('.gc-fc').length;
    if (n > 1) sel(pg, ((+pg.dataset.i || 0) + 1) % n);
  }, 4200);
  // 期間の終わり（フェスが 0:00 に終わる）を、開いたままでも反映する
  const tick = setInterval(() => { if (!document.hidden && !busy && !relist()) paintPages(); }, 30e3);
  const onSplit = () => { pgs.forEach((pg, i) => { if (Math.abs(i - cur) <= 1) wake(pg, i === cur); }); place(); };
  SPLIT.addEventListener('change', onSplit);

  /** そのガチャがまだひけるか（終わっていたら一覧を作りなおして知らせる） */
  const stillOpen = (g) => {
    if (gacha.isOpen(g)) return true;
    toast(t('gacha.ended', { name: g.name }));
    relist();
    return false;
  };

  const acts = {
    wallet(need) { import('./wallet-sheet.js').then((m) => m.openWallet({ need: typeof need === 'number' ? need : 0 })); },   // need＝足りないジェムの数（その数を選んだ状態で開く）
    sel(b) { goTo(+b.dataset.i); },
    /** 顔・ななめの板：ほかの子なら、その子の絵に／選んでいる子なら、くわしく */
    pick(b) {
      const pg = b.closest('.gc-pg');
      if (!pg) return;
      const i = +b.dataset.i;
      if (i === (+pg.dataset.i || 0)) acts.peek(pus(gacha.byId(pg.dataset.g))[i]);
      else sel(pg, i, true);
    },
    async pull(b) {
      const g = G;   // ★ 確かめているあいだに面が変わっても、押したときのガチャをひく
      if (busy || !stillOpen(g)) return;
      const n = +b.dataset.n;
      const short = gacha.shortBy(n, g);
      if (short > 0) {
        if (await ask({ title: t('gacha.short', { n: short }), text: t('wallet.exchangeLead'), ok: t('gacha.toExchange') })) acts.wallet(short);
        return;
      }
      g3.unlock();   // ★ 2026-12-22 演出の音（押したその場でないと、音を出せるようにならない）
      const c = gacha.cost(n, g);
      const pay = [...Object.entries(c.tk).map(([k, m]) => t('gacha.payTicket', { k: t('cur.' + k), n: m })), c.gems ? t('gacha.payGem', { n: c.gems }) : ''].filter(Boolean).join(' ＋ ');
      busy = true;   // 確かめの板のあいだも、面を動かさない
      try {
        if (!(await ask({ title: t('gacha.confirmT', { n }), text: `${esc(g.name)}<br>${esc(pay)}`, ok: n === 1 ? t('gacha.one') : t('gacha.ten') }))) return;
        if (!gacha.isOpen(g)) { toast(t('gacha.ended', { name: g.name })); return; }
        const res = gacha.pull(n, g);
        if (!res) { toast(t('gacha.short', { n: gacha.shortBy(n, g) })); return; }
        await showResult(res);
      } finally {
        busy = false;
        g3.rest();
        relist();
      }
    },
    /** ピックアップの子をくわしく：絵を大きく・属性・持っているか・凸。図鑑へ／ロビーで会う */
    peek(x) {
      const c = chara.byId(typeof x === 'string' ? x : x?.dataset?.id);
      if (!c) return;
      const own = chara.owned(c.id), max = chara.isMax(c.id);
      const pipsH = `<span class="x-pips">${Array.from({ length: chara.MAX_AWK }, (_, i) => `<i class="${i < chara.awk(c.id) ? 'on' : ''}"></i>`).join('')}</span>`;
      const s = openSheet({
        title: c.name,
        body: `<div class="gc-pv ${c.el}">
            <div class="gc-pva${own ? '' : ' no'}${max ? ' p-mx x-fx' : ''}"><img src="${chara.art(c.id, 'banner-940')}" alt="${esc(c.name)}"></div>
            <div class="gc-pvi"><small>${t('chara.no', { n: c.no })}　${c.en}</small><b>${esc(c.name)}</b>
              <div class="row"><span class="x-chip x-el ${c.el}">${chara.ELEMENTS[c.el].en}</span><span class="x-chip">${chara.ELEMENTS[c.el].ja}</span>${own ? pipsH : ''}<span class="x-chip">${max ? t('chara.max') : own ? (chara.awk(c.id) ? t('gacha.puOwn', { n: chara.awk(c.id) }) : t('gacha.puHave')) : t('chara.notOwned')}</span></div>
              ${PROF[c.id] ? `<p>${esc(PROF[c.id])}</p>` : ''}
              <p class="gc-pvn">${own ? (max ? t('gacha.puMaxNote') : t('gacha.puToMax', { n: chara.MAX_COPIES - chara.copies(c.id) })) : t('gacha.puNotNote')}</p></div>
          </div>`,
        actions: [{ label: t('gacha.puDex'), value: 'dex' }, ...(own ? [{ label: t('chara.lobby'), kind: 'primary', value: 'lobby' }] : [])],
      });
      s.closed.then((r) => { if (r === 'dex') go('chara/' + c.id); else if (r === 'lobby') go('lobby/' + c.id); });
    },
    rates() {
      const R = gacha.rates(G);
      const K = gacha.TICKETS[gacha.ticketOf(G)];
      const fest = G.kind === 'fest';
      const who = (id, p1, q1) => { const c = chara.byId(id); return c ? `<tr><td><span class="who"><img src="${chara.art(id, 'face-96')}" alt="">${esc(c.name)}</span></td><td class="r">${pct(p1)}</td><td class="r">${pct(q1)}</td></tr>` : ''; };
      const head = (s) => `<tr class="hd"><td colspan="3">${s}</td></tr>`;
      const X = R.extra;   // ★ 2026-12-09 期間限定のガチャの恒常キャラ
      const rows = (X ? head(t('gacha.pickup')) : '') + G.chars.map((id) => who(id, R.each, R.eachTenth)).join('')
        + (X ? head(t('gacha.exRow', { p: pct(X.rate) })) + X.chars.map((id) => who(id, X.each, X.each)).join('') : '')
        + head(t('gacha.itHead'))
        + R.gems.map((x) => `<tr><td><span class="who"><img src="assets/ui/gem-64.webp" alt="" style="border-radius:0">${t('gacha.gemRow', { n: x.n })}</span></td><td class="r">${pct(x.p)}</td><td class="r">${pct(x.p)}</td></tr>`).join('')   // ★ 2026-12-02
        + R.items.map((x) => `<tr><td><span class="who"><img src="${wallet.ICON[x.k]}" alt="" style="border-radius:0">${t('gacha.itRow', { name: t('cur.' + x.k), n: x.n })}</span></td><td class="r">${pct(x.p)}</td><td class="r">${pct(x.q)}</td></tr>`).join('');   // ★ 2026-12-21
      openSheet({
        title: `${t('gacha.rates')}（${esc(G.name)}）`,
        body: `<p style="margin:0 0 8px;font-size:13px;color:var(--text-2)">${X ? t('gacha.ratesLeadX', { n: G.chars.length, m: X.chars.length, p: pct(X.rate) }) : t('gacha.ratesLead', { n: G.chars.length })}${G.kind === 'fest' ? t('gacha.ratesFest', { t: untilStr(gacha.lastMinute(G)) }) : ''}</p>
          <table class="gc-tbl"><tr><th></th><th class="r">ふつう</th><th class="r">10連の10回目</th></tr>${rows}</table>
          <p style="margin:12px 0 4px;font-size:12.5px;color:var(--text-3);line-height:1.7">${t('gacha.tkNote', { name: K.name, n: G.pity, who: t(fest ? 'gacha.tkWhoFest' : 'gacha.tkWhoAlways'), keep: t(fest ? 'gacha.tkKeepFest' : 'gacha.tkKeepAlways') })}<br>・最初の10連は、${esc(chara.byId(gacha.FIRST_CHAR)?.name || '')} がかならず出ます（10回目）。<br>・完凸（${chara.MAX_COPIES}人目）のあとに出たキャラは、限界突破の星1個に変わります（全員が完凸のときは、ジェム ${G.overGem}個）。</p>`,
      });
    },
    /** チケットの交換はショップで（★ 2026-12-09 ご指定）。このガチャのチケットの面をひらく */
    pity() { go('shop/' + gacha.ticketOf(G)); },
    log() {
      const L = gacha.log();
      const li = (r) => (r.type === 'char'
        ? `<li><img src="${chara.art(r.id, 'face-96')}" alt=""><span>${esc(chara.byId(r.id)?.name || r.id)}${r.pity ? '（天井）' : ''}　${r.over ? gacha.overText(r) : r.max ? t('gacha.max') : r.isNew ? t('gacha.new') : t('gacha.awk', { n: r.awk })}${r.g && gacha.byId(r.g)?.kind === 'fest' ? `<small>${esc(gacha.byId(r.g).name)}</small>` : ''}</span><time>${when(r.at)}</time></li>`
        : `<li><i class="x-cur xeva"></i><span>${t('gacha.itemXeva', { n: fmt(r.n) })}</span><time>${when(r.at)}</time></li>`);
      openSheet({ title: t('gacha.log'), body: L.length ? `<ul class="gc-log">${L.map(li).join('')}</ul>` : emptyHTML('log', t('gacha.logEmpty')) });   // ★ 2026-12-01 段階5：空のときはメインの子のひとこと
    },
  };

  const offs = [
    g3.use(),   // ★ 2026-12-22 3Dの演出を、裏で用意しておく
    wallet.on(paintBtns),
    chara.onChange(paintFaces),
    gacha.onTickets(paintPages),
    bindActs(el, acts),
  ];
  return () => {
    ac.abort();
    cancelAnimationFrame(raf);
    clearInterval(rot);
    clearInterval(tick);
    drifts.forEach((f) => f());
    SPLIT.removeEventListener('change', onSplit);
    tabbar?.classList.remove('gc-tb');
    offs.forEach((f) => f());
  };
}

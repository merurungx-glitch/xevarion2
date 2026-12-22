// XEVARION II — ショップ（#/shop・#/shop/gold・#/shop/silver）
// ★ 2026-12-09 ご指定「ショップがメニューにあると分かりづらいのでホームに置いてください」：ホームの「ショップ」から開く1つの画面に（前はメニューの「お財布」の板の中）
// ・チケット交換所：ガチャの天井のゴールドチケット（期間限定のガチャ）／シルバーチケット（GRAND DEBUT GACHA）100枚で、
//   そのチケットがもらえるガチャのピックアップの子1人と交換（決まりは core/gacha.js の TICKETS・exchangeList・exchangePity）
// ・今日のガチャチケット（1日1枚・800 XEVA＝core/daily.js）・両替（XEVA → ジェム＝お財布の板 wallet-sheet.js）
// ・前のオービットが残っている人だけ：オービットの引きかえ（1個＝1枚・ゴールドかシルバーを選ぶ）
import { t, addWords } from '../core/i18n.js';
import * as router from '../core/router.js';
import * as store from '../core/store.js';
import * as gacha from '../core/gacha.js';
import * as wallet from '../core/wallet.js';
import * as daily from '../core/daily.js';
import * as chara from '../core/chara.js';
import * as level from '../core/level.js';
import { ico } from '../ui/icons.js';
import { fmt, esc, bindActs, loadCSS } from '../ui/dom.js';
import { openSheet, ask } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { decoHTML } from './shell.js';
import { buyAsk } from './buy-ask.js';
import { ROUTES } from './routes.js';

addWords({
  'shop.ex': 'チケット交換所',
  'shop.from.gold': '期間限定ガチャ',
  'shop.from.silver': 'GRAND DEBUT GACHA',
  'shop.n': '{n}<small>/ {max}枚</small>',
  'shop.lead.gold': '<b>{g}</b>を1回ひくごとに1枚もらえます。{max}枚で、ピックアップの子1人と交換できます（期間限定ガチャ全部で共通・なくなりません）。',
  'shop.lead.none': 'いまは期間限定ガチャを開催していません。ゴールドチケットはなくならないので、次の期間限定ガチャで使えます。',
  'shop.lead.silver': '<b>GRAND DEBUT GACHA</b> を1回ひくごとに1枚もらえます。{max}枚で、好きな子1人と交換できます（なくなりません）。',
  'shop.until': '{t} まで',
  'shop.get': '{n}枚で交換',
  'shop.short': 'あと {n}枚',
  'shop.maxed': '完凸ずみ',
  'shop.toGacha': 'ガチャへ',
  'shop.day': '今日の商品',
  'shop.dt': '今日のガチャチケット',
  'shop.dtUse.ticket': '期間限定のガチャ用',
  'shop.dtUse.ticketS': 'いつでもあるガチャ用',
  'shop.dtHave': '1日1枚・所持 {n}枚',
  'shop.dtBuy': '{n} XEVA',
  'shop.dtDone': '今日は買いました',
  'shop.dtGot': '購入ずみ',
  'shop.dtOk': '{k}を1枚買いました',
  'shop.xShort': 'XEVA が足りません',
  'shop.ls': '育成素材',
  'shop.lv0': 'クリスタルの小袋', 'shop.lv1': 'クリスタルの木箱', 'shop.lv2': '育成の青い宝箱', 'shop.lv3': '突破の赤い宝箱', 'shop.lv4': '育成の金の宝箱', 'shop.lv5': '虹の大宝箱',   // ★ 2026-12-22 6種類に
  'shop.lvNote.d': '今日 {n} / {m}', 'shop.lvNote.w': '今週 {n} / {m}', 'shop.lvNote.m': '今月 {n} / {m}',
  'shop.lvOff': '{n}%<br>お得', 'shop.lvLead': '高いパックほどお得です。「お得」は、クリスタル {a}・書 {b}・かけら {c} XEVA で計算した合計とくらべた数字です。',
  'shop.lvOk': '{n} を受け取りました',
  'shop.lvEnd': 'このセットは、もう買いました',
  'shop.fuT': '限界突破の星',
  'shop.fuA': '限界突破の星をつくりますか？',
  'shop.fuN': 'かけら {m}つで 1個・持っている星 {h}個',
  'shop.fuGo': '合成する',
  'shop.fuOk': '限界突破の星が {n}個 できました！',
  'shop.fuQ': 'かけら {a}個が、限界突破の星 {n}個になります。',
  'shop.change': '両替',
  'shop.chT': 'XEVA をジェムに',
  'shop.chNote': '{r} XEVA → ジェム 1',
  'shop.chMax': 'いまは最大 {n} 個',
  'shop.chNone': 'あと {n} XEVA でジェム 1',
  'shop.chGo': '両替する',
  'shop.orb': 'オービットの引きかえ',
  'shop.orbNote': 'これまでのオービットは、1個＝1枚で、ゴールドかシルバーのチケットに引きかえられます。',
  'shop.orbN': 'のこり {n}個',
  'shop.orbGo': '引きかえる',
  'shop.orbPick': 'どちらのチケットにしますか？',
  'shop.orbHow': '引きかえる数',
  'shop.orbSum': 'オービット {n}個 → {name} {n}枚',
  'shop.orbWarn': 'あとからオービットにもどしたり、もう一方のチケットに変えたりはできません。',
  'shop.orbOk': '{name}を {n}枚受け取りました',
  'shop.cfT': 'この子と交換しますか？',
  'shop.cfNew': 'はじめての仲間になります',
  'shop.cfAwk': '{a} → {b} になります',
  'shop.cfFrom': '{g}',
  'shop.cfGo': '{n}枚で交換する',
  'shop.cfShort': '{name}があと {n}枚たりません。',
  'shop.cfMax': 'この子はもう完凸しています。',
  'shop.awk0': '0凸',
  'shop.fail': '交換できませんでした',
});

store.define('shopTk', { scope: 'device', def: '' });   // 最後に見ていたチケットの面（この端末だけ）

const KINDS = ['gold', 'silver'];
const awkName = (n) => (n >= chara.MAX_AWK ? t('chara.max') : n > 0 ? t('chara.awk', { n }) : t('shop.awk0'));

export async function mount(el, { params, go }) {
  await Promise.all([loadCSS('portal/shop.css'), loadCSS('portal/wallet.css')]);
  el.classList.add('sp');
  const from = router.currentName();   // どこから来たか（もどる先）
  const back = () => { if (ROUTES[from]?.tab && from !== 'shop') history.back(); else go('home', { replace: true }); };
  let k = [params[0], store.get('shopTk')].find((x) => KINDS.includes(x)) || (gacha.exchangeList('gold').length ? 'gold' : 'silver');

  const pill = (key) => `<button type="button" class="x-pill" data-act="wallet" data-earn="${key}" aria-label="${t('cur.' + key)}"><i class="x-cur ${wallet.cls(key)}"></i><span data-v="${key}" data-num></span></button>`;
  el.innerHTML = `${decoHTML()}
    <header class="sp-top"><button type="button" class="sp-back" data-act="back" aria-label="${t('btn.back')}">${ico('back')}</button><h1>${t('tab.shop')}<small>SHOP</small></h1>
      <div class="sp-pills">${['xeva', 'gem', 'ticket', 'ticketS'].map(pill).join('')}</div></header>
    <div class="p-body x-scroll"><div class="sp-body">
      <section class="sp-ex">
        <h2 class="sp-h">${t('shop.ex')}<small>EXCHANGE</small></h2>
        <div class="sp-tk" role="tablist">${KINDS.map((x) => `<button type="button" class="sp-t ${x}" role="tab" data-act="tk" data-k="${x}">
          <i class="ray"></i><img src="${gacha.TICKETS[x].big}" alt=""><span class="tx"><em>${t('shop.from.' + x)}</em><b>${gacha.TICKETS[x].name}</b><strong></strong></span><span class="m"><i></i></span></button>`).join('')}</div>
        <div class="sp-pn"><p class="sp-lead"></p><div class="sp-cs"></div></div>
      </section>
      <div class="sp-col">
        <section class="sp-orb" hidden></section>
        <section><h2 class="sp-h">${t('shop.day')}<small>DAILY</small></h2><div class="sp-dts">${daily.DT_KINDS.map((x) => `<div class="sp-it dt ${x}" data-k="${x}"></div>`).join('')}</div></section>
        <section><h2 class="sp-h">${t('shop.ls')}<small>TRAINING</small></h2><div class="sp-pks">${daily.LV_SETS.map((x, i) => `<div class="sp-pk p${i + 1}" data-i="${i}"></div>`).join('')}</div><p class="sp-pkn">${t('shop.lvLead', { a: daily.UNIT.lvup, b: daily.UNIT.skup, c: fmt(daily.UNIT.limsh) })}</p><div class="sp-it fu"></div></section>
        <section><h2 class="sp-h">${t('shop.change')}<small>CHANGE</small></h2><div class="sp-it ch"></div></section>
      </div>
    </div></div>`;
  const q = (s) => el.querySelector(s);

  let csSig = '';
  function paintTickets() {
    for (const b of el.querySelectorAll('.sp-t')) {
      const x = b.dataset.k, n = gacha.tickets(x), max = gacha.GRAND_DEBUT.pity;
      b.classList.toggle('on', x === k);
      b.classList.toggle('full', n >= max);
      b.setAttribute('aria-selected', x === k);
      b.querySelector('strong').innerHTML = t('shop.n', { n: fmt(n), max });
      b.querySelector('.m i').style.width = Math.min(100, (n / max) * 100) + '%';
    }
    const list = gacha.exchangeList(k);
    const have = gacha.tickets(k);
    const sig = k + ':' + have + ':' + list.map((x) => x.id + chara.copies(x.id)).join();
    if (sig === csSig) return;
    csSig = sig;
    q('.sp-pn').className = 'sp-pn ' + k;
    const gs = [...new Set(list.map((x) => x.g))];
    const max = gacha.GRAND_DEBUT.pity;
    q('.sp-lead').innerHTML = k === 'silver' ? t('shop.lead.silver', { max })
      : gs.length ? t('shop.lead.gold', { g: gs.map((g) => `${esc(g.name)}（${esc(t('shop.until', { t: gacha.untilStr(gacha.lastMinute(g)) }))}）`).join('・'), max }) : t('shop.lead.none');
    // 新しく加わった子が先（ガチャのピックアップと同じ並び）
    q('.sp-cs').className = 'sp-cs' + (list.length <= 3 ? ' few' : '');
    q('.sp-cs').innerHTML = [...list].reverse().map(({ id, g }) => {
      const c = chara.byId(id);
      if (!c) return '';
      const mx = chara.isMax(id), own = chara.owned(id), left = g.pity - have;
      const nm = c.base ? chara.byId(c.base)?.name || c.name : c.name;
      return `<button type="button" class="sp-c ${c.el}${own ? ' own' : ''}${mx ? ' mx' : ''}${!mx && left <= 0 ? ' ok' : ''}" data-act="ex" data-id="${id}" data-g="${g.id}">
        <span class="a"><img class="x-sk" src="${chara.art(id, 'banner-470')}" alt="" loading="lazy" decoding="async"><i class="st">${mx ? t('chara.max') : own ? awkName(chara.awk(id)) : t('chara.notOwned')}</i>${gacha.isNew(id, g) ? '<em>NEW</em>' : ''}
        <span class="nm"><b>${esc(nm)}</b>${c.ver ? `<small>${esc(c.ver)}</small>` : ''}</span></span>
        <span class="bt">${mx ? t('shop.maxed') : left > 0 ? t('shop.short', { n: left }) : t('shop.get', { n: g.pity })}</span></button>`;
    }).join('') || `<button type="button" class="x-btn secondary" data-act="gacha">${t('shop.toGacha')}</button>`;
  }
  function paintSide() {
    const w = wallet.get();
    for (const key of ['xeva', 'gem', 'ticket', 'ticketS']) { const e = q(`[data-v="${key}"]`); if (!e.dataset.hold) e.textContent = fmt(w[key]); }
    // ★ 2026-12-21 今日のチケット：限定と恒常（どちらも1日1枚）
    for (const e of el.querySelectorAll('.sp-it.dt')) {
      const x = e.dataset.k, dt = daily.dailyTicket(x);
      e.innerHTML = `<img src="${wallet.ICON[x].replace('-128', '-360')}" alt=""><div><b>${t('cur.' + x)}</b><small>${t('shop.dtUse.' + x)}</small><small>${t('shop.dtHave', { n: fmt(w[x]) })}</small></div>
      <button type="button" class="x-btn ${dt.bought ? 'secondary' : 'primary'}" data-act="buy" data-k="${x}" ${dt.bought || w.xeva < dt.price ? 'disabled' : ''}>${dt.bought ? `${ico('check')}${t('shop.dtGot')}` : `<i class="x-cur xeva"></i>${t('shop.dtBuy', { n: fmt(dt.price) })}`}</button>`;
    }
    el.querySelectorAll('.sp-pk').forEach((e) => {   // ★ 2026-12-19 育成素材セット → 12-22 箱の絵つきのカード6つに
      const i = +e.dataset.i, lv = daily.lvSet(i), end = lv.got >= lv.max;
      const off = daily.offOf(lv);
      e.classList.toggle('end', end);
      e.innerHTML = `${off >= 5 ? `<em class="of">${t('shop.lvOff', { n: off })}</em>` : ''}<img class="bx" src="assets/ui/pack-${i + 1}.webp" alt="" loading="lazy" decoding="async"><b>${t('shop.lv' + i)}</b><small class="c">${Object.entries(lv.items).map(([x, n]) => `<span title="${t('cur.' + x)}"><img src="${wallet.ICON[x]}" alt="${t('cur.' + x)}"><b>×${n}</b></span>`).join('')}</small><small>${t('shop.lvNote.' + lv.per, { n: lv.got, m: lv.max })}</small>
      <button type="button" class="x-btn ${end ? 'secondary' : 'primary'}" data-act="buyLv" data-i="${i}" ${end || w.xeva < lv.price ? 'disabled' : ''}>${end ? `${ico('check')}${t('shop.dtGot')}` : `<i class="x-cur xeva"></i>${t('shop.dtBuy', { n: fmt(lv.price) })}`}</button>`;
    });
    // ★ 2026-12-21 ご指定「かけらを5つ合成するのはショップだけで」
    const fn = Math.floor(w.limsh / level.SHARDS);
    q('.sp-it.fu').innerHTML = `<span class="sw fu"><img src="${wallet.ICON.limsh}" alt="">${ico('next')}<img src="${wallet.ICON.limup}" alt=""></span><div><b>${t('shop.fuT')}</b><small>${t('shop.fuN', { m: level.SHARDS, h: fmt(w.limup) })}</small><span class="pp"><u>${Array.from({ length: level.SHARDS }, (_, i) => `<i class="${i < w.limsh ? 'on' : ''}"></i>`).join('')}</u><em>${fmt(w.limsh)}個</em></span></div>
      <button type="button" class="x-btn ${fn ? 'primary' : 'secondary'}" data-act="fuse" ${fn ? '' : 'disabled'}>${t('shop.fuGo')}${fn > 1 ? `<small>×${fn}</small>` : ''}</button>`;
    const gems = Math.floor(w.xeva / wallet.RATE);
    q('.sp-it.ch').innerHTML = `<span class="sw"><i class="x-cur xeva"></i>${ico('next')}<i class="x-cur gem"></i></span><div><b>${t('shop.chT')}</b><small>${t('shop.chNote', { r: wallet.RATE })}</small><small>${gems ? t('shop.chMax', { n: fmt(gems) }) : t('shop.chNone', { n: fmt(wallet.RATE - w.xeva) })}</small></div>
      <button type="button" class="x-btn primary" data-act="wallet" ${gems ? '' : 'disabled'}>${t('shop.chGo')}</button>`;
    const o = gacha.orbit();
    const ob = q('.sp-orb');
    ob.hidden = !o;
    if (o) ob.innerHTML = `<div class="sp-it or"><img src="assets/ui/orbit-128.webp" alt=""><div><b>${t('shop.orb')}</b><small>${t('shop.orbNote')}</small><small class="n">${t('shop.orbN', { n: fmt(o) })}</small></div><button type="button" class="x-btn primary" data-act="orb">${t('shop.orbGo')}</button></div>`;
  }
  const paint = () => { paintTickets(); paintSide(); };
  paint();
  if (params[0] === 'fuse') requestAnimationFrame(() => { const f = q('.sp-it.fu'); f.scrollIntoView({ block: 'center' }); f.animate?.([{ boxShadow: '0 0 0 0 rgba(236,92,106,.9)' }, { boxShadow: '0 0 0 14px rgba(236,92,106,0)' }], { duration: 900, iterations: 2 }); });   // 育成の「ショップで合成」から
  const tick = setInterval(() => { if (!document.hidden) paint(); }, 30e3);   // 期間限定ガチャの終わり・今日のチケットの入れかわり

  /** 前のオービット → チケット：どちらにするか・いくつか */
  function openSwap() {
    const max = gacha.orbit();
    if (!max) return;
    let kk = k, n = max;
    const s = openSheet({
      title: t('shop.orb'),
      body: `<p class="sp-swl">${t('shop.orbPick')}</p>
        <div class="sp-sws">${KINDS.map((x) => `<button type="button" class="${x}" data-kk="${x}"><img src="${gacha.TICKETS[x].big}" alt=""><b>${gacha.TICKETS[x].name}</b><small>${t('shop.from.' + x)}</small></button>`).join('')}</div>
        <p class="sp-swl">${t('shop.orbHow')}</p>
        <div class="wl-row"><button type="button" class="wl-st" data-st="-1">−</button><label class="wl-n"><input data-n type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off"><small>/ ${fmt(max)}</small></label><button type="button" class="wl-st" data-st="1">＋</button></div>
        <input class="wl-rng" type="range" min="1" max="${max}" step="1">
        <p class="sp-swt"></p><p class="mn-note">${t('shop.orbWarn')}</p>`,
      actions: [{ label: t('btn.cancel'), value: false }, { label: t('shop.orbGo'), kind: 'primary', value: true }],
    });
    const $ = (x) => s.el.querySelector(x);
    const inp = $('[data-n]'), rng = $('.wl-rng');
    const fit = (v) => Math.max(1, Math.min(max, Math.floor(+v) || 1));
    const draw = (keep) => {
      s.el.querySelectorAll('[data-kk]').forEach((b) => b.classList.toggle('on', b.dataset.kk === kk));
      if (!keep) inp.value = n;
      rng.value = n;
      rng.style.setProperty('--p', (max > 1 ? ((n - 1) / (max - 1)) * 100 : 100) + '%');
      $('.sp-swt').textContent = t('shop.orbSum', { n: fmt(n), name: gacha.TICKETS[kk].name });
    };
    draw();
    inp.addEventListener('input', () => { const d = inp.value.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/\D/g, ''); if (d) { n = fit(d); draw(true); } });
    inp.addEventListener('blur', () => draw());
    rng.addEventListener('input', () => { n = fit(rng.value); draw(); });
    s.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-kk]');
      if (b) { kk = b.dataset.kk; draw(); }
      const st = e.target.closest('[data-st]');
      if (st) { n = fit(n + +st.dataset.st); draw(); }
    });
    s.closed.then((ok) => {
      if (ok !== true) return;
      const got = gacha.swapOrbit(kk, n);
      if (got) { k = kk; toast(t('shop.orbOk', { name: gacha.TICKETS[kk].name, n: fmt(got) })); }
      csSig = '';
      paint();
    });
  }

  let busy = false;
  const acts = {
    back,
    tk(b) {
      if (b.dataset.k === k) return;
      k = b.dataset.k;
      store.set('shopTk', k);
      history.replaceState(null, '', '#/shop/' + k);
      paintTickets();
      q('.sp-cs').animate?.([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'ease-out' });
    },
    wallet() { import('./wallet-sheet.js').then((m) => m.openWallet({ only: true })); },
    gacha() { go('gacha'); },
    orb: openSwap,
    async buy(b) {
      if (busy || b.disabled) return;
      busy = true;
      b.disabled = true;
      try {
        const x = b.dataset.k;
        if (!(await buyAsk({ img: wallet.ICON[x].replace('-128', '-360'), name: t('shop.dt'), items: { [x]: 1 }, price: daily.dailyTicket(x).price }))) return;
        const r = await daily.buyDailyTicket(x);
        toast(r === 'ok' ? t('shop.dtOk', { k: t('cur.' + x) }) : r === 'done' ? t('shop.dtDone') : t('shop.xShort'));
        if (r === 'ok') {
          const im = q(`.sp-it.dt.${x} img`).getBoundingClientRect();
          import('../ui/earn.js').then((m) => m.earnFly({ [x]: 1 }, { from: { x: im.left + im.width / 2, y: im.top + im.height / 2 } })).catch(() => {});
        }
      } finally { busy = false; paintSide(); }
    },
    async buyLv(b) {
      if (busy || b.disabled) return;
      busy = true;
      b.disabled = true;
      try {
        const i = +b.dataset.i, items = daily.LV_SETS[i].items;
        if (!(await buyAsk({ img: `assets/ui/pack-${i + 1}.webp`, name: t('shop.lv' + i), items, price: daily.lvSet(i).price }))) return;   // ★ 2026-12-22 ご指定
        const r = await daily.buyLvSet(i);
        if (r === 'ok') {
          const im = q(`.sp-pk[data-i="${i}"] img`).getBoundingClientRect();
          import('../ui/earn.js').then((m) => m.earnFly(items, { from: { x: im.left + im.width / 2, y: im.top + im.height / 2 } })).catch(() => {});
        }
        toast(r === 'ok' ? t('shop.lvOk', { n: Object.entries(items).map(([x, n]) => `${t('cur.' + x)} ×${n}`).join('・') }) : r === 'done' ? t('shop.lvEnd') : t('shop.xShort'));
      } finally { busy = false; paintSide(); }
    },
    async fuse(b) {
      if (busy || b.disabled) return;
      busy = true;
      try {
        const n = Math.floor(wallet.get().limsh / level.SHARDS);
        if (!n || !(await ask({ title: t('shop.fuA'), text: t('shop.fuQ', { a: fmt(n * level.SHARDS), n: fmt(n) }), ok: t('shop.fuGo') }))) return;
        const got = level.fuseShards(n);
        if (!got) return;
        const im = q('.sp-it.fu .sw img:last-child').getBoundingClientRect(), x = im.left + im.width / 2, y = im.top + im.height / 2;
        const m = await import('../ui/earn.js');
        m.sparkle(x, y, 26);
        m.earnFly({ limup: got }, { from: { x, y } });
        toast(t('shop.fuOk', { n: got }));
      } catch { /* 見た目だけ */ } finally { busy = false; paintSide(); }
    },
    /** 子を選んだ：大きな絵と、凸がどう変わるか・チケットの残りを見せて確かめる → 交換 → 登場の演出 */
    async ex(b) {
      const c = chara.byId(b.dataset.id), g = gacha.byId(b.dataset.g);
      if (!c || !g || busy) return;
      const K = gacha.TICKETS[gacha.ticketOf(g)];
      const have = gacha.tickets(K.id), mx = chara.isMax(c.id), own = chara.owned(c.id), a = chara.awk(c.id);
      const can = !mx && have >= g.pity;
      const say = mx ? t('shop.cfMax') : !can ? t('shop.cfShort', { name: K.name, n: g.pity - have }) : own ? t('shop.cfAwk', { a: awkName(a), b: awkName(a + 1) }) : t('shop.cfNew');
      const s = openSheet({
        title: can ? t('shop.cfT') : c.name,
        body: `<div class="sp-cf ${c.el}"><div class="a"><img src="${chara.art(c.id, 'banner-940')}" alt="${esc(c.name)}"></div>
          <div class="i"><small>${esc(g.name)}</small><b>${esc(c.name)}</b><span class="x-chip x-el ${c.el}">${chara.ELEMENTS[c.el].en}</span><p>${esc(say)}</p>
          <div class="c"><img src="${K.img}" alt=""><span>${fmt(have)}枚</span>${can ? `${ico('next')}<b>${fmt(have - g.pity)}枚</b>` : ''}</div></div></div>`,
        actions: can ? [{ label: t('btn.cancel'), value: false }, { label: t('shop.cfGo', { n: g.pity }), kind: 'primary', value: true }] : [{ label: t('btn.ok'), kind: 'primary', value: false }],
      });
      if ((await s.closed) !== true || busy) return;
      busy = true;
      try {
        const r = gacha.exchangePity(c.id, g);
        if (!r) { toast(gacha.isOpen(g) ? t('shop.fail') : t('shop.lead.none')); return; }
        const m = await import('./gacha-result.js');
        await m.showResult([r]);
      } finally { busy = false; paint(); }
    },
  };
  const offs = [wallet.on(paintSide), gacha.onTickets(paint), chara.onChange(paintTickets), daily.onChange(paintSide), bindActs(el, acts)];
  return () => { clearInterval(tick); offs.forEach((f) => f()); };
}

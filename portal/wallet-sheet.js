// XEVARION II — お財布（残高と両替・今日のチケット）。★ 2026-12-09 ショップは別の画面になった（portal/shop.js・ホームから）。この板は、上のお金の札やガチャから開く両替
// ★ ショップは両替＋今日のチケット（ガチャチケットを1日1枚まで 800 XEVA・2026-11-24 第5回で決定）。お財布の中に置く
// ★ 2026-12-02 両替は「ジェムの数を自分で選ぶ（−・＋・数を入れる・スライダー・1/10/100/最大）→ 両替する → 確かめ（ask）」（ご指定）。
//   前は 200／1,000／10,000／ぜんぶ の4つのボタンで、押すとすぐ両替していた。
//   ガチャでジェムが足りないときは、足りない数を選んだ状態で開く（openWallet({ need })）
import { t, addWords } from '../core/i18n.js';
import * as wallet from '../core/wallet.js';
import * as daily from '../core/daily.js';
import { fmt, loadCSS } from '../ui/dom.js';
import { openSheet, ask } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'shop.dt': '今日のガチャチケット',
  'shop.dtNote': 'どちらも1日1枚まで・0:00 に入れかわる',
  'shop.dtBuy': '{n} XEVA',
  'shop.dtDone': '今日は買いました',
  'shop.dtGot': '購入ずみ',
  'shop.dtOk': '{k}を1枚買いました',
  'wallet.title': 'お財布',
  'wallet.exTitle': '両替',
  'wallet.exDone': 'ジェム {n} に両替しました',
  'wallet.exShort': 'XEVA が足りません',
  'wallet.pick': '両替するジェムの数',
  'wallet.unit': '個',
  'wallet.less': '1つへらす',
  'wallet.more': '1つふやす',
  'wallet.max': '最大',
  'wallet.maxNote': 'いまは最大 {n} 個',
  'wallet.none': 'XEVA が足りません（{n} XEVA でジェム 1）',
  'wallet.gemN': 'ジェム {n}',
  'wallet.after': '両替したあとの XEVA：{n}',
  'wallet.go': '両替する',
  'wallet.askTitle': '両替しますか？',
  'wallet.askText': '<b>{x} XEVA</b> を <b>ジェム {n}</b> に両替します。<br>両替したあとの XEVA は {left} です。ジェムから XEVA には戻せません。',
});

export function balancesHTML() {
  const w = wallet.get();
  return `<div class="mn-wal">
    <div><span><i class="x-cur xeva"></i>${t('cur.xeva')}</span><b>${fmt(w.xeva)}</b></div>
    <div><span><i class="x-cur gem"></i>${t('cur.gem')}</span><b>${fmt(w.gem)}</b></div>
    <div><span><i class="x-cur ticket"></i>限定チケット</span><b>${fmt(w.ticket)}</b></div>
    <div><span><i class="x-cur ticket std"></i>恒常チケット</span><b>${fmt(w.ticketS)}</b></div>
    <div><span><i class="x-cur lvup"></i>レベルアップ</span><b>${fmt(w.lvup)}</b></div>
    <div><span><i class="x-cur skup"></i>スキルアップ</span><b>${fmt(w.skup)}</b></div>
    <div><span><i class="x-cur limup"></i>限界突破の星</span><b>${fmt(w.limup)}</b></div>
    <div><span><i class="x-cur limsh"></i>突破のかけら</span><b>${fmt(w.limsh)}</b></div>
    ${w.dtk ? `<div><span><i class="x-cur dtk"></i>馬券チケット</span><b>${fmt(w.dtk)}</b></div>` : ''}
  </div>`;
}

const QUICK = [1, 10, 100];

/** @param {{need?: number, only?: boolean}} [o] need＝はじめに選んでおくジェムの数（ガチャで足りない数）・only＝両替だけ（ショップから開いたとき＝今日のチケットはショップにある） */
export async function openWallet(o = {}) {
  await loadCSS('portal/wallet.css');   // 数えらびの見た目（起動では読まない）
  const R = wallet.RATE;
  const maxOf = () => Math.floor(wallet.get().xeva / R);
  const fit = (v) => { const m = maxOf(); return m <= 0 ? 0 : Math.max(1, Math.min(m, Math.floor(+v) || 1)); };
  let n = fit(o && typeof o.need === 'number' && o.need > 0 ? o.need : 1);   // 両替するジェムの数

  const top = () => {
    const w = wallet.get();
    return o.only ? balancesHTML() : `${balancesHTML()}
      <p class="mn-note"><b>${t('shop.dt')}</b>　${t('shop.dtNote')}</p>${daily.DT_KINDS.map((k) => { const dt = daily.dailyTicket(k); return `<div class="wl-dt">
        <img src="${wallet.ICON[k]}" alt="">
        <div><b>${t('cur.' + k)}</b></div>
        <button type="button" class="x-btn ${dt.bought ? 'secondary' : 'primary'} small" data-dt="${k}" ${dt.bought || w.xeva < dt.price ? 'disabled' : ''}>${dt.bought ? t('shop.dtGot') : t('shop.dtBuy', { n: fmt(dt.price) })}</button>
      </div>`; }).join('')}`;
  };
  const pick = `
    <div class="wl-pick">
      <div class="wl-ph"><b>${t('wallet.pick')}</b><small data-maxl></small></div>
      <div class="wl-row">
        <button type="button" class="wl-st" data-step="-1" aria-label="${t('wallet.less')}">−</button>
        <label class="wl-n"><i class="x-cur gem"></i><input data-n type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" enterkeyhint="done" aria-label="${t('wallet.pick')}"><small>${t('wallet.unit')}</small></label>
        <button type="button" class="wl-st" data-step="1" aria-label="${t('wallet.more')}">＋</button>
      </div>
      <input class="wl-rng" data-r type="range" min="1" max="1" step="1" value="1" aria-label="${t('wallet.pick')}">
      <div class="wl-q">${QUICK.map((v) => `<button type="button" data-q="${v}">${fmt(v)}</button>`).join('')}<button type="button" data-q="max">${t('wallet.max')}</button></div>
      <div class="wl-sum">
        <span><i class="x-cur xeva"></i><b data-cost></b></span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13m-5-5 5 5-5 5"/></svg>
        <span><i class="x-cur gem"></i><b data-get></b></span>
      </div>
      <p class="wl-left" data-left></p>
      <button type="button" class="x-btn primary block" data-go>${t('wallet.go')}</button>
    </div>`;
  const s = openSheet({ title: o.only ? t('wallet.exTitle') : t('wallet.title'), body: `<div data-top>${top()}</div><p class="mn-note">${t('wallet.exchangeLead')}</p>${pick}` });
  const b = s.el.querySelector('.x-sheet-b');
  const $ = (q) => b.querySelector(q);
  const inp = $('[data-n]');
  const rng = $('[data-r]');

  /** 選んでいる数に、欄・スライダー・ボタン・必要な XEVA をそろえる（keep＝打っている途中の欄は書きかえない） */
  const paint = (keep) => {
    const m = maxOf();
    const xeva = wallet.get().xeva;
    if (!keep) inp.value = m > 0 ? String(n) : '0';
    inp.disabled = rng.disabled = m <= 0;
    rng.max = String(Math.max(1, m));
    rng.value = String(Math.max(1, n));
    rng.style.setProperty('--p', (m > 1 ? ((Math.max(1, n) - 1) / (m - 1)) * 100 : m === 1 ? 100 : 0) + '%');
    $('[data-step="-1"]').disabled = m <= 0 || n <= 1;
    $('[data-step="1"]').disabled = m <= 0 || n >= m;
    b.querySelectorAll('[data-q]').forEach((q) => {
      const v = q.dataset.q === 'max' ? m : +q.dataset.q;
      q.disabled = m <= 0 || v > m;
      q.classList.toggle('on', m > 0 && v === n);
    });
    $('[data-maxl]').textContent = m > 0 ? t('wallet.maxNote', { n: fmt(m) }) : t('wallet.none', { n: fmt(R) });
    $('[data-cost]').textContent = `${fmt(n * R)} XEVA`;
    $('[data-get]').textContent = t('wallet.gemN', { n: fmt(n) });
    $('[data-left]').textContent = n > 0 ? t('wallet.after', { n: fmt(xeva - n * R) }) : '';
    $('[data-go]').disabled = n <= 0 || n > m;
  };
  paint();

  // 打っているあいだ：数字だけにする（全角の数字は半角に）・最大より大きい数は最大に書きかえる・日本語入力の変換中はさわらない
  const typed = () => {
    const d = inp.value.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    if (d === '') { n = 0; paint(true); if (inp.value) inp.value = ''; return; }
    const m = maxOf();
    n = Math.min(m, +d);
    paint(+d <= m && inp.value === d);
  };
  inp.addEventListener('input', (e) => { if (!e.isComposing) typed(); });
  inp.addEventListener('compositionend', typed);
  const commit = () => { n = fit(n || 1); paint(); };
  inp.addEventListener('change', commit);
  inp.addEventListener('blur', commit);
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
  rng.addEventListener('input', () => { n = fit(+rng.value); paint(); });

  let busy = false;
  s.el.addEventListener('click', async (e) => {
    const dt = e.target.closest('[data-dt]');
    if (dt && !dt.disabled && !busy) {
      busy = true;
      dt.disabled = true;
      try {
        const x = dt.dataset.dt;
        const { buyAsk } = await import('./buy-ask.js');
        if (!(await buyAsk({ img: wallet.ICON[x].replace('-128', '-360'), name: t('cur.' + x), items: { [x]: 1 }, price: daily.dailyTicket(x).price }))) return;   // ★ 2026-12-22 ご指定
        const r = await daily.buyDailyTicket(x);
        toast(r === 'ok' ? t('shop.dtOk', { k: t('cur.' + x) }) : r === 'done' ? t('shop.dtDone') : t('wallet.exShort'));
      } finally { busy = false; $('[data-top]').innerHTML = top(); }
      return;
    }
    const st = e.target.closest('[data-step]');
    if (st && !st.disabled) { n = fit(n + +st.dataset.step); paint(); return; }
    const q = e.target.closest('[data-q]');
    if (q && !q.disabled) { n = fit(q.dataset.q === 'max' ? maxOf() : +q.dataset.q); paint(); return; }
    const go = e.target.closest('[data-go]');
    if (!go || go.disabled || busy) return;
    n = fit(n);
    paint();
    if (n <= 0) { toast(t('wallet.exShort')); return; }
    const want = n;
    busy = true;
    try {
      const ok = await ask({
        title: t('wallet.askTitle'),
        text: t('wallet.askText', { x: fmt(want * R), n: fmt(want), left: fmt(wallet.get().xeva - want * R) }),
        ok: t('wallet.go'),
      });
      if (!ok) return;
      const g = wallet.exchange(want * R);
      toast(g ? t('wallet.exDone', { n: fmt(g) }) : t('wallet.exShort'));
    } finally {
      busy = false;
      n = fit(n);
      paint();
    }
  });
  const offs = [
    wallet.on(() => { $('[data-top]').innerHTML = top(); n = fit(n); paint(document.activeElement === inp); }),
    daily.onChange(() => { $('[data-top]').innerHTML = top(); }),
  ];
  s.closed.then(() => offs.forEach((f) => f()));
  return s;
}

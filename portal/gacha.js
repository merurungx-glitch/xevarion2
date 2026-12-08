// XEVARION II — ガチャの画面（GRAND DEBUT GACHA ＋ 期間限定のフェス）
// ★ 2026-11-29 HOLY NIGHT FEST を足した → 上の札（バナーの小さな絵）でガチャを切りかえる。#/gacha/<ガチャの id> で直接ひらける
//   （ホームのイベントの札・まだ会っていない子を押したとき）。選んだガチャはこの端末に覚える（gachaSel）
import { t, addWords } from '../core/i18n.js';
import * as store from '../core/store.js';
import * as gacha from '../core/gacha.js';
import * as wallet from '../core/wallet.js';
import * as chara from '../core/chara.js';
import { fmt, esc, bindActs, loadCSS } from '../ui/dom.js';
import { openSheet, ask } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { showResult } from './gacha-result.js';
import { headHTML, decoHTML } from './shell.js';
import { emptyHTML } from './empty.js';

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'gacha.always': 'いつでも',
  'gacha.limited': '期間限定',
  'gacha.until': '{t} まで',
  'gacha.list': 'ガチャの一覧',
  'gacha.ended': '{name} は終了しました',
  'gacha.one': '1回ひく',
  'gacha.ten': '10回ひく',
  'gacha.rates': '提供割合',
  'gacha.pity': 'チケット交換',
  'gacha.log': 'ひいた記録',
  'gacha.tk': '{name} {n} / {max}',
  'gacha.puRate': '1人 {p}（10回目 {q}）',
  'gacha.tenBadge': '10回目 キャラ{p}%',
  'gacha.toPityLong': '1回ひくと1枚・あと{n}枚で好きな子と交換',
  'gacha.pickup': 'ピックアップ',
  'gacha.puEx': 'ほかに、恒常キャラも出ます（合計 {p}）',   // ★ 2026-12-09
  'gacha.exRow': '恒常キャラ（合計 {p}）',
  'gacha.ratesLeadX': 'ピックアップの{n}人は同じ確率で、10連の10回目は確率が上がります。恒常キャラ（GRAND DEBUT GACHA の{m}人）は、どの回も合計 {p} です。',
  'gacha.puOwn': '持っている・{n}凸',
  'gacha.puHave': '持っている',
  'gacha.puMaxNote': '完凸しています（これから出ると、ジェムに変わります）。',
  'gacha.puToMax': '完凸まで、あと{n}人。',
  'gacha.puNotNote': 'まだ会っていません。このガチャで出会えます。',
  'gacha.puDex': '図鑑で見る',
  'gacha.confirmT': '{n}回ひきますか？',
  'gacha.payTicket': 'ガチャチケット {n}枚',
  'gacha.payGem': 'ジェム {n}',
  'gacha.toExchange': '両替する',
  'gacha.shop': 'ショップ',
  'gacha.logEmpty': 'まだひいていません',
  'gacha.ratesLead': '{n}人とも同じ確率です。10連の10回目はキャラの確率が上がります。',
  'gacha.ratesFest': '期間限定のガチャです（{t} まで）。',
  'gacha.newJoin': '{names}が参戦！',
  'gacha.itemXeva': '{n} XEVA',
  'gacha.missRow': 'キャラ以外（{name}＋1 だけ）',
  'gacha.missRowGem': 'キャラ・ジェム以外（{name}＋1 だけ）',
  'gacha.puPrev': 'ピックアップの前へ',
  'gacha.puNext': 'ピックアップの次へ',
  'gacha.gemRow': 'ジェム {n}個（＋{name}＋1）',
  'gacha.tkNote': '・1回ひくごとに{name}が1枚たまり、{n}枚で、{who}のキャラ1人とショップで交換できます（{keep}）。',
  'gacha.tkWhoFest': '開催中の期間限定ガチャのピックアップ',
  'gacha.tkWhoAlways': 'GRAND DEBUT GACHA',
  'gacha.tkKeepFest': '期間限定ガチャ全部で共通・ガチャが終わってもなくなりません',
  'gacha.tkKeepAlways': 'なくなりません',
});

store.define('gachaSel', { scope: 'device', def: null });

const pct = (p) => (Math.round(p * 10000) / 100).toFixed(2).replace(/\.?0+$/, '') + '%';
/** ピックアップの板に出す、その子のひとこと（第7回で決めた性格） */
const PROF = {
  miduki: '少しからかうのが好きな、大人のお姉さん。',
  yuzuha: '元気いっぱい。思ったことはすぐ口に出るタイプ。',
  minase: 'おっとりした照れ屋。ほめられると、すぐ赤くなる。',
  sui: 'ていねいな言葉で話す、夏のお嬢さま。',
  mana: '面倒見のいいしっかり者。みんなのお姉さん役。',
  'miduki-xmas': '聖なる夜の美月。星の髪かざりで、いつもより少し甘め。',
  'mana-xmas': '赤いリボンのクリスマスの愛菜。プレゼントを配る係。',
  sana: 'クールで落ちついた聞き上手。ときどき天然。',   // ★ 2026-12-02
  yuduki: 'すなおになれないツンデレ。本当はさみしがり。',
  rion: 'ノリがよくてポジティブな明るいギャル。ジム通いが日課。',
};
const when = (at) => new Date(at).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const untilStr = gacha.untilStr;
/** ★ 2026-11-25 第7回：GRAND DEBUT に新しく参戦した子（翠・愛菜）の札。バナーの絵は3人のままなので、顔と名前を重ねる */
function newHTML(G) {
  const cs = gacha.newChars(G).map(chara.byId).filter(Boolean);
  if (!cs.length) return '';
  return `<div class="gc-new"><b>NEW</b>${cs.map((c) => `<img src="${chara.art(c.id, 'face-96')}" alt="">`).join('')}<span>${esc(t('gacha.newJoin', { names: cs.map((c) => c.name).join('・') }))}</span></div>`;
}
/** ガチャの期間の札（期間限定・いつでも） */
const termHTML = (G) => (G.kind === 'fest'
  ? `<em class="gc-lim">${t('gacha.limited')}</em><small>${esc(t('gacha.until', { t: untilStr(gacha.lastMinute(G)) }))}</small>`
  : `<small>${t('gacha.always')}</small>`);

export async function mount(el, { params, go }) {
  await loadCSS('portal/gacha.css');   // ★ 2026-12-01 段階5：ガチャの見た目は開くときに読む（起動を軽く）
  el.classList.add('gc');
  // 開くガチャ：#/gacha/<id> → 前に選んだガチャ → いちばん上（期間限定があればそれ）
  const pick = () => {
    const list = gacha.active();
    const want = [params[0], store.get('gachaSel')].map(gacha.byId).find((g) => g && list.includes(g));
    return want || list[0] || gacha.GRAND_DEBUT;
  };
  let G = pick();
  if (params[0] && params[0] === G.id) store.set('gachaSel', G.id);

  el.innerHTML = `${decoHTML()}
    ${headHTML('gacha', `
      <button type="button" class="x-pill" data-act="wallet" data-earn="gem" aria-label="${t('cur.gem')}"><i class="x-cur gem"></i><span data-v="gem" data-num></span></button>
      <button type="button" class="x-pill" data-act="wallet" data-earn="ticket" aria-label="${t('cur.ticket')}"><i class="x-cur ticket"></i><span data-v="ticket" data-num></span></button>`)}
    <div class="p-body x-scroll"><div class="gc-body">
      <div class="gc-tabs" role="tablist" aria-label="${t('gacha.list')}"></div>
      <div class="gc-ban"></div>
      <div class="gc-name"></div>
      <div class="gc-pu"></div>
      <div class="gc-pity">
        <div class="gc-ring"><img alt=""></div>
        <div class="gc-pt"><b data-v="tk"></b><small data-v="toPity"></small></div>
        <div class="gc-pbtn"><button type="button" class="x-btn secondary small" data-act="pity">${t('gacha.shop')}</button></div>
      </div>
      <div class="gc-btns">
        <button type="button" class="gc-pull one" data-act="pull" data-n="1"><b>${t('gacha.one')}</b><small data-v="c1"></small></button>
        <button type="button" class="gc-pull ten" data-act="pull" data-n="10"><em data-v="tenth"></em><b>${t('gacha.ten')}</b><small data-v="c10"></small><i class="gc-shine"></i></button>
      </div>
      <div class="gc-links">
        <button type="button" data-act="rates">${t('gacha.rates')}</button>
        <button type="button" data-act="pity">${t('gacha.pity')}</button>
        <button type="button" data-act="log">${t('gacha.log')}</button>
      </div>
    </div></div>`;

  const v = (k) => el.querySelector(`[data-v="${k}"]`);
  const q = (s) => el.querySelector(s);
  const costHTML = (n) => {
    const c = gacha.cost(n, G);
    const parts = [];
    if (c.tickets) parts.push(`<i class="x-cur ticket"></i>${c.tickets}`);
    if (c.gems) parts.push(`<i class="x-cur gem"></i>${c.gems}`);
    return parts.join(' ＋ ');
  };

  /** ガチャの切りかえの札・バナー・名前・確率の札（選んだガチャが変わったとき・期間が終わったとき） */
  let shownSig = '';
  function paintGacha() {
    const list = gacha.active();
    if (!list.includes(G)) G = list[0] || gacha.GRAND_DEBUT;   // 開いているあいだにフェスが終わった
    const sig = G.id + ':' + list.map((g) => g.id).join();
    if (sig === shownSig) return;
    shownSig = sig;
    // ★ 2026-11-30 第8回 案1 ショーケース：上の切りかえは小さな札（バナーの小さな絵＋名前）・バナーは金のふち（光が流れる）
    const tabs = q('.gc-tabs');
    tabs.hidden = list.length < 2;
    tabs.innerHTML = list.map((g) => `<button type="button" class="gc-tab${g === G ? ' on' : ''}${g.kind === 'fest' ? ' fest' : ''}" role="tab" aria-selected="${g === G}" data-act="sel" data-g="${g.id}">
        <img class="x-sk" src="${g.bannerSmall}" alt="" decoding="async"><span><em>${g.kind === 'fest' ? t('gacha.limited') : t('gacha.always')}</em><b>${esc(g.name)}</b></span></button>`).join('');
    const ban = q('.gc-ban');
    ban.className = 'gc-ban' + (G.kind === 'fest' ? ' fest' : '');
    ban.innerHTML = `<div class="gc-bi"><img class="gc-bimg x-sk" src="${G.banner}" alt="${esc(G.name)}">
      ${G.kind === 'fest' ? '<span class="gc-rib">LIMITED</span>' : ''}${newHTML(G)}<i class="gc-shine"></i></div>`;   // 期間は下の名前の行に
    q('.gc-name').innerHTML = `<b>${esc(G.name)}</b><span class="gc-term">${termHTML(G)}</span>`;
  }
  /** ★ 2026-11-30 ご指定「そのガチャでピックアップされているキャラの所持状況やデザインを見られるように」→ 第8回 案1 ショーケース：
   *  ピックアップの子を全身の絵のカードで（属性の色・持っているか・凸・完凸は金に光る・NEW）。押すとその子の絵（LD なしの絵）を大きく見る板 */
  let puSig = '';
  // ★ 2026-11-30 夜 ご指定「ピックアップの絵は LD のついていない方に・ガチャによってキャラの絵の大きさなどが違うので統一」
  //   → 絵は banner-470（LD なし）を同じ倍率で・カードはどのガチャも同じ大きさ（1列5枚の幅・少ないときはまん中に寄せる）・名前の板も同じ形
  //     （前は 2〜3人のガチャだけ大きなカードに属性の名前も出していた＝.wide）。別の衣装の子は、名前の下に小さく衣装の名前
  // ★ 2026-12-02 夜 ご指定「ピックアップのキャラが増えすぎるので、スライドする形に・新しいのが始めに」：
  //   横にスライドする1列（.gc-pul）・並びは新しく加わった子から（ガチャの chars の後ろから）。PC（マウス）は左右の矢印でも送れる
  //   はしの、続きがある側をうすく消す（.gc-puw の s0＝左はし・s1＝右はし）。同じガチャを描きなおしても、見ていた位置はそのまま
  function puEdge() {
    const w = q('.gc-puw'), s = q('.gc-pul');
    if (!w || !s) return;
    w.classList.toggle('s0', s.scrollLeft <= 2);
    w.classList.toggle('s1', s.scrollLeft + s.clientWidth >= s.scrollWidth - 2);
  }
  function paintPickup() {
    const cs = [...G.chars].reverse().map(chara.byId).filter(Boolean);
    const sig = G.id + ':' + cs.map((c) => chara.copies(c.id)).join();
    if (sig === puSig) return;
    puSig = sig;
    const fresh = gacha.newChars(G);
    const R = gacha.rates(G);
    const prev = q('.gc-pul');
    const keep = prev && prev.dataset.g === G.id ? prev.scrollLeft : 0;
    q('.gc-pu').innerHTML = `<div class="gc-puh"><b>${t('gacha.pickup')}</b><small>${t('gacha.puRate', { p: pct(R.each), q: pct(R.eachTenth) })}</small></div>
      ${R.extra ? `<p class="gc-pux">${t('gacha.puEx', { p: pct(R.extra.rate) })}</p>` : ''}
      <div class="gc-puw s0"><button type="button" class="gc-pua l" data-act="pua" data-dir="-1" aria-label="${t('gacha.puPrev')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
      <div class="gc-pul x-scroll" data-g="${G.id}">${cs.map((c) => {
        const own = chara.owned(c.id), max = chara.isMax(c.id);
        const st = max ? t('chara.max') : own ? (chara.awk(c.id) ? t('chara.awk', { n: chara.awk(c.id) }) : t('gacha.puHave')) : t('chara.notOwned');
        const nm = c.base ? chara.byId(c.base)?.name || c.name : c.name;
        return `<button type="button" class="gc-puc ${c.el}${own ? ' own' : ' no'}${max ? ' mx' : ''}" data-act="peek" data-id="${c.id}" aria-label="${esc(c.name)}">
          <img class="x-sk" src="${chara.art(c.id, 'banner-470')}" alt="" loading="lazy" decoding="async">${fresh.includes(c.id) ? '<em>NEW</em>' : ''}
          <span class="nm"><b>${esc(nm)}</b>${c.ver ? `<small>${esc(c.ver)}</small>` : ''}<i>${st}</i></span></button>`;
      }).join('')}</div>
      <button type="button" class="gc-pua r" data-act="pua" data-dir="1" aria-label="${t('gacha.puNext')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>`;
    const pul = q('.gc-pul');
    pul.scrollLeft = keep;
    pul.addEventListener('scroll', puEdge, { passive: true });
    requestAnimationFrame(puEdge);
  }
  function paint() {
    paintGacha();
    paintPickup();
    const w = wallet.get();
    for (const k of ['gem', 'ticket']) if (!v(k).dataset.hold) v(k).textContent = fmt(w[k]); // 入手の演出中は描きなおさない
    // 天井：丸いメーター（まん中に、このガチャでもらえるチケットの絵＝期間限定はゴールド・GRAND DEBUT はシルバー。★ 2026-12-09）
    const K = gacha.TICKETS[gacha.ticketOf(G)];
    const o = gacha.tickets(K.id);
    q('.gc-pity').className = 'gc-pity ' + K.id;
    const ring = q('.gc-ring');
    const im = ring.querySelector('img');
    if (im.getAttribute('src') !== K.img) im.src = K.img;
    ring.style.setProperty('--pct', Math.min(100, (o / G.pity) * 100) + '%');
    ring.classList.toggle('full', o >= G.pity);
    v('tk').textContent = t('gacha.tk', { name: K.name, n: fmt(o), max: G.pity });
    v('toPity').textContent = o >= G.pity ? t('gacha.pityReady') : t('gacha.toPityLong', { n: G.pity - o });
    q('.gc-pbtn .x-btn').className = 'x-btn small ' + (o >= G.pity ? 'primary' : 'secondary');
    v('c1').innerHTML = costHTML(1);
    v('c10').innerHTML = costHTML(10);
    v('tenth').textContent = t('gacha.tenBadge', { p: Math.round((G.tenthRate + gacha.extraOf(G).rate) * 100) });
  }
  paint();
  // 期間の終わり（フェスが 0:00 に終わる）を、開いたままでも反映する
  const tick = setInterval(() => { if (!document.hidden) paint(); }, 30e3);

  /** いま選んでいるガチャがまだひけるか（終わっていたら一覧を描きなおして知らせる） */
  const stillOpen = () => {
    if (gacha.isOpen(G)) return true;
    toast(t('gacha.ended', { name: G.name }));
    paint();
    return false;
  };

  let busy = false;
  const acts = {
    wallet(need) { import('./wallet-sheet.js').then((m) => m.openWallet({ need: typeof need === 'number' ? need : 0 })); },   // need＝足りないジェムの数（その数を選んだ状態で開く）
    sel(b) {
      const g = gacha.byId(b.dataset.g);
      if (!g || g === G || busy) return;
      G = g;
      store.set('gachaSel', g.id);
      history.replaceState(null, '', '#/gacha/' + g.id);   // 履歴を増やさずに、いま見ているガチャを URL に
      paint();
    },
    async pull(b) {
      if (busy || !stillOpen()) return;
      const n = +b.dataset.n;
      const short = gacha.shortBy(n, G);
      if (short > 0) {
        if (await ask({ title: t('gacha.short', { n: short }), text: t('wallet.exchangeLead'), ok: t('gacha.toExchange') })) acts.wallet(short);
        return;
      }
      const c = gacha.cost(n, G);
      const pay = [c.tickets ? t('gacha.payTicket', { n: c.tickets }) : '', c.gems ? t('gacha.payGem', { n: c.gems }) : ''].filter(Boolean).join(' ＋ ');
      if (!(await ask({ title: t('gacha.confirmT', { n }), text: `${esc(G.name)}<br>${esc(pay)}`, ok: n === 1 ? t('gacha.one') : t('gacha.ten') }))) return;
      if (!stillOpen()) return;
      busy = true;
      try {
        const res = gacha.pull(n, G);
        if (!res) { toast(t('gacha.short', { n: gacha.shortBy(n, G) })); return; }
        await showResult(res);
      } finally { busy = false; }
    },
    /** ピックアップの子をくわしく：絵を大きく・属性・持っているか・凸。図鑑へ／ロビーで会う */
    pua(b) {   // ★ 2026-12-02 夜 ピックアップの矢印（PC）：見えている幅の8割ずつ送る
      const s = q('.gc-pul');
      if (s) s.scrollBy({ left: Math.sign(+b.dataset.dir || 1) * s.clientWidth * 0.8, behavior: 'smooth' });
    },
    peek(b) {
      const c = chara.byId(b.dataset.id);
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
      s.closed.then((v) => { if (v === 'dex') go('chara/' + c.id); else if (v === 'lobby') go('lobby/' + c.id); });
    },
    rates() {
      const R = gacha.rates(G);
      const K = gacha.TICKETS[gacha.ticketOf(G)];
      const fest = G.kind === 'fest';
      const who = (id, p, q) => { const c = chara.byId(id); return c ? `<tr><td><span class="who"><img src="${chara.art(id, 'face-96')}" alt="">${esc(c.name)}</span></td><td class="r">${pct(p)}</td><td class="r">${pct(q)}</td></tr>` : ''; };
      const head = (s) => `<tr class="hd"><td colspan="3">${s}</td></tr>`;
      const X = R.extra;   // ★ 2026-12-09 期間限定のガチャの恒常キャラ
      const rows = (X ? head(t('gacha.pickup')) : '') + G.chars.map((id) => who(id, R.each, R.eachTenth)).join('')
        + (X ? head(t('gacha.exRow', { p: pct(X.rate) })) + X.chars.map((id) => who(id, X.each, X.each)).join('') : '')
        + R.gems.map((x) => `<tr><td><span class="who"><img src="assets/ui/gem-64.webp" alt="" style="border-radius:0">${t('gacha.gemRow', { n: x.n, name: K.name })}</span></td><td class="r">${pct(x.p)}</td><td class="r">${pct(x.p)}</td></tr>`).join('')   // ★ 2026-12-02
        + `<tr${X ? ' class="ms"' : ''}><td>${t(R.gems.length ? 'gacha.missRowGem' : 'gacha.missRow', { name: K.name })}</td><td class="r">${pct(R.miss)}</td><td class="r">${pct(R.missTenth)}</td></tr>`;
      openSheet({
        title: `${t('gacha.rates')}（${esc(G.name)}）`,
        body: `<p style="margin:0 0 8px;font-size:13px;color:var(--text-2)">${X ? t('gacha.ratesLeadX', { n: G.chars.length, m: X.chars.length, p: pct(X.rate) }) : t('gacha.ratesLead', { n: G.chars.length })}${G.kind === 'fest' ? t('gacha.ratesFest', { t: untilStr(gacha.lastMinute(G)) }) : ''}</p>
          <table class="gc-tbl"><tr><th></th><th class="r">ふつう</th><th class="r">10連の10回目</th></tr>${rows}</table>
          <p style="margin:12px 0 4px;font-size:12.5px;color:var(--text-3);line-height:1.7">${t('gacha.tkNote', { name: K.name, n: G.pity, who: t(fest ? 'gacha.tkWhoFest' : 'gacha.tkWhoAlways'), keep: t(fest ? 'gacha.tkKeepFest' : 'gacha.tkKeepAlways') })}<br>・最初の10連は、キャラが1人かならず出ます。<br>・完凸（${chara.MAX_COPIES}人目）のあとに出たキャラは、ジェム ${G.overGem} に変わります。</p>`,
      });
    },
    /** チケットの交換はショップで（★ 2026-12-09 ご指定）。このガチャのチケットの面をひらく */
    pity() { go('shop/' + gacha.ticketOf(G)); },
    log() {
      const L = gacha.log();
      const li = (r) => (r.type === 'char'
        ? `<li><img src="${chara.art(r.id, 'face-96')}" alt=""><span>${esc(chara.byId(r.id)?.name || r.id)}${r.pity ? '（天井）' : ''}　${r.over ? t('gacha.over', { n: r.over }) : r.max ? t('gacha.max') : r.isNew ? t('gacha.new') : t('gacha.awk', { n: r.awk })}${r.g && gacha.byId(r.g)?.kind === 'fest' ? `<small>${esc(gacha.byId(r.g).name)}</small>` : ''}</span><time>${when(r.at)}</time></li>`
        : `<li><i class="x-cur xeva"></i><span>${t('gacha.itemXeva', { n: fmt(r.n) })}</span><time>${when(r.at)}</time></li>`);
      openSheet({ title: t('gacha.log'), body: L.length ? `<ul class="gc-log">${L.map(li).join('')}</ul>` : emptyHTML('log', t('gacha.logEmpty')) });   // ★ 2026-12-01 段階5：空のときはメインの子のひとこと
    },
  };

  const offs = [wallet.on(paint), chara.onChange(paint), gacha.onTickets(paint), bindActs(el, acts)];
  return () => { clearInterval(tick); offs.forEach((f) => f()); };
}

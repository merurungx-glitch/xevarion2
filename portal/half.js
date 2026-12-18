// XEVARION II — XEVARION HALF ANNIVERSARY の特設ページ（#/half）★ 2026-12-17 ご指定「特設ページの開設と、特別イベントの開催と、豪華な配布」
// ・誕生日は 6/13（ご指定）→ 半年＝12/13。期間は 12/13〜1/12（core/event.js の HALF）
// ・上から：バナー・ごあいさつ・記念プレゼント（メール）・記念ログインボーナス（7日）・スタンプラリー（9つのアプリのうち8つ）・限定の称号とわく・半年のあゆみ
// ・数・ごほうびのしくみは core/event.js（HALF・halfLogin・stamp…）。プレゼントは core/mail.js の 'half-anniv'
// ・クラスは hf- で始める。色はバナー（白・青・すみれ・金）に合わせる
import * as ev from '../core/event.js';
import * as mail from '../core/mail.js';
import * as router from '../core/router.js';
import { ROUTES, appById } from './routes.js';
import { ico } from '../ui/icons.js';
import { esc, fmt, loadCSS, bindActs } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { earn } from '../ui/earn.js';
import { decoHTML } from './shell.js';

const H = ev.HALF;
const WD = ['日', '月', '火', '水', '木', '金', '土'];
const dayText = (ms) => { const d = new Date(ms + 9 * 3600e3); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}（${WD[d.getUTCDay()]}）`; };
const ICON = { xeva: 'assets/ui/xeva-64.webp', gem: 'assets/ui/gem-64.webp', ticket: 'assets/ui/ticket-128.webp', lvup: 'assets/ui/lvup-128.webp' };
const itText = (it) => [it.gem ? `💎${fmt(it.gem)}` : '', it.ticket ? `🎫${it.ticket}` : '', it.xeva ? `${fmt(it.xeva)} XEVA` : ''].filter(Boolean).join('・');
const rwText = (r) => [itText(r), r.title ? '限定の称号' : '', r.frame ? 'アイコンのわく' : ''].filter(Boolean).join('・');
/** 記念で配るものの合計（プレゼント・ログボ・スタンプ） */
function totals() {
  const s = { gem: 0, ticket: 0, xeva: 0 };
  const add = (it) => { for (const k of Object.keys(s)) s[k] += (it && it[k]) || 0; };
  add(mail.EVENT_MAILS.find((m) => m.id === 'half-anniv')?.items);
  H.login.forEach(add);
  H.stamps.forEach((x) => add(x.rw));
  return s;
}
// 半年のあゆみ（日付は公開の記録から）
const HISTORY = [
  ['2026', '6/13', 'XEVARION 誕生', 'ここからすべてが始まりました'],
  ['2026', '11/23', 'XEVARION II β版を公開', '1から作り直した新しい XEVARION'],
  ['2026', '12/1', '正式リリース（VER 1.0.0）', 'ID カード・称号と実績'],
  ['2026', '12/13', 'HALF ANNIVERSARY', '誕生から半年！ありがとうございます', 'now'],
  ['2026', '12/15', '新作 MagiCadenza（試用版）・はじめてのイベント', 'はじく音楽RPG・Starlit Christmas'],
];

export async function mount(el, { go }) {
  await loadCSS('portal/half.css');
  el.classList.add('hfp');
  const from = router.currentName();
  const back = () => { if (ROUTES[from]?.tab && from !== 'half') history.back(); else go('home', { replace: true }); };
  const open = ev.halfOpen();
  const T = totals();
  el.innerHTML = `${decoHTML()}
    <header class="hf-top"><button type="button" class="hf-back" data-act="back" aria-label="戻る">${ico('back')}</button><h1>ハーフアニバーサリー<small>HALF ANNIVERSARY</small></h1></header>
    <div class="p-body x-scroll"><div class="hf-body">
      <section class="hf-hero">
        <img class="x-sk" src="${H.bannerBig}" srcset="${H.banner} 600w, ${H.bannerBig} 1200w" sizes="(min-width: 760px) 720px, 100vw" alt="${esc(H.name)}">
        <div class="hf-when">${open ? `${dayText(H.start)}〜${dayText(H.end)} 23:59` : 'ハーフアニバーサリーは終わりました'}</div>
      </section>
      <section class="hf-card hf-msg">
        <p class="hf-big">6/13 の誕生から、<b>半年</b>。</p>
        <p>XEVARION は、おかげさまで半年をむかえました。遊んでくださるみなさんのおかげです。本当にありがとうございます。<br>感謝の気持ちをこめて、記念のプレゼントとイベントをご用意しました。これからの XEVARION II も、どうぞよろしくお願いします。</p>
        <p class="hf-sign">NGX × ISHIDA Production</p>
        <div class="hf-sum"><span>記念の配布 ぜんぶで</span><b>💎${fmt(T.gem)}</b><b>🎫${fmt(T.ticket)}</b><b>${fmt(T.xeva)} XEVA</b></div>
      </section>
      <section class="hf-card hf-gift">
        <h2 class="hf-h">${ico('gift')}記念プレゼント<small>PRESENT</small></h2>
        <div class="hf-gift-r"></div>
      </section>
      <section class="hf-card">
        <h2 class="hf-h">${ico('star')}記念ログインボーナス<small>7 DAYS</small></h2>
        <div class="hf-lb"></div>
        <p class="hf-note">1日1つ・7日ぶん。休んでも、次の日はつづきから（いつものログインボーナスとは別です）。</p>
        <button type="button" class="x-btn primary hf-lb-b" data-act="login">今日のぶんを受け取る</button>
      </section>
      <section class="hf-card">
        <h2 class="hf-h">${ico('apps')}スタンプラリー<small>STAMP RALLY</small></h2>
        <p class="hf-note">期間中に9つのアプリのうち8つで遊ぶと、ぜんぶのごほうびがもらえます（遊び終えるか、1分あそぶと押されます）。アイコンを押すと、そのアプリへ。</p>
        <div class="hf-st"></div>
        <div class="hf-sm"></div>
      </section>
      <section class="hf-card hf-lim">
        <h2 class="hf-h">${ico('heart')}限定のごほうび<small>LIMITED</small></h2>
        <div class="hf-lim-r"><span class="hf-ttl">${esc(H.title.name)}</span><p>称号<small>スタンプラリーをコンプリート</small></p></div>
        <div class="hf-lim-r"><span class="hf-fr"><img src="${H.face}" alt=""></span><p>アイコンのわく「HALF ANNIVERSARY」<small>スタンプラリーをコンプリート・上のバーのアイコンに付きます</small></p><button type="button" class="x-btn secondary small" data-act="frame" hidden></button></div>
      </section>
      <section class="hf-card">
        <h2 class="hf-h">${ico('flare')}半年のあゆみ<small>HISTORY</small></h2>
        <ol class="hf-his">${HISTORY.map(([y, d, t, s, now]) => `<li class="${now || ''}"><span class="d"><small>${y}</small>${d}</span><i></i><div><b>${esc(t)}</b><small>${esc(s)}</small></div></li>`).join('')}</ol>
      </section>
      <p class="hf-foot">プレゼントの受け取り・記念ログインボーナス・スタンプのごほうびは ${dayText(H.end)} 23:59 まで。手に入れた称号とわくは、終わったあとも使えます。</p>
    </div></div>`;
  const q = (s) => el.querySelector(s);

  function paint() {
    // 記念プレゼント（メール）
    const m = mail.list().find((x) => x.key === 'e:half-anniv');
    const it = mail.EVENT_MAILS.find((x) => x.id === 'half-anniv')?.items || {};
    q('.hf-gift-r').innerHTML = `<div class="hf-gift-it">${Object.entries(it).map(([k, n]) => `<span><img class="${k}" src="${ICON[k]}" alt=""><b>${k === 'xeva' ? fmt(n) : '×' + n}</b></span>`).join('')}</div>
      ${m ? (m.claimed ? `<em class="hf-done">${ico('check')}受け取りずみ</em>` : '<button type="button" class="x-btn primary small" data-act="mail">メールで受け取る</button>') : `<em class="hf-done">${open ? 'メールに届きます' : '受け取りは終わりました'}</em>`}`;
    // 記念ログインボーナス
    const L = ev.halfLogin();
    q('.hf-lb').innerHTML = H.login.map((x, i) => {
      const [k, n] = Object.entries(x)[0];
      const st = i < L.idx ? 'got' : i === L.idx && L.can ? 'now' : '';
      return `<div class="hf-d ${st}${i === 6 ? ' d7' : ''}"><small>${i + 1}日目</small><img class="${k}" src="${ICON[k]}" alt=""><b>${k === 'xeva' ? fmt(n) : '×' + n}</b>${i < L.idx ? `<i class="ok">${ico('check')}</i>` : ''}</div>`;
    }).join('');
    const lb = q('[data-act="login"]');
    lb.disabled = !L.can;
    lb.textContent = L.done ? '7日ぶん受け取りました' : L.today ? '今日のぶんは受け取りました（また明日）' : open ? `${L.idx + 1}日目を受け取る` : '期間が終わりました';
    // スタンプ
    const n = ev.stampCount();
    q('.hf-st').innerHTML = H.apps.map((id) => {
      const a = appById(id), on = ev.stamped(id);
      return `<button type="button" class="hf-s${on ? ' on' : ''}" data-act="app" data-id="${id}"><span class="ic"><img src="assets/apps/${id}-192.webp" alt=""></span><b>${esc(a?.short || a?.name || id)}</b>${on ? `<i class="mk"><img src="${H.face}" alt="">済</i>` : ''}</button>`;
    }).join('');
    q('.hf-sm').innerHTML = `<div class="hf-prog"><span>${n} / ${H.apps.length}</span><i><s style="width:${(n / H.apps.length) * 100}%"></s></i></div>` +
      ev.halfStamps().map((s) => `<div class="hf-m${s.got ? ' got' : s.done ? ' rd' : ''}"><span class="n">${s.n}<small>個</small></span><div class="tx"><b>${esc(rwText(s.rw))}</b></div>
        ${s.got ? '<em>受け取りずみ</em>' : `<button type="button" class="x-btn ${s.done ? 'primary' : 'secondary'} small" data-act="claim" data-n="${s.n}"${s.done && open ? '' : ' disabled'}>受け取る</button>`}</div>`).join('');
    // わく
    const has = ev.frames().some((f) => f.id === H.frame.id);
    const fb = q('[data-act="frame"]');
    fb.hidden = !has;
    fb.textContent = ev.frame() === H.frame.id ? 'はずす' : '付ける';
  }

  const acts = {
    back,
    login() {
      const r = ev.claimHalfLogin();
      if (!r) return;
      paint();
      earn(r.items, { big: true, sub: `記念ログインボーナス ${r.idx + 1}日目` });
    },
    claim(b) {
      const r = ev.claimHalfStamp(b.dataset.n);
      if (!r) return;
      paint();
      if (r.xeva || r.gem || r.ticket) earn({ xeva: r.xeva, gem: r.gem, ticket: r.ticket }, { big: true, sub: `スタンプラリー ${b.dataset.n}個` });
      if (r.title || r.frame) setTimeout(() => toast('限定の称号とアイコンのわくを手に入れました！'), r.xeva || r.gem || r.ticket ? 2600 : 0);
    },
    mail() { import('./mail.js').then((m) => m.openMail()); },
    app(b) { if (appById(b.dataset.id)?.path) go('app/' + b.dataset.id); },
    frame() { ev.setFrame(ev.frame() === H.frame.id ? null : H.frame.id); paint(); },
  };
  paint();
  mail.refresh?.();
  const offs = [ev.onChange(paint), mail.onChange(paint), bindActs(el, acts)];
  return () => offs.forEach((f) => f());
}

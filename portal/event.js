// XEVARION II — 月替わりのイベントの画面（#/event）★ 2026-12-15 ご指定：12月＝Starlit Christmas
// ・上：バナー・期間・コインの数／まん中：ルーレット（1回 10枚・10回 100枚）／ミッション／限定の称号とわく／MagiLex 2倍の案内／コインの集め方
// ・数・ごほうびのしくみは core/event.js。ホームの右の列「イベント」から開く（開いているあいだだけ出る）
import * as ev from '../core/event.js';
import * as router from '../core/router.js';
import { ROUTES } from './routes.js';
import { ico } from '../ui/icons.js';
import { t } from '../core/i18n.js';
import { esc, fmt, loadCSS, bindActs, sleep } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { earn } from '../ui/earn.js';
import { decoHTML } from './shell.js';
import * as wallet from '../core/wallet.js';
import { serverNow } from '../core/clock.js';

const WD = ['日', '月', '火', '水', '木', '金', '土'];
const endText = (ms) => { const d = new Date(ms + 9 * 3600e3); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}（${WD[d.getUTCDay()]}）${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
const kindOf = (p) => wallet.FIELDS.find((k) => p[k]);
const prizeText = (p) => { const k = kindOf(p); return k === 'xeva' ? `${fmt(p.xeva)} XEVA` : k === 'gem' ? `💎 ${p.gem}` : `${t('cur.' + k)} ${p[k]}`; };
const prizeIcon = (p) => `<i class="x-cur ${wallet.cls(kindOf(p))}"></i>`;
const rwText = (r, E) => (r.coin ? `${E.coin} ${r.coin}枚` : r.title ? `称号「${E.title.name}」` : r.frame ? 'アイコンのわく' : kindOf(r) ? prizeText(r) : '');
const msOf = (E, k) => E.missions.find((m) => m.rw[k])?.name || '';
const reduced = () => { const ds = document.documentElement.dataset; return ds.power === 'saver' || ds.motion === 'reduced'; };

export async function mount(el, { go }) {
  await loadCSS('portal/event.css');
  el.classList.add('evp');
  const from = router.currentName();
  const back = () => { if (ROUTES[from]?.tab && from !== 'event') history.back(); else go('home', { replace: true }); };
  const E = ev.active() || [...ev.EVENTS].reverse().find((e) => e.start <= serverNow()) || ev.EVENTS[0];   // ひらいていなければ、最後に終わったもの
  const open = !!ev.active();
  el.classList.toggle('ev-sun', E.theme === 'sun');
  const W = E.wheel;
  const seg = 360 / W.length;
  // ルーレットの円：景品ごとに色の扇（conic-gradient）・景品の字は扇のまん中へ回して置く
  const wheelBg = `conic-gradient(${W.map((p, i) => `${p.col} ${i * seg}deg ${(i + 1) * seg}deg`).join(',')})`;
  el.innerHTML = `${decoHTML()}
    <header class="ev-top"><button type="button" class="ev-back" data-act="back" aria-label="戻る">${ico('back')}</button><h1>イベント<small>EVENT</small></h1></header>
    <div class="p-body x-scroll"><div class="ev-body">
      <section class="ev-hero">
        <img class="x-sk" src="${E.bannerBig}" srcset="${E.banner} 600w, ${E.bannerBig} 1200w" sizes="(min-width: 760px) 720px, 100vw" alt="${esc(E.name)}">
        <div class="ev-when">${open ? `${endText(E.end)} まで` : 'このイベントは終わりました'}</div>
      </section>
      <section class="ev-coin">
        <img src="${E.coinBig}" alt="">
        <div><small>${esc(E.coin)}</small><b data-v="coin">0</b></div>
        <p>ルーレット1回 ${E.spin}枚</p>
      </section>
      <section class="ev-card ev-rl">
        <h2 class="ev-h">ルーレット<small>ROULETTE</small></h2>
        <div class="ev-wheel-w">
          <i class="ev-pin" aria-hidden="true"></i>
          <div class="ev-wheel" style="background:${wheelBg}">
            ${W.map((p, i) => `<span class="ev-lb" style="transform:rotate(${(i + 0.5) * seg}deg)"><em>${p.xeva ? fmt(p.xeva) : `${prizeIcon(p)}<b>${p[kindOf(p)]}</b>`}</em></span>`).join('')}
            <i class="ev-hub"><img src="${E.coinImg}" alt=""></i>
          </div>
        </div>
        <div class="ev-spin">
          <button type="button" class="x-btn primary" data-act="spin" data-n="1"${open ? '' : ' disabled'}>1回まわす<small>${E.spin}枚</small></button>
          <button type="button" class="x-btn secondary" data-act="spin" data-n="10"${open ? '' : ' disabled'}>10回まわす<small>${E.spin * 10}枚</small></button>
        </div>
        <details class="ev-odds"><summary>景品と出やすさ</summary>
          <ul>${W.slice().sort((a, b) => b.w - a.w).map((p) => `<li>${prizeIcon(p)}<span>${prizeText(p)}</span><em>${p.w}%</em></li>`).join('')}</ul></details>
      </section>
      <section class="ev-card">
        <h2 class="ev-h">ミッション<small>MISSION</small></h2>
        <div class="ev-ms"></div>
      </section>
      <section class="ev-card ev-lim">
        <h2 class="ev-h">限定のごほうび<small>LIMITED</small></h2>
        <div class="ev-lim-r"><span class="ev-ttl">${esc(E.title.name)}</span><p>称号<small>ミッション「${esc(msOf(E, 'title'))}」</small></p></div>
        <div class="ev-lim-r"><span class="ev-fr fr-${E.frame.id}"><img src="${E.coinImg}" alt=""></span><p>アイコンのわく「${esc(E.frame.name.replace(/のわく$/, ''))}」<small>ミッション「${esc(msOf(E, 'frame'))}」・上のバーのアイコンに付きます</small></p><button type="button" class="x-btn secondary small" data-act="frame" hidden></button></div>
      </section>
      <section class="ev-card ev-lex">
        <img src="assets/apps/lex-192.webp" alt="">
        <div><b>MagiLex の XEVA が ${E.lexMul}倍</b><p>期間中、MagiLex でもらえる XEVA がすべて ${E.lexMul}倍になります。</p></div>
        <button type="button" class="x-btn secondary small" data-act="lex"${open ? '' : ' disabled'}>開く</button>
      </section>
      <section class="ev-card ev-how">
        <h2 class="ev-h">${esc(E.coin)}の集め方<small>HOW TO GET</small></h2>
        <ul>
          <li><b>ログイン</b><span>1日1回 ${E.login}枚</span></li>
          <li><b>アプリで遊ぶ</b><span>1回 ${E.app}枚（1日 ${E.appDay}枚まで）</span></li>
          ${E.cad ? `<li><b>MagiCadenza 聖夜ステージ</b><span>はじめてのクリア ${E.cad.clear}枚・はじめての★3 ${E.cad.s3}枚</span></li>` : ''}${E.burst ? `<li><b>MagiBurst II</b><span>クエストを自分でクリアするごとに ${E.burst}枚（1日 ${E.burstDay}枚まで）</span></li>` : ''}
          <li><b>ミッション</b><span>上のミッションのごほうび</span></li>
        </ul>
        <p class="ev-note">${esc(E.coin)}はこのイベントのあいだだけ使えます（${endText(E.end)} まで）。手に入れた称号とわくは、終わったあとも使えます。</p>
      </section>
    </div></div>`;
  const q = (s) => el.querySelector(s);
  const wheel = q('.ev-wheel');
  let angle = 0, busy = false;

  function paint() {
    q('[data-v="coin"]').textContent = fmt(ev.coins(E));
    const ms = ev.missions(E);
    q('.ev-ms').innerHTML = ms.map((m) => `<div class="ev-m${m.got ? ' got' : m.done ? ' rd' : ''}">
        <div class="tx"><b>${esc(m.name)}</b><span class="bar"><i style="width:${(m.have / m.n) * 100}%"></i></span><small>${m.have} / ${m.n}・${esc(rwText(m.rw, E))}</small></div>
        ${m.got ? '<em>受け取りずみ</em>' : `<button type="button" class="x-btn ${m.done ? 'primary' : 'secondary'} small" data-act="claim" data-id="${m.id}"${m.done && open ? '' : ' disabled'}>受け取る</button>`}</div>`).join('');
    const has = ev.frames().some((f) => f.id === E.frame.id);
    const fb = q('[data-act="frame"]');
    fb.hidden = !has;
    fb.textContent = ev.frame() === E.frame.id ? 'はずす' : '付ける';
    const n1 = ev.coins(E) >= E.spin, n10 = ev.coins(E) >= E.spin * 10;
    el.querySelectorAll('[data-act="spin"]').forEach((b) => { b.disabled = !open || busy || !(b.dataset.n === '10' ? n10 : n1); });
  }

  async function spin(n) {
    if (busy) return;
    const out = ev.spin(n);
    if (!out) { toast(`${E.coin}が足りません`); return; }
    busy = true;
    paint();
    // 最後の景品の扇が上の針に来るように回す（何周かしてから止まる）
    const last = out[out.length - 1];
    const i = W.indexOf(last);
    const target = 360 - (i + 0.5) * seg + (Math.random() - 0.5) * seg * 0.6;
    angle = angle - (angle % 360) + 360 * (reduced() ? 1 : 5) + target;
    wheel.style.transition = reduced() ? 'transform .4s ease-out' : 'transform 3.2s cubic-bezier(.12,.75,.18,1)';
    wheel.style.transform = `rotate(${angle}deg)`;
    await sleep(reduced() ? 450 : 3300);
    busy = false;
    paint();
    const items = {};
    for (const f of wallet.FIELDS) { const n = out.reduce((s, p) => s + (p[f] || 0), 0); if (n) items[f] = n; }
    earn(items, { big: true, sub: n > 1 ? `ルーレット ${n}回：${out.map(prizeText).join('・')}` : 'ルーレット' });
  }

  const acts = {
    back,
    spin: (b) => spin(Number(b.dataset.n) || 1),
    claim(b) {
      const r = ev.claim(b.dataset.id);
      if (!r) return;
      if (kindOf(r)) earn(r, { big: true, sub: 'イベントのミッション' });
      else toast(`${rwText(r, E)} を受け取りました`);
      paint();
    },
    frame() { ev.setFrame(ev.frame() === E.frame.id ? null : E.frame.id); paint(); },
    lex: () => go('app/lex'),
  };
  paint();
  const offs = [ev.onChange(paint), wallet.on(paint), bindActs(el, acts)];
  return () => offs.forEach((f) => f());
}

// XEVARION II — プロフィール（ID カード・実績・称号・記録）★ 2026-12-01 段階4
// ・#/profile（実績のタブ）・#/profile/title（称号）・#/profile/rec（記録）。メニューの「アカウント」・上のバーの顔と名前から
// ・ID カードは portal/idcard.js が1枚の絵に描く（画面の絵＝保存する絵）。数・称号・ランクが変わったら描き直す
// ・実績の数え方・ごほうび・称号は core/achieve.js
import { t } from '../core/i18n.js';
import * as account from '../core/account.js';
import * as chara from '../core/chara.js';
import * as vet from '../core/veteran.js';
import * as A from '../core/achieve.js';
import * as ev from '../core/event.js';   // ★ 2026-12-16 イベントのわく（終わったあとも付けかえられる）
import { ICON, cls } from '../core/wallet.js';
import * as store from '../core/store.js';
import * as router from '../core/router.js';
import { ROUTES } from './routes.js';
import { ico } from '../ui/icons.js';
import { esc, fmt, loadCSS } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { decoHTML } from './shell.js';

/** この画面だけの言葉（★ 起動で読む i18n.js には入れない） */
const T = {
  'save': '画像で保存',
  'changeTitle': '称号を変える',
  'saveNote': 'カードの絵を長押し（PC は右クリック）しても保存できます',
  'cardAlt': '{name} の XEVARION II ID カード（称号：{title}）',
  'saved': '画像を保存しました',
  'saveFail': '画像を作れませんでした。もう一度ためしてください',
  'rank': 'カードのランク',
  'rankNext': 'あと {n} 段で {name}',
  'rankTop': 'いちばん上のランクです',
  'tab.ach': '実績',
  'tab.title': '称号',
  'tab.rec': '記録',
  'achLead': '段に届くと、ごほうびと称号を受け取れます。受け取った段の数で ID カードのランク（ふちの色）が上がります。',
  'claimAll': 'まとめて受け取る（{n}）',
  'recv': '受け取る',
  'claimNone': '受け取れるものはありません',
  'gotTitle': '称号を {n} 個手に入れました（ID カード・上のバー・メニューに飾れます）',
  'gotMore': 'ほか {n} 個',
  'idRowNote': '称号・記録・持っている子をまとめた自分のカード',
  'nowTitle': 'いま飾っている称号',
  'noTitle': 'まだ飾っていません',
  'unset': '外す',
  'unsetDone': '称号を外しました',
  'titleLead': '手に入れた称号 {n} / {all}。押すと ID カード・上のバー・メニューに飾れます。',
  'tBond': 'なかよし度',
  'tVet': 'はじまり特典',
  'tEvent': 'イベント',
  'frH': 'アイコンのわく',
  'frLead': '上のバーとメニューの顔に付くわくです。イベントが終わっても付けかえられます。',
  'frNone': 'わくなし',
  'frOn': '付けている',
  'frSet': '「{name}」を付けました',
  'frUnset': 'わくを外しました',
  'setDone': '称号「{name}」を飾りました',
  'lockNote': 'まだ手に入れていません（{from}）',
  'recLead': 'アカウントの記録です（ほかの端末で遊んだぶんも入ります）。MagiYacht は、この端末でサインインしている人の結果だけを数えます。',
  'r.joined': 'はじめた日',
  'r.login': 'ログインした日',
  'r.daily': '今日のミッションを3つとも',
  'r.chars': '持っているキャラ',
  'r.max': '完凸したキャラ',
  'r.bond': 'なかよし度の合計',
  'r.bondTop': 'いちばん高い子',
  'r.pull': 'ガチャをひいた回数',
  'r.lexQ': 'MagiLex　といた問題',
  'r.lexM': 'MagiLex　習得した問題',
  'r.derbyN': 'MagiDerby　買った馬券',
  'r.derbyHit': 'MagiDerby　当たった馬券',
  'r.derbyBig': 'MagiDerby　いちばん大きい払い戻し',
  'r.party': 'パーティーゲーム　あそんだ回数',
  'r.win': 'パーティーゲーム　1位',
  'r.yacht': 'MagiYacht　最高点（ふつう）',
  'r.yacht1': 'MagiYacht　最高点（1回モード）',
  'r.yachtY': 'MagiYacht　ヨット',
  'r.ach': '受け取った実績の段',
};
const L = (k, o) => (T[k] ? T[k].replace(/\{(\w+)\}/g, (_, x) => (o && o[x] != null ? o[x] : '')) : t('pf.' + k, o));
const CSS = 'portal/profile.css';
const TABS = ['ach', 'title', 'rec'];
const reward = (items) => Object.entries(items || {}).map(([k, n]) => `<span class="pf-rw"><img class="${cls(k)}" src="${ICON[k]}" alt="${t('cur.' + k)}">${k === 'xeva' ? fmt(n) : '×' + n}</span>`).join('');
const valText = (a, v) => `${a.pre || ''}${fmt(v)}${a.unit}`;

/** カードに描くもの（いまの数から） */
async function cardData() {
  const S = A.stats();
  const u = account.current();
  const p = chara.partner();
  const ic = chara.iconChar();
  const tt = A.current();
  const joined = await A.joinedAt();
  return {
    name: account.profile().name,
    id: u ? u.id : '',
    vet: !!vet.mark(),
    title: tt && { name: tt.name, r: tt.r },
    rank: A.rank(),
    partner: p && { id: p.id, name: p.name, el: p.el },
    icon: ic && { id: ic.id, max: chara.isMax(ic.id) },
    joined: A.dateStr(joined),
    login: S.login,
    chars: [S.meet, S.charsAll],
    ach: [A.gotCount(), A.TOTAL],
    recs: [
      { app: 'lex', label: 'MagiLex', value: fmt(S.lexQ) + '問' },
      { app: 'yacht', label: 'MagiYacht 最高', value: S.yacht ? fmt(S.yacht) + '点' : '—' },
      { app: 'derby', label: 'MagiDerby 的中', value: fmt(S.derbyHit) + '枚' },
    ],
    coll: chara.list().map((c) => ({ id: c.id, own: chara.owned(c.id), max: chara.isMax(c.id) })),
  };
}

export async function mount(el, { params, go }) {
  await loadCSS(CSS);
  el.classList.add('pf');
  const from = router.currentName();
  const back = () => { if (ROUTES[from]?.tab) history.back(); else go('home', { replace: true }); };
  let tab = TABS.includes(params[0]) ? params[0] : 'ach';
  el.innerHTML = `${decoHTML()}
    <header class="pf-top">
      <button type="button" class="pf-back" data-act="back" aria-label="${t('btn.back')}">${ico('back')}</button>
      <h1>${L('title')}<small>PROFILE</small></h1>
    </header>
    <div class="p-body x-scroll"><div class="pf-wrap">
      <section class="pf-left">
        <div class="pf-card"><img class="pf-img" alt="" hidden><div class="pf-ph" aria-hidden="true"></div></div>
        <div class="pf-btns">
          <button type="button" class="x-btn primary" data-act="save">${ico('share')}${L('save')}</button>
          <button type="button" class="x-btn secondary" data-act="toTitle">${ico('star')}${L('changeTitle')}</button>
        </div>
        <p class="pf-note">${L('saveNote')}</p>
      </section>
      <section class="pf-right">
        <div class="pf-rank"></div>
        <div class="x-seg pf-tabs" role="tablist">${TABS.map((k) => `<button type="button" role="tab" data-tab="${k}">${L('tab.' + k)}<em class="pf-n" hidden></em></button>`).join('')}</div>
        <div class="pf-pane"></div>
      </section>
    </div></div>`;
  const imgEl = el.querySelector('.pf-img');
  const ph = el.querySelector('.pf-ph');
  const pane = el.querySelector('.pf-pane');
  const rankEl = el.querySelector('.pf-rank');
  const scroller = el.querySelector('.p-body');
  let gone = false, url = '', cv = null, drawing = null, again = false;

  // ── ID カード（描き直しは1つずつ・描いているあいだに変わったら、もう1回）──
  async function paintCard() {
    if (drawing) { again = true; return drawing; }
    drawing = (async () => {
      do {
        again = false;
        const I = await import('./idcard.js');
        const d = await cardData();
        const c = await I.draw(d);
        if (gone) return;
        const blob = await I.toBlob(c);
        if (gone || !blob) return;
        cv = c;
        const old = url;
        url = URL.createObjectURL(blob);
        imgEl.src = url;
        imgEl.alt = L('cardAlt', { name: d.name, title: d.title ? d.title.name : '—' });
        imgEl.hidden = false;
        ph.hidden = true;
        if (old) setTimeout(() => URL.revokeObjectURL(old), 1000);
      } while (again && !gone);
    })().catch((e) => console.warn('idcard', e)).finally(() => { drawing = null; });
    return drawing;
  }

  // ── ランク ──
  function paintRank() {
    const r = A.rank();
    const pct = r.next ? Math.round((100 * (r.n - r.at)) / (r.next.at - r.at)) : 100;
    rankEl.className = 'pf-rank rk-' + r.id;
    rankEl.innerHTML = `<div class="pf-rk-b"><small>${L('rank')}</small><b>${esc(r.name)}</b></div>
      <div class="pf-rk-m"><div class="pf-rk-bar"><i style="width:${pct}%"></i></div>
      <small>${r.next ? esc(L('rankNext', { n: r.next.at - r.n, name: r.next.name })) : L('rankTop')}</small></div>`;
  }

  // ── 実績 ──
  function achHTML() {
    const all = A.list();
    const ready = all.reduce((s, a) => s + a.ready, 0);
    return `${ready >= 2 ? `<button type="button" class="x-btn primary block pf-all" data-act="claimAll">${L('claimAll', { n: ready })}</button>` : ''}
      <p class="pf-lead">${L('achLead')}</p>
      ${A.CATS.map((c) => {
        const as = all.filter((a) => a.cat === c.id);
        if (!as.length) return '';
        const icon = c.app ? `<img src="assets/apps/${c.app}-192.webp" alt="">` : ico(c.ico);
        return `<div class="pf-cat"><span class="pf-cat-i">${icon}</span><b>${esc(c.name)}</b><small>${c.en}</small></div>${as.map(achRow).join('')}`;
      }).join('')}`;
  }
  function achRow(a) {
    const comp = !a.next;
    const tgt = a.next || a.tiers[a.tiers.length - 1];
    const prev = a.tiers[tgt.tier - 2];
    const lo = comp ? 0 : prev ? prev.at : 0;
    const pct = comp ? 100 : Math.max(0, Math.min(100, Math.round((100 * (a.val - lo)) / (tgt.at - lo))));
    const pips = a.tiers.map((x) => `<i class="r-${x.r}${x.got ? ' got' : x.ready ? ' rd' : ''}" title="${esc(x.title)}"></i>`).join('');
    const firstReady = a.tiers.find((x) => x.ready);
    const right = firstReady
      ? `<button type="button" class="x-btn primary small" data-claim="${a.id}">${L('recv')}${a.ready > 1 ? `<em>${a.ready}</em>` : ''}</button>`
      : comp ? `<span class="pf-comp">${ico('check')}COMPLETE</span>` : '';
    const showT = firstReady || (comp ? null : tgt);
    return `<div class="pf-a${firstReady ? ' ready' : ''}${comp ? ' comp' : ''}">
      <div class="pf-a-h"><b>${esc(a.name)}</b><span class="pf-pips" aria-label="${a.done}/${a.tiers.length}">${pips}</span></div>
      <small class="pf-a-how">${esc(a.how)}</small>
      <div class="pf-a-bar"><i style="width:${pct}%"></i></div>
      <div class="pf-a-f">
        <span class="pf-a-n"><b>${esc(valText(a, a.val))}</b>${comp ? '' : ` / ${esc(valText(a, tgt.at))}`}</span>
        ${showT ? `<span class="pf-a-g"><span class="pf-tl mini r-${showT.r}">${esc(showT.title)}</span>${reward(showT.items)}</span>` : ''}
        ${right}
      </div>
    </div>`;
  }

  // ── 称号 ──
  const GROUPS = () => [...A.CATS.map((c) => ({ id: c.id, name: c.name })), { id: 'burst', name: 'MagiBurst II' }, { id: 'bond', name: L('tBond') }, { id: 'vet', name: L('tVet') }, { id: 'event', name: L('tEvent') }];
  function titleHTML() {
    const all = A.titles();
    const cur = A.current();
    const got = all.filter((x) => x.got).length;
    return `<div class="pf-now">
        <small>${L('nowTitle')}</small>
        ${cur ? `<span class="pf-tl r-${cur.r} big">${ico('star')}${esc(cur.name)}</span><button type="button" class="x-btn secondary small" data-act="unset">${L('unset')}</button>` : `<span class="pf-none">${L('noTitle')}</span>`}
      </div>
      <p class="pf-lead">${L('titleLead', { n: got, all: all.length })}</p>
      ${GROUPS().map((g) => {
        const ts = all.filter((x) => x.cat === g.id);
        if (!ts.length) return '';
        return `<div class="pf-tg-h">${esc(g.name)}</div><div class="pf-tg">${ts.map((x) => `
          <button type="button" class="pf-tl r-${x.r}${x.got ? '' : ' lock'}${cur && cur.id === x.id ? ' on' : ''}" data-title="${esc(x.id)}" ${x.got ? '' : 'aria-disabled="true"'}>
            ${x.got ? (cur && cur.id === x.id ? ico('check') : ico('star')) : ico('lock')}<span><b>${esc(x.name)}</b><small>${esc(x.from)}</small></span>
          </button>`).join('')}</div>`;
      }).join('')}${framesHTML()}`;
  }
  // ★ 2026-12-16 アイコンのわく（イベントのごほうび）：持っているものは押すと付く・付けているものを押すと外す
  function framesHTML() {
    const fs = ev.allFrames();
    if (!fs.length) return '';
    const on = ev.frame();
    const ic = chara.iconChar();
    const face = ic ? `<img src="${chara.art(ic.id, 'face-96')}" alt="">` : `<span>${ico('user')}</span>`;
    const one = (id, name, from, got) => `
          <button type="button" class="pf-fr${got ? '' : ' lock'}${(on || '') === id ? ' on' : ''}" data-frame="${esc(id)}" ${got ? '' : 'aria-disabled="true"'}>
            <span class="pf-fr-av${id ? ' fr-' + esc(id) : ''}">${face}</span>
            <span class="pf-fr-t"><b>${esc(name)}</b><small>${(on || '') === id ? L('frOn') : got ? '' : ico('lock')}${esc(from)}</small></span>
          </button>`;
    return `<div class="pf-tg-h">${L('frH')}</div><p class="pf-lead">${L('frLead')}</p><div class="pf-frs">${one('', L('frNone'), '', true)}${fs.map((f) => one(f.id, f.name, f.got ? '' : f.from, f.got)).join('')}</div>`;
  }

  // ── 記録 ──
  async function recHTML() {
    const S = A.stats();
    const j = await A.joinedAt();
    const rows = [
      [L('r.joined'), A.dateStr(j)],
      [L('r.login'), fmt(S.login) + '日'],
      [L('r.daily'), fmt(S.daily) + '日'],
      [L('r.chars'), `${S.meet} / ${S.charsAll}人`],
      [L('r.max'), fmt(S.max) + '人'],
      [L('r.bond'), `Lv.${fmt(S.bond)}（${L('r.bondTop')} Lv.${S.bondTop || '—'}）`],
      [L('r.pull'), fmt(S.pull) + '回'],
      [L('r.lexQ'), fmt(S.lexQ) + '問'],
      [L('r.lexM'), fmt(S.lexM) + '問'],
      [L('r.derbyN'), fmt(S.derbyN) + '枚'],
      [L('r.derbyHit'), fmt(S.derbyHit) + '枚'],
      [L('r.derbyBig'), S.derbyBig ? fmt(S.derbyBig) + ' XEVA' : '—'],
      [L('r.party'), fmt(S.party) + '回'],
      [L('r.win'), fmt(S.win) + '回'],
      [L('r.yacht'), S.yacht ? fmt(S.yacht) + '点' : '—'],
      [L('r.yacht1'), S.yacht1 ? fmt(S.yacht1) + '点' : '—'],
      [L('r.yachtY'), fmt(S.yachtY) + '回'],
      [L('r.ach'), `${A.gotCount()} / ${A.TOTAL}`],
    ];
    return `<p class="pf-lead">${L('recLead')}</p><div class="x-card pf-rec">${rows.map(([k, v]) => `<div class="pf-rr"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>`;
  }

  async function paintPane() {
    for (const b of el.querySelectorAll('.pf-tabs [data-tab]')) b.classList.toggle('on', b.dataset.tab === tab);
    const n = A.readyCount();
    const badge = el.querySelector('.pf-tabs [data-tab="ach"] .pf-n');
    badge.hidden = !n;
    badge.textContent = n;
    const html = tab === 'ach' ? achHTML() : tab === 'title' ? titleHTML() : await recHTML();
    if (!gone) pane.innerHTML = html;
  }
  const paintAll = () => { paintRank(); paintPane(); paintCard(); };
  paintAll();
  A.raise().then(async (r) => { if (r) await (await import('../ui/earn.js')).earnCard(r.items, { sub: '実績のごほうびが増えたぶん（前に受け取った段）' }); }).catch(() => {});   // ★ 2026-12-21

  // ── 押したとき ──
  let busy = false;
  async function claim(btn, id) {
    if (busy) return;
    busy = true;
    try {
      const r = id ? await A.claim(id) : await A.claimAll();
      if (!r) { toast(L('claimNone')); return; }
      // 称号は札で（多いときは4つまで＋「ほか n 個」）
      const MAXN = 4;
      const chips = r.titles.slice(0, MAXN).map((x) => `<span class="pf-tl mini r-${x.r}">${esc(x.name)}</span>`).join('');
      const more = r.titles.length > MAXN ? `<small class="pf-more">${esc(L('gotMore', { n: r.titles.length - MAXN }))}</small>` : '';
      const { earnCard } = await import('../ui/earn.js');
      await earnCard(r.items, { sub: `${L('gotTitle', { n: r.titles.length })}<span class="pf-got">${chips}${more}</span>` });
    } finally { busy = false; }
  }
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b || gone) return;
    if (b.dataset.act === 'back') return back();
    if (b.dataset.tab) {
      tab = b.dataset.tab;
      history.replaceState(history.state, '', '#/profile' + (tab === 'ach' ? '' : '/' + tab));   // 画面は開き直さない（タブだけ）
      paintPane();
      const top = rankEl.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
      if (scroller.scrollTop > top) scroller.scrollTop = top;   // 下までスクロールしていたら、タブのすぐ上までもどす
      return;
    }
    if (b.dataset.act === 'toTitle') {
      tab = 'title';
      history.replaceState(history.state, '', '#/profile/title');
      paintPane();
      el.querySelector('.pf-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (b.dataset.act === 'save') {
      if (!cv) await paintCard();
      if (!cv) { toast(L('saveFail')); return; }
      const I = await import('./idcard.js');
      const u = account.current();
      const r = await I.save(cv, `xevarion2-id-${u ? u.id : 'card'}.png`);
      if (r === 'saved') toast(L('saved'));
      if (r === 'fail') toast(L('saveFail'));
      return;
    }
    if (b.dataset.claim) return claim(b, b.dataset.claim);
    if (b.dataset.act === 'claimAll') return claim(b, null);
    if (b.dataset.act === 'unset') { A.setTitle(null); toast(L('unsetDone')); return; }
    if (b.dataset.frame != null) {
      const id = b.dataset.frame;
      const f = ev.allFrames().find((x) => x.id === id);
      if (f && !f.got) { toast(L('lockNote', { from: f.from })); return; }
      if ((ev.frame() || '') === id) return;
      ev.setFrame(id || null);
      toast(id ? L('frSet', { name: f.name }) : L('frUnset'));
      return;
    }
    if (b.dataset.title) {
      const x = A.titleById(b.dataset.title);
      if (!x) return;
      if (!x.got) { toast(L('lockNote', { from: x.from })); return; }
      if (A.current()?.id === x.id) return;
      A.setTitle(x.id);
      toast(L('setDone', { name: x.name }));
    }
  });
  const off = A.onChange(() => { if (!gone) paintAll(); });
  const offFr = [store.on('iconFr', () => { if (!gone && tab === 'title') paintPane(); }), store.on('evGot', () => { if (!gone) paintAll(); })];   // ★ 2026-12-16 わく・イベントの称号
  return () => {
    gone = true;
    off();
    offFr.forEach((f) => f());
    if (url) URL.revokeObjectURL(url);
    scroller.scrollTop = 0;
  };
}

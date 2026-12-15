// XEVARION II — キャラ（図鑑：一覧と詳細）
// ★ 2026-11-25 ご指定（初代の図鑑の II 版）：
//   ・番号（No.1＝美月・core/chara.js の no）・名前で検索（漢字・かな・カナ・英字・番号）・絞り込み（持っている・まだ・完凸・属性）・並び替え（番号・名前・凸）
//   ・アイコンにする（上のバーの顔）・ロビー設定（ホームのメイン・サブ1・サブ2＝portal/lobbyset.js と同じ設定）
//   ・絵は LD なしの絵（banner）。LD（全身・背景なし）はホームのメインを動かすときとロビーだけ
//   ・完凸の子は一覧の絵が光る（.p-mx＝初代の図鑑と同じ金のオーラと光の筋）。凸で見た目は変えない（完凸バナーの「開放」はやめた）
// ・絞り込みと並びは、この端末に覚える（charaView）
import { t, addWords } from '../core/i18n.js';
import * as store from '../core/store.js';
import * as chara from '../core/chara.js';
import * as gacha from '../core/gacha.js';
import { ico } from '../ui/icons.js';
import { esc, bindActs, loadCSS } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { openSheet } from '../ui/sheet.js';
import { headHTML, decoHTML } from './shell.js';
import * as bond from '../core/bond.js';
import * as bondUI from './bond-ui.js';
import { emptyHTML } from './empty.js';

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'chara.artWide': '横長の絵', 'chara.artTall': '縦長の絵',   // ★ 12-15 詳細ページの絵の切りかえ
  'chara.festOver': '期間限定のガチャで出会える子です（いまは開催していません）',
  'chara.search': 'キャラの名前で検索',
  'chara.none': '見つかりませんでした',
  'chara.f.all': 'すべて',
  'chara.f.own': '持っている',
  'chara.f.not': 'まだ',
  'chara.f.max': '完凸',
  'chara.s.no': '番号順',
  'chara.s.name': '名前順',
  'chara.s.awk': '凸の多い順',
  'chara.s.label': '並び替え',
  'chara.count': '{n}人 / {all}人',
  'chara.filter': '絞り込み・並び替え',
  'chara.fOwn': '持っているか',
  'chara.fEl': '属性',
  'chara.fReset': 'リセット',
  'chara.fShow': '{n}人を見る',
  'chara.icon': 'アイコンにする',
  'chara.iconOn': 'アイコン',
  'chara.iconNow': 'アイコンに設定中',
  'chara.iconSet': '{name} をアイコンにしました',
  'chara.main': 'メイン',
  'chara.sub': 'サブ{n}',
  'chara.lobbySet': 'ロビー設定',
  'chara.mainSet': '{name} をホームのメインにしました',
  'chara.subSet': '{name} をホームのサブ{n}にしました',
  'chara.lsNote': 'ホームに出す子（メインは動く・サブは右の2枚）',
  'chara.toMax': '完凸まで あと {n}人',
});

store.define('charaView', { scope: 'device', def: null });

const pips = (n) => `<span class="x-pips">${Array.from({ length: chara.MAX_AWK }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const elChip = (c) => `<span class="x-chip x-el ${c.el}">${ico(c.el)}${chara.ELEMENTS[c.el].en}</span>`;
const stateOf = (id) => (!chara.owned(id) ? t('chara.notOwned') : chara.isMax(id) ? t('chara.max') : t('chara.awk', { n: chara.awk(id) }));
// 検索用：カタカナ→ひらがな・英字は小文字・空白なし
const fold = (s) => String(s || '').toLowerCase().replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60)).replace(/[\s.・]/g, '');
const EL_KEYS = Object.keys(chara.ELEMENTS);

export async function mount(el, { params, go }) {
  await Promise.all([loadCSS('portal/chara.css'), loadCSS(bondUI.CSS)]);   // 図鑑の見た目・FRIENDSHIP と PROFILE（bond.css）は開くときに読む（起動を軽く）
  const id = params[0];
  return id && chara.byId(id) ? detail(el, id, go) : list(el, go);
}

/** ホームのどの枠にいるか（メイン・サブ1・サブ2・なし） */
function slotOf(id) {
  if (chara.partner()?.id === id) return 'main';
  const k = chara.subsChosen().indexOf(id);
  return k >= 0 ? 'sub' + (k + 1) : '';
}
const slotTag = (sl) => (sl === 'main' ? t('chara.main') : sl ? t('chara.sub', { n: sl.slice(3) }) : '');

function list(el, go) {
  const v0 = store.get('charaView') || {};
  const V = { f: ['all', 'own', 'not', 'max'].includes(v0.f) ? v0.f : 'all', el: EL_KEYS.includes(v0.el) ? v0.el : '', s: ['no', 'name', 'awk'].includes(v0.s) ? v0.s : 'no', q: '' };
  const save = () => store.set('charaView', { f: V.f, el: V.el, s: V.s });
  el.innerHTML = `${decoHTML()}${headHTML('chara')}<div class="p-body x-scroll">
      <div class="ch-tools">
        <label class="ch-q">${ico('search')}<input type="search" placeholder="${t('chara.search')}" autocomplete="off" enterkeyhint="search" aria-label="${t('chara.search')}"></label>
        <button type="button" class="ch-lsb" data-act="lobbySet">${ico('swap')}<span>${t('chara.lobbySet')}</span></button>
      </div>
      <div class="ch-bar"></div>
      <div class="ch-list"></div>
    </div>`;
  const box = el.querySelector('.ch-list');
  const barEl = el.querySelector('.ch-bar');
  const qIn = el.querySelector('.ch-q input');

  const pick = () => {
    const q = fold(V.q);
    let xs = chara.CHARS.filter((c) => {
      const own = chara.owned(c.id);
      if (V.f === 'own' && !own) return false;
      if (V.f === 'not' && own) return false;
      if (V.f === 'max' && !chara.isMax(c.id)) return false;
      if (V.el && c.el !== V.el) return false;
      return !q || [c.name, c.kana, c.en, c.ver, c.alias, 'no' + c.no, String(c.no)].some((x) => x && fold(x).includes(q));
    });
    if (V.s === 'name') xs = xs.slice().sort((a, b) => a.kana.localeCompare(b.kana, 'ja') || a.no - b.no);
    else if (V.s === 'awk') xs = xs.slice().sort((a, b) => chara.copies(b.id) - chara.copies(a.id) || a.no - b.no);
    return xs;
  };
  // ★ 2026-11-30 ご指定「絞り込みボタンを押して選択して絞り込めるように（いまは画面の外に出てしまうことがある）」：
  //   前は 4つ＋属性5つの札を1行に並べて横にすべらせていた（せまい画面では右の札が見えなかった）→
  //   1行目の「絞り込み・並び替え」ボタンで板を開いて選ぶ。いまの絞り込みは、ボタンの横に小さな札（× で外せる）
  const nOn = () => (V.f !== 'all' ? 1 : 0) + (V.el ? 1 : 0);
  const paintTools = () => {
    const act = [];
    if (V.f !== 'all') act.push(`<button type="button" class="ch-on" data-off="f">${t('chara.f.' + V.f)}${ico('close')}</button>`);
    if (V.el) act.push(`<button type="button" class="ch-on el ${V.el}" data-off="el">${ico(V.el)}${chara.ELEMENTS[V.el].ja}${ico('close')}</button>`);
    barEl.innerHTML = `<button type="button" class="ch-fbtn${nOn() ? ' on' : ''}" data-act="filter">${ico('filter')}<span>${t('chara.filter')}</span>${nOn() ? `<em>${nOn()}</em>` : ''}</button>
      <span class="ch-ons">${act.join('')}${V.s !== 'no' ? `<span class="ch-sortnow">${t('chara.s.' + V.s)}</span>` : ''}</span>
      <span class="ch-cnt"></span>`;
  };
  /** 絞り込み・並び替えの板（選ぶとすぐ一覧に出る・下のボタンで閉じる） */
  const openFilter = () => {
    const opt = (k, v, on, label, cls = '') => `<button type="button" class="chf-o${on ? ' on' : ''} ${cls}" data-${k}="${v}" aria-pressed="${on}">${label}</button>`;
    const body = () => `<div class="chf">
      <div class="chf-h">${t('chara.fOwn')}</div>
      <div class="chf-g g4">${['all', 'own', 'not', 'max'].map((k) => opt('f', k, V.f === k, t('chara.f.' + k))).join('')}</div>
      <div class="chf-h">${t('chara.fEl')}</div>
      <div class="chf-g g3">${opt('el', '', !V.el, t('chara.f.all'))}${EL_KEYS.map((k) => opt('el', k, V.el === k, `${ico(k)}<span><b>${chara.ELEMENTS[k].ja}</b><small>${chara.ELEMENTS[k].en}</small></span>`, 'el ' + k)).join('')}</div>
      <div class="chf-h">${t('chara.s.label')}</div>
      <div class="chf-g g3">${['no', 'name', 'awk'].map((k) => opt('s', k, V.s === k, t('chara.s.' + k))).join('')}</div>
    </div>`;
    const s = openSheet({ title: t('chara.filter'), body: body(), actions: [{ label: t('chara.fReset'), value: 'reset' }, { label: t('chara.fShow', { n: pick().length }), kind: 'primary', value: true }],
      onAction: (a, api) => {
        if (a.value === 'reset') { V.f = 'all'; V.el = ''; V.s = 'no'; apply(); return; }
        api.close();
      } });
    const b = s.el.querySelector('.x-sheet-b');
    const apply = () => {
      save();
      paintTools();
      paint();
      b.innerHTML = body();
      const go = s.el.querySelector('.x-sheet-f .primary');
      if (go) go.textContent = t('chara.fShow', { n: pick().length });
    };
    b.addEventListener('click', (e) => {
      const f = e.target.closest('[data-f]');
      const ek = e.target.closest('[data-el]');
      const sk = e.target.closest('[data-s]');
      if (f) V.f = f.dataset.f;
      else if (ek) V.el = ek.dataset.el;
      else if (sk) V.s = sk.dataset.s;
      else return;
      apply();
    });
  };
  const paint = () => {
    const xs = pick();
    const icon = chara.iconChar()?.id;
    const cnt = barEl.querySelector('.ch-cnt');
    if (cnt) cnt.textContent = t('chara.count', { n: xs.length, all: chara.CHARS.length });
    box.innerHTML = xs.length ? xs.map((c) => {
      const own = chara.owned(c.id);
      const sl = own ? slotOf(c.id) : '';
      return `<button type="button" class="ch-card ${c.el}${own ? '' : ' no'}" data-act="open" data-id="${c.id}">
        <div class="pic${chara.isMax(c.id) ? ' p-mx x-fx' : ''}"><img class="x-sk" src="${chara.art(c.id, 'banner-470')}" alt="" decoding="async" loading="lazy">
          <i class="ch-no">${t('chara.no', { n: c.no })}</i><span class="ch-elm">${ico(c.el)}</span>
          ${own ? '' : `<span class="ch-lock">${ico('lock')}</span>`}${bond.isBirthday(c.id) ? '<i class="ch-cake" role="img" aria-label="誕生日">🎂</i>' : ''}
          <span class="ch-tags">${sl ? `<em>${slotTag(sl)}</em>` : ''}${own && icon === c.id ? `<em class="ic">${t('chara.iconOn')}</em>` : ''}${chara.LIVE_BETA.has(c.id) ? '<em class="lvb">LIVE β</em>' : ''}</span></div>
        <div class="inf"><small>${c.en}</small><b>${esc(c.name)}</b>
          <div class="row">${own ? pips(chara.awk(c.id)) : ''}<span class="x-chip">${stateOf(c.id)}</span></div></div>
      </button>`;
    }).join('') : `<div class="ch-none">${emptyHTML('none', t('chara.none'))}</div>`;   // ★ 2026-12-01 段階5：メインの子のひとこと
  };
  paintTools();
  paint();
  // いまの絞り込みの札の × で、その絞り込みだけ外す
  const onTools = (e) => {
    const off = e.target.closest('[data-off]');
    if (!off) return;
    if (off.dataset.off === 'f') V.f = 'all'; else V.el = '';
    save();
    paintTools();
    paint();
  };
  el.addEventListener('click', onTools);
  qIn.addEventListener('input', () => { V.q = qIn.value; paint(); });
  const offs = [chara.onChange(paint), bindActs(el, {
    open: (b) => go('chara/' + b.dataset.id),
    filter: () => openFilter(),
    lobbySet: () => import('./lobbyset.js').then((m) => m.openLobbySet()),
  })];
  return () => { el.removeEventListener('click', onTools); offs.forEach((f) => f()); };
}

// ★ 2026-12-15 横長の絵（art/chara/<id>/wide.png → assets/chara/<id>/wide-1600・800）がある子。足したらここにも
const WIDE_ART = new Set(['miduki', 'yuzuha', 'minase', 'sui', 'mana', 'miduki-xmas', 'mana-xmas', 'sana', 'yuduki', 'rion']);

let artMode = null;   // 詳細ページの絵：null／'wide'＝横長（基本）・'tall'＝ボタンで縦長を選んだ（アプリを開いているあいだ覚える）

function detail(el, id, go) {
  const c = chara.byId(id);
  el.innerHTML = `
    <button type="button" class="ch-back" data-act="back" aria-label="${t('btn.back')}">${ico('back')}</button>
    <div class="p-body x-scroll"><div class="ch-edge ${c.el}" aria-hidden="true"></div><div class="ch-det-art ${c.el}"></div><div class="ch-det"></div></div>`;
  // ★ 2026-12-15 ご指摘（iPhone）「キャラ詳細の絵の上がぼやけて、キャラが半分くらい隠れる」→ .ch-edge（chara.css）
  const artEl = el.querySelector('.ch-det-art');
  const det = el.querySelector('.ch-det');
  const paint = () => {
    const own = chara.owned(id);
    const max = chara.isMax(id);
    const isIcon = chara.iconChar()?.id === id;
    const sl = own ? slotOf(id) : '';
    // ★ 2026-12-15 ご指定「横長の画像を、キャラを押した詳細ページで（PC は横長）」＋「iPhone などでも見られるように」：
    //   ★ さらに「スマホでもすべてで横長を基本に」→ どの画面でもはじめは横長（wide-*）。絵の右下のボタンで縦長（banner-940）にも切りかえられる
    const hasWide = WIDE_ART.has(id);
    const wd = hasWide && artMode !== 'tall';
    artEl.classList.toggle('wd', wd);
    artEl.innerHTML = `<img class="x-sk${own ? '' : ' no'}" src="${chara.art(id, wd ? 'wide-1600' : 'banner-940')}"${wd ? ` srcset="${chara.art(id, 'wide-800')} 800w, ${chara.art(id, 'wide-1600')} 1600w" sizes="100vw"` : ''} alt="${esc(c.name)}">`
      + (hasWide ? `<button type="button" class="ch-artsw" data-act="artSw">${wd ? t('chara.artTall') : t('chara.artWide')}</button>` : '');
    const state = !own ? t('chara.notOwned') : max ? t('chara.max') : t('chara.toMax', { n: chara.MAX_COPIES - chara.copies(id) });
    // ★ 2026-11-29 その子が出るガチャ（期間限定のフェスの子は札を出す・期間が終わっていたらガチャのボタンは出さない）
    const g = gacha.gachaOf(id);
    const gOpen = !!g && gacha.isOpen(g);
    const festChip = g && g.kind === 'fest' ? `<span class="x-chip ch-fest">${esc(g.name)}</span>` : '';
    const slotBtn = (k, label) => `<button type="button" class="ch-slot${sl === k ? ' on' : ''}" data-act="slot" data-k="${k}" aria-pressed="${sl === k}">${label}</button>`;
    det.innerHTML = `
      <div class="en">${t('chara.no', { n: c.no })}　${c.en}　${esc(c.kana)}</div>
      <h2>${esc(c.name)}</h2>
      <div class="row">${elChip(c)}<span class="x-chip">${chara.ELEMENTS[c.el].ja}</span>${own ? pips(chara.awk(id)) : ''}<span class="x-chip">${state}</span>${festChip}</div>
      <div class="acts">
        ${!own ? (gOpen ? `<button type="button" class="x-btn primary" data-act="gacha">${ico('gacha')}${esc(g.kind === 'fest' ? g.name : t('tab.gacha'))}</button>` : `<p class="ch-note">${t('chara.festOver')}</p>`)
          : `<button type="button" class="x-btn secondary" data-act="lobby">${ico('door')}${t('chara.lobby')}</button>
             <button type="button" class="x-btn ${isIcon ? 'secondary' : 'primary'}" data-act="icon" ${isIcon ? 'disabled' : ''}>${ico('user')}${isIcon ? t('chara.iconNow') : t('chara.icon')}</button>`}
      </div>
      ${own ? `<div class="ch-h">LOBBY</div>
        <div class="ch-slots" role="group" aria-label="${t('chara.lobbySet')}">${slotBtn('main', t('chara.main'))}${slotBtn('sub1', t('chara.sub', { n: 1 }))}${slotBtn('sub2', t('chara.sub', { n: 2 }))}</div>
        <p class="ch-note">${t('chara.lsNote')}</p>
        <div class="ch-h">TALK</div><ul class="ch-lines">${bond.talkList(id).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
      ${bondUI.sectionHTML(id)}`;   // ★ 2026-11-30 段階3：なかよし度（FRIENDSHIP）・プロフィール（誕生日・Lv.5 で好きなもの／苦手なもの）
  };
  paint();
  const offs = [
    chara.onChange(paint),
    bond.onChange(paint),
    bindActs(el, {
      back: () => go('chara'),
      artSw() { artMode = artEl.classList.contains('wd') ? 'tall' : 'wide'; paint(); },
      letter: () => bondUI.openLetter(id),
      gacha: () => { const g = gacha.gachaOf(id); go(g ? 'gacha/' + g.id : 'gacha'); },
      lobby: () => go('lobby/' + id),
      icon() { chara.setIcon(id); toast(t('chara.iconSet', { name: c.name })); },
      slot(b) {
        const k = b.dataset.k;
        if (k === 'main') { chara.setPartner(id); toast(t('chara.mainSet', { name: c.name })); return; }
        const n = k === 'sub1' ? 1 : 2;
        if (chara.setSub(n - 1, id)) toast(t('chara.subSet', { name: c.name, n }));
        else toast(t('ls.cant'));
      },
    }),
  ];
  return () => offs.forEach((f) => f());
}

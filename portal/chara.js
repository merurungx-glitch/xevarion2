// XEVARION II — キャラ（図鑑：一覧と詳細）
// ★ 2026-11-25 ご指定（初代の図鑑の II 版）：
//   ・番号（No.1＝美月・core/chara.js の no）・名前で検索（漢字・かな・カナ・英字・番号）・絞り込み（持っている・まだ・完凸・属性）・並び替え（番号・名前・凸）
//   ・アイコンにする（上のバーの顔）・ロビー設定（ホームのメイン・サブ1・サブ2＝portal/lobbyset.js と同じ設定）
//   ・絵は LD なしの絵（banner）。LD（全身・背景なし）はホームのメインを動かすときとロビーだけ
//   ・完凸の子は一覧の絵が光る（.p-mx＝初代の図鑑と同じ金のオーラと光の筋）。凸で見た目は変えない（完凸バナーの「開放」はやめた）
// ★ 2026-12-16 ご指定「キャラタブとキャラ詳細画面の刷新（イメージは添付）・PC と iPhone などで分けてもいいかも」：
//   ・一覧＝黒いふちの縦長のカード（右上に属性・左下に凸のひし形・右下になかよし度の Lv）。名前はカードの下
//   ・★ 同日 ご指定「一覧からキャラ詳細を開く行為は、ひとつ前と同じに」「キャラタブを押したとき必ずキャラ一覧をはじめに表示」
//     → PC の右の板（選んだ子の絵と名札）はやめた。どの画面も、一覧（全幅）→ 押すとすぐ詳細
//   ・詳細＝絵の下に黒い名札（名前・属性・凸・なかよし度）。PC は名札を絵に重ね、下を2列（ロビー・会話／なかよし度・プロフィール）
// ★ 2026-12-16 ご指定（2回目）「凸は MagiCadenza と同じ L 字で少し大きく・属性のマークは MagiCadenza と同じもの・キャラ詳細のデザインイメージを添付」：
//   ・凸＝L 字のひし形3つ（左下の角→右→上の順に光る＝MagiCadenza の .awk と同じ）。属性＝MagiCadenza の丸いマーク（assets/ui/el-*.webp に写した）
//   ・詳細＝絵を画面いっぱい・左に顔の列（ほかの子へ）とメニュー（詳細・なかよし・会話・ロビー）・右上に名前（L 字の凸と属性）と数字の板・右下になかよし度のレベル。
//     スマホは、絵 → 顔の列 → 名前 → メニュー → 中身の順にたてに並べる（レベルは絵の右下）
// ・絞り込みと並びは、この端末に覚える（charaView）
import { t, addWords } from '../core/i18n.js';
import * as store from '../core/store.js';
import * as chara from '../core/chara.js';
import * as gacha from '../core/gacha.js';
import { ico } from '../ui/icons.js';
import { esc, fmt, bindActs, loadCSS } from '../ui/dom.js';
import { anim } from '../ui/fx.js';
import * as daily from '../core/daily.js';
import { toast } from '../ui/toast.js';
import { openSheet } from '../ui/sheet.js';
import { headHTML, decoHTML } from './shell.js';
import * as bond from '../core/bond.js';
import * as level from '../core/level.js';
import * as wallet from '../core/wallet.js';
import * as bondUI from './bond-ui.js';
import { emptyHTML } from './empty.js';
import * as grow from './grow.js';   // ★ 2026-12-21 スキルレベル・限界突破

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
  'chara.f.fav': 'お気に入り', 'chara.s.fav': 'お気に入りが先', 'chara.favOn': '{name} をお気に入りに登録しました', 'chara.favOff': '{name} をお気に入りから外しました', 'chara.favNone': 'お気に入りの子は、まだいません。キャラの画面で、名前の右のハートを押すと登録できます',   // ★ 12-22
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
  'chara.bondLv': 'なかよし',
  'chara.lvNote': 'カードの数字は、キャラのレベルです（MagiBurst II・MagiCadenza などで共通）',
  'chara.s.lv': 'レベルの高い順',
  // ★ 2026-12-18 キャラのレベル（core/level.js）
  'cd.t.level': '育成', 'cd.s.lv': 'レベル', 'cd.toLevel': '育成する（レベル・スキル・凸）',
  'lv.next': 'つぎの Lv まで {n}', 'lv.max': 'レベル最大です', 'lv.bottle': 'レベルアップクリスタル', 'lv.have': '持っている数 {n}個・1個で経験値 {e}',
  'lv.use': '使う数', 'lv.go': '{n}個使ってレベルを上げる', 'lv.go1': '{n}個使う', 'lv.go0': 'レベルアップクリスタルがありません', 'lv.gain': '経験値 +{n}', 'lv.done': 'Lv.{a} → Lv.{b} に上がりました！', 'lv.exp': '経験値 +{n}',
  'lv.how': '育成アイテムの手に入れ方', 'lv.h.event': 'イベント・MagiBurst II', 'lv.h.eventN': 'ルーレットやクエストのはじめての宝', 'lv.h.play': 'アプリで遊ぶ（MagiLex は10問ごと）', 'lv.h.lex': 'MagiLex で習得', 'lv.h.lexN': '完全習得でクリスタル2個・確認テスト全問正解で書1冊・合格10セットごとにかけら1個', 'lv.h.ms': 'ミッション', 'lv.h.log': 'ログインボーナス', 'lv.h.shop': 'ショップ',
  'lv.h.playN': 'クリスタル 今日 {n} / {m}個・{k}回ごとに書1冊', 'lv.h.msN': '今日の3つ：クリスタル{a}・書{c}<br>今週の3つ：クリスタル{b}・書{d}・かけら{e}', 'lv.h.logN': 'クリスタルは毎日・書は3日目と6日目・かけらは7日目', 'lv.h.shopN': '育成素材セット・限界突破セット',
  'lv.note': 'このレベルは、MagiBurst II・MagiCadenza などのアプリで共通です。クリスタルのほか、バトルに出た子と、アプリで遊んだときのメインの子にも経験値が入ります。',
  // ★ 2026-12-16 詳細のメニューと数字の板
  'cd.t.info': '詳細', 'cd.t.kit': '性能', 'cd.t.bond': 'なかよし', 'cd.t.talk': '会話', 'cd.t.lobby': 'ロビー',
  'cd.s.bond': 'なかよし Lv', 'cd.s.awk': '凸', 'cd.s.copies': '持っている数', 'cd.s.bday': '誕生日', 'cd.s.slot': 'ホーム',
  'cd.prof': 'なかよし度とプロフィールを見る', 'cd.notYet': 'まだ出会っていません', 'cd.others': 'ほかの子', 'cd.max': 'MAX', 'cd.none': '—',
  'cd.lvLabel': 'レベル',
});

store.define('charaView', { scope: 'device', def: null });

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

/** ★ 2026-12-16 凸のひし形（3つ・凸の数だけ金）。★ 同日 ご指定「MagiCadenza と同じ L 字で少し大きく」：左下の角→右→上の順に光る（並べ方は chara.css の .cc-dia） */
//  ★ 2026-12-18 ご指定「1凸では左下・2凸のときは左下を空けて斜めに」：1凸＝左下・2凸＝左下をあけて斜めの2つ（左上と右下）・3凸＝全部（MagiCadenza の awkL と同じ決まり）
const diaOn = (n, i) => (n === 2 ? i > 0 : i < n);
const dia = (n) => `<span class="cc-dia" role="img" aria-label="${n}凸">${Array.from({ length: chara.MAX_AWK }, (_, i) => `<i class="${diaOn(n, i) ? 'on' : ''}"></i>`).join('')}</span>`;
/** ★ 2026-12-16 ご指定「属性のマークは MagiCadenza と同じもの」：丸い金のふちのマーク（apps/cadenza/img/icon/el-*.webp の写し） */
const elImg = (el, cls = '') => `<img class="el-ic${cls ? ' ' + cls : ''}" src="assets/ui/el-${el}.webp" alt="${chara.ELEMENTS[el].en}" decoding="async">`;
/** ★ 2026-12-16 一覧のカード（黒いふち・右上に属性・左下に凸・右下になかよし度の Lv・名前はカードの下） */
function cardHTML(c, icon) {
  const own = chara.owned(c.id);
  const sl = own ? slotOf(c.id) : '';
  // 札は2つまで（顔にかからないように）：ホームの枠（なければアイコン）・LIVE β か「未完成版」（★ 12-17）
  const tags = `${sl ? `<em>${slotTag(sl)}</em>` : own && icon === c.id ? `<em class="ic">${t('chara.iconOn')}</em>` : ''}${chara.LIVE_BETA.has(c.id) ? '<em class="lvb">LIVE β</em>' : chara.ART_WIP.has(c.id) ? `<em class="wip">${chara.WIP_LABEL}</em>` : ''}`;
  return `<button type="button" class="cc ${c.el}${own ? '' : ' no'}" data-act="open" data-id="${c.id}" aria-label="${esc(c.name)}（${stateOf(c.id)}）">
      <span class="cc-fr${chara.isMax(c.id) ? ' p-mx x-fx' : ''}"><img class="x-sk" src="${chara.art(c.id, 'banner-470')}" alt="" decoding="async" loading="lazy"><span class="cc-sh"></span>
        ${elImg(c.el, 'cc-el')}${chara.isFav(c.id) ? `<i class="cc-fv" role="img" aria-label="${t('chara.f.fav')}">${ico('heart')}</i>` : ''}${tags ? `<span class="cc-tags">${tags}</span>` : ''}
        ${own ? '' : `<span class="cc-lock">${ico('lock')}</span>`}${bond.isBirthday(c.id) ? '<i class="ch-cake" role="img" aria-label="誕生日">🎂</i>' : ''}
        ${own ? `<span class="cc-ft">${dia(chara.awk(c.id))}<b class="cc-lv"><small>Lv</small>${level.level(c.id)}</b></span>` : ''}</span>
      <span class="cc-nm"><small>${t('chara.no', { n: c.no })}</small><b>${esc(c.base ? chara.byId(c.base).name : c.name)}</b>${c.ver ? `<em>${esc(c.ver)}</em>` : ''}</span>
    </button>`;
}

function list(el, go) {
  const v0 = store.get('charaView') || {};
  const V = { f: ['all', 'own', 'not', 'max', 'fav'].includes(v0.f) ? v0.f : 'all', el: EL_KEYS.includes(v0.el) ? v0.el : '', s: ['no', 'name', 'awk', 'lv', 'fav'].includes(v0.s) ? v0.s : 'no', q: '' };
  const save = () => store.set('charaView', { f: V.f, el: V.el, s: V.s });
  el.innerHTML = `${decoHTML()}${headHTML('chara')}<div class="p-body x-scroll"><div class="ch-wrap"><div class="ch-main">
      <div class="ch-tools">
        <label class="ch-q">${ico('search')}<input type="search" placeholder="${t('chara.search')}" autocomplete="off" enterkeyhint="search" aria-label="${t('chara.search')}"></label>
        <button type="button" class="ch-lsb" data-act="lobbySet">${ico('swap')}<span>${t('chara.lobbySet')}</span></button>
      </div>
      <div class="ch-bar"></div>
      <div class="ch-list"></div>
      <p class="ch-lvnote">${t('chara.lvNote')}</p>
    </div></div></div>`;
  const box = el.querySelector('.ch-list');
  const barEl = el.querySelector('.ch-bar');
  const qIn = el.querySelector('.ch-q input');

  const pick = () => {
    const q = fold(V.q);
    let xs = chara.list().filter((c) => {
      const own = chara.owned(c.id);
      if (V.f === 'own' && !own) return false;
      if (V.f === 'not' && own) return false;
      if (V.f === 'max' && !chara.isMax(c.id)) return false;
      if (V.f === 'fav' && !chara.isFav(c.id)) return false;
      if (V.el && c.el !== V.el) return false;
      return !q || [c.name, c.kana, c.en, c.ver, c.alias, 'no' + c.no, String(c.no)].some((x) => x && fold(x).includes(q));
    });
    if (V.s === 'name') xs = xs.slice().sort((a, b) => a.kana.localeCompare(b.kana, 'ja') || a.no - b.no);
    else if (V.s === 'lv') xs = xs.slice().sort((a, b) => Number(chara.owned(b.id)) - Number(chara.owned(a.id)) || level.level(b.id) - level.level(a.id) || a.no - b.no);
    else if (V.s === 'fav') xs = xs.slice().sort((a, b) => Number(chara.isFav(b.id)) - Number(chara.isFav(a.id)) || a.no - b.no);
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
    if (V.el) act.push(`<button type="button" class="ch-on el ${V.el}" data-off="el">${elImg(V.el)}${chara.ELEMENTS[V.el].ja}${ico('close')}</button>`);
    barEl.innerHTML = `<button type="button" class="ch-fbtn${nOn() ? ' on' : ''}" data-act="filter">${ico('filter')}<span>${t('chara.filter')}</span>${nOn() ? `<em>${nOn()}</em>` : ''}</button>
      <span class="ch-ons">${act.join('')}${V.s !== 'no' ? `<span class="ch-sortnow">${t('chara.s.' + V.s)}</span>` : ''}</span>
      <span class="ch-cnt"></span>`;
  };
  /** 絞り込み・並び替えの板（選ぶとすぐ一覧に出る・下のボタンで閉じる） */
  const openFilter = () => {
    const opt = (k, v, on, label, cls = '') => `<button type="button" class="chf-o${on ? ' on' : ''} ${cls}" data-${k}="${v}" aria-pressed="${on}">${label}</button>`;
    const body = () => `<div class="chf">
      <div class="chf-h">${t('chara.fOwn')}</div>
      <div class="chf-g g3">${['all', 'fav', 'own', 'not', 'max'].map((k) => opt('f', k, V.f === k, t('chara.f.' + k))).join('')}</div>
      <div class="chf-h">${t('chara.fEl')}</div>
      <div class="chf-g g3">${opt('el', '', !V.el, t('chara.f.all'))}${EL_KEYS.map((k) => opt('el', k, V.el === k, `${elImg(k)}<span><b>${chara.ELEMENTS[k].ja}</b><small>${chara.ELEMENTS[k].en}</small></span>`, 'el ' + k)).join('')}</div>
      <div class="chf-h">${t('chara.s.label')}</div>
      <div class="chf-g g4 s">${['no', 'fav', 'name', 'awk', 'lv'].map((k) => opt('s', k, V.s === k, t('chara.s.' + k))).join('')}</div>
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
    if (cnt) cnt.textContent = t('chara.count', { n: xs.length, all: chara.list().length });
    box.innerHTML = xs.length ? xs.map((c) => cardHTML(c, icon)).join('')
      : `<div class="ch-none">${emptyHTML('none', t(V.f === 'fav' && !chara.favs().length ? 'chara.favNone' : 'chara.none'))}</div>`;   // ★ 2026-12-01 段階5：メインの子のひとこと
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
    // ★ 2026-12-16 ご指定「一覧からキャラ詳細を開く行為は、ひとつ前と同じに」：どの画面でも、押せばすぐ詳細
    open: (b) => go('chara/' + b.dataset.id),
    filter: () => openFilter(),
    lobbySet: () => import('./lobbyset.js').then((m) => m.openLobbySet()),
  })];
  offs.push(level.onChange(paint));
  return () => { el.removeEventListener('click', onTools); offs.forEach((f) => f()); };
}

// ★ 2026-12-15 横長の絵（art/chara/<id>/wide.png → assets/chara/<id>/wide-1600・800）がある子。足したらここにも
//   ★ 2026-12-16 数字＝横長の絵の中の顔の位置（左はし 0〜右はし 1）。PC の詳細で、顔が左のメニューと右の板のあいだに来るように絵を寄せる（chara.css の --fx）
const WIDE_ART = new Map([['miduki', 0.6], ['yuzuha', 0.5], ['minase', 0.62], ['sui', 0.34], ['mana', 0.57], ['miduki-xmas', 0.4], ['mana-xmas', 0.7], ['sana', 0.36], ['yuduki', 0.62], ['yuduki-xmas', 0.66], ['rion', 0.52], ['takina', 0.63], ['chihiro', 0.68]]);

let artMode = null;   // 詳細ページの絵：null／'wide'＝横長（基本）・'tall'＝ボタンで縦長を選んだ（アプリを開いているあいだ覚える）

// ★ 2026-12-16 詳細のメニュー（ご指定のデザインイメージの「詳細・ランク・スコア…」の列にあたるもの）
const TABS = ['info', 'level', 'kit', 'bond', 'talk', 'lobby'];   // ★ 2026-12-18 レベル・性能（portal/kit.js）
const TAB_EN = { info: 'DETAIL', level: 'GROWTH', kit: 'ABILITY', bond: 'FRIENDSHIP', talk: 'TALK', lobby: 'LOBBY' };
let cdTab = 'info';   // アプリを開いているあいだ覚える（ほかの子へ切りかえても同じメニュー）
const wideDet = matchMedia('(min-width: 1000px)');   // 絵を画面いっぱいにして、左右に重ねる幅（chara.css と同じ）

function detail(el, id, go) {
  const c = chara.byId(id);
  // ★ 2026-12-16 ご指定のデザインイメージ：絵を画面いっぱい（cd-stage）・左に顔の列（cd-rail）とメニュー（cd-menu）・右上に名前と中身（cd-panel）・右下になかよし度（cd-lv）
  el.innerHTML = `
    <button type="button" class="ch-back" data-act="back" aria-label="${t('btn.back')}">${ico('back')}</button>
    <div class="p-body x-scroll"><div class="ch-edge ${c.el}" aria-hidden="true"></div>
      <div class="cd ${c.el}"><div class="cd-stage">
        <div class="ch-det-art ${c.el}"></div>
        <svg class="cd-lines" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true"><path d="M-20 520C180 430 300 610 520 500S820 330 1020 410"/><path d="M-20 560C220 470 360 640 560 540S860 400 1020 470"/><path d="M380 620C470 480 640 470 760 380S940 220 1020 240"/></svg>
        <nav class="cd-rail x-scroll" aria-label="${t('cd.others')}"></nav>
        <nav class="cd-menu" role="tablist"></nav>
        <div class="cd-panel"><div class="cd-name"></div><div class="cd-pane"></div></div>
        <div class="cd-lv"></div>
      </div></div></div>`;
  // ★ 2026-12-15 ご指摘（iPhone）「キャラ詳細の絵の上がぼやけて、キャラが半分くらい隠れる」→ .ch-edge（chara.css）
  const artEl = el.querySelector('.ch-det-art');
  const rail = el.querySelector('.cd-rail');
  const menu = el.querySelector('.cd-menu');
  const nameEl = el.querySelector('.cd-name');
  const pane = el.querySelector('.cd-pane');
  const lvEl = el.querySelector('.cd-lv');
  const stage = el.querySelector('.cd-stage');
  const paintArt = () => {
    const own = chara.owned(id);
    // ★ 2026-12-15 ご指定「横長の画像を、キャラを押した詳細ページで」＋「スマホでもすべてで横長を基本に」→ はじめは横長（wide-*）。ボタンで縦長（banner-940）にも
    const hasWide = WIDE_ART.has(id);
    const wd = hasWide && artMode !== 'tall';
    artEl.classList.toggle('wd', wd);
    artEl.classList.toggle('tl', hasWide && !wd);   // ★ 12-17 縦長を選んだとき：枠の高さは横長のまま・絵は全部（chara.css の .tl）
    artEl.classList.toggle('mx', chara.isMax(id));
    if (hasWide) artEl.style.setProperty('--fx', WIDE_ART.get(id));
    // PC：絵の枠は右の板の手前まで（顔が板にかからない）。板の下には同じ絵をぼかして敷く（chara.css の .cd-stage::after）
    // ★ CSS の変数の url() は、使う側の CSS ファイル（portal/chara.css）から見たパスになる → ページから見た絶対の URL にして渡す
    stage.style.setProperty('--cdbg', `url("${new URL(chara.art(id, wd ? 'wide-800' : 'banner-470'), document.baseURI).href}")`);
    artEl.innerHTML = `<img class="x-sk${own ? '' : ' no'}" src="${chara.art(id, wd ? 'wide-1600' : 'banner-940')}"${wd ? ` srcset="${chara.art(id, 'wide-800')} 800w, ${chara.art(id, 'wide-1600')} 1600w" sizes="100vw"` : ''} alt="${esc(c.name)}">`
      + (hasWide ? `<button type="button" class="ch-artsw" data-act="artSw">${wd ? t('chara.artTall') : t('chara.artWide')}</button>` : '');
    // ★ 12-17 もう読みこんである絵は、load を待たずに仮の板（x-sk の光るもよう）を外す（縦長の左右のあきに残って、ぼかした背景をかくしていた）
    const im = artEl.querySelector('img');
    if (im.complete && im.naturalWidth) im.classList.add('x-ld');
  };
  // 左の顔の列：押すとその子の詳細へ（いまの子は大きく）
  const paintRail = () => {
    rail.innerHTML = chara.list().map((x) => `<button type="button" class="cd-face ${x.el}${x.id === id ? ' on' : ''}${chara.owned(x.id) ? '' : ' no'}" data-act="other" data-id="${x.id}" aria-label="${esc(x.name)}"${x.id === id ? ' aria-current="true"' : ''}>
        <span><img src="${chara.art(x.id, 'face-96')}" alt="" loading="lazy" decoding="async"></span></button>`).join('');
    const on = rail.querySelector('.on');
    if (on) requestAnimationFrame(() => { try { on.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) { /* 古いブラウザ */ } });
  };
  // ★ 2026-12-18 レベル：いまの Lv と経験値・ボトルを使う・手に入れ方
  let useN = 1, lvBusy = false;
  function levelHTML(LV) {
    const have = wallet.get().lvup, top = Math.min(have, level.bottlesToMax(id));
    useN = Math.max(1, Math.min(Math.max(1, top), useN));
    const A = level.preview(id, top ? useN : 0), d = level.today();
    const pct = LV.need ? Math.round((100 * LV.exp) / LV.need) : 100;
    const how = (act, ic, name, sub) => `<button type="button" class="cdl-h" data-act="${act}">${ico(ic)}<span><b>${name}</b><small>${sub}</small></span>${ico('next')}</button>`;
    return `<div class="cd-card cdl">
        <div class="cdl-top"><b class="cdl-lv"><small>Lv</small><span data-lvn>${LV.lv}</span><em>/${level.LV_MAX}</em></b>
          <span class="cdl-ex"><i class="cdl-bar"><u style="width:${pct}%"></u></i><small>${LV.need ? t('lv.next', { n: LV.need - LV.exp }) : t('lv.max')}</small></span></div>
        <div class="cdl-it"><img src="assets/ui/lvup-360.webp" alt=""><span><b>${t('lv.bottle')}</b><small>${t('lv.have', { n: fmt(have), e: level.EXP })}</small></span></div>
        ${LV.need && top ? `<div class="cdl-n" role="group" aria-label="${t('lv.use')}"><button type="button" data-act="lvN" data-d="-1" aria-label="1個へらす"${useN <= 1 ? ' disabled' : ''}>−</button><b>${useN}<small>個</small></b><button type="button" data-act="lvN" data-d="1" aria-label="1個ふやす"${useN >= top ? ' disabled' : ''}>＋</button>
            <button type="button" class="q" data-act="lvN" data-d="10"${useN >= top ? ' disabled' : ''}>＋10</button><button type="button" class="q" data-act="lvN" data-d="max"${useN >= top ? ' disabled' : ''}>MAX</button></div>
          <p class="cdl-pv">Lv.${LV.lv}${ico('next')}<b>Lv.${A.lv}</b><small>${t('lv.gain', { n: fmt(useN * level.EXP) })}</small></p>
          <button type="button" class="x-btn primary block" data-act="lvUse">${t(A.lv > LV.lv ? 'lv.go' : 'lv.go1', { n: useN })}</button>` : LV.need ? `<button type="button" class="x-btn secondary block" disabled>${t('lv.go0')}</button>` : ''}
      </div>
      ${grow.html(id)}
      <div class="cd-sec cdl-how"><div class="ch-h">${t('lv.how')}</div>
        ${how('lvApps', 'apps', t('lv.h.play'), t('lv.h.playN', { n: d.b * level.PLAY_BOTTLE, m: level.DAY_BOTTLE * level.PLAY_BOTTLE, k: level.DAY_BOOK }))}
        ${how('lvLex', 'apps', t('lv.h.lex'), t('lv.h.lexN'))}
        ${how('lvMs', 'mission', t('lv.h.ms'), t('lv.h.msN', { a: daily.DAILY_ALL.lvup, b: daily.WEEKLY_ALL.lvup, c: daily.DAILY_ALL.skup, d: daily.WEEKLY_ALL.skup, e: daily.WEEKLY_ALL.limsh }))}
        ${how('lvLog', 'gift', t('lv.h.log'), t('lv.h.logN'))}
        ${how('lvShop', 'shop', t('lv.h.shop'), t('lv.h.shopN'))}
        ${how('lvEv', 'gift', t('lv.h.event'), t('lv.h.eventN'))}
        <p class="ch-note">${t('lv.note')}</p></div>`;
  }
  const paint = () => {
    const own = chara.owned(id);
    const isIcon = chara.iconChar()?.id === id;
    const sl = own ? slotOf(id) : '';
    const g = gacha.gachaOf(id);
    const gOpen = !!g && gacha.isOpen(g);
    const tabs = own ? TABS : ['info', 'kit', 'bond'];   // まだの子は「詳細」「性能」「なかよし（プロフィール）」だけ
    if (!tabs.includes(cdTab)) cdTab = 'info';
    menu.innerHTML = tabs.map((k) => `<button type="button" class="cd-tab${cdTab === k ? ' on' : ''}" role="tab" aria-selected="${cdTab === k}" data-act="tab" data-t="${k}"><b>${t('cd.t.' + k)}</b><small>${TAB_EN[k]}</small></button>`).join('');
    // 名前：左に L 字の凸（一覧のカードと同じひとかたまり・左下の角→右→上）・右に名前と属性の行
    // ★ 2026-12-16 ご指摘「凸の左列の上下のあいだに空間がある」：前は名前の行と属性の行に1つずつ分けて置いていた（行の高さがちがうので離れた）
    const n = own ? chara.awk(id) : 0;
    const festChip = g && g.kind === 'fest' ? `<span class="x-chip ch-fest">${esc(g.name)}</span>` : '';
    nameEl.innerHTML = `<div class="cd-no">${t('chara.no', { n: c.no })}<i></i>${c.en}<i></i>${esc(c.kana)}</div>
      <div class="cd-nm${own ? '' : ' off'}">${dia(n)}<div class="cd-nmr"><h2>${esc(c.base ? chara.byId(c.base).name : c.name)}${c.ver ? `<em>${esc(c.ver)}</em>` : ''}</h2>
        <div class="cd-elrow">${elImg(c.el)}<b>${chara.ELEMENTS[c.el].en}</b><small>${chara.ELEMENTS[c.el].ja}</small><span class="cd-st">${own ? (chara.isMax(id) ? t('chara.max') : t('chara.awk', { n })) : t('chara.notOwned')}</span></div></div>
        <button type="button" class="cd-fv${chara.isFav(id) ? ' on' : ''}" data-act="fav" aria-pressed="${chara.isFav(id)}" aria-label="${t('chara.f.fav')}">${ico('heart')}</button></div>
      ${festChip || chara.LIVE_BETA.has(id) || chara.ART_WIP.has(id) ? `<div class="cd-chips">${festChip}${chara.LIVE_BETA.has(id) ? '<span class="pl-lvb">LIVE β</span>' : ''}${chara.ART_WIP.has(id) ? `<span class="pl-wip">${chara.WIP_LABEL}の絵</span>` : ''}</div>` : ''}`;
    // 右下：キャラのレベル（＋でレベルのメニューへ）★ 2026-12-18 ご指定：なかよし度の Lv から、アプリで共通のレベルに
    const P = bond.progress(id), LV = level.get(id);
    lvEl.innerHTML = own ? `<small>${t('cd.lvLabel')}</small><b>${LV.lv}<em>/${level.LV_MAX}</em></b><button type="button" class="cd-plus" data-act="tab" data-t="level" aria-label="${t('cd.toLevel')}">${ico('plus')}</button>` : '';
    lvEl.hidden = !own;
    const slotBtn = (k, label) => `<button type="button" class="ch-slot${sl === k ? ' on' : ''}" data-act="slot" data-k="${k}" aria-pressed="${sl === k}">${label}</button>`;
    const acts = !own ? (gOpen ? `<button type="button" class="x-btn primary" data-act="gacha">${ico('gacha')}${esc(g.kind === 'fest' ? g.name : t('tab.gacha'))}</button>` : `<p class="ch-note">${t('chara.festOver')}</p>`)
      : `<button type="button" class="x-btn secondary" data-act="lobby">${ico('door')}${t('chara.lobby')}</button>
         <button type="button" class="x-btn ${isIcon ? 'secondary' : 'primary'}" data-act="icon" ${isIcon ? 'disabled' : ''}>${ico('user')}${isIcon ? t('chara.iconNow') : t('chara.icon')}</button>`;
    if (cdTab === 'info') {
      const bd = bond.birthdayOf(id);
      const stat = (icon, v, label) => `<div class="cd-stat"><span class="cd-si">${icon}</span><b>${v}</b><small>${label}</small></div>`;
      const diaIc = '<i class="cd-sdia" aria-hidden="true"></i>';
      pane.innerHTML = (own ? `<div class="cd-card cd-stats">
          ${stat('<i class="x-cur lvup"></i>', `${LV.lv}<em>/${level.LV_MAX}</em>`, t('cd.s.lv'))}
          ${stat(ico('heart'), `${P.lv}<em>/${bond.MAX_LV}</em>`, t('cd.s.bond'))}
          ${stat(diaIc, `${chara.awk(id)}<em>/${chara.MAX_AWK}</em>`, t('cd.s.awk'))}
          ${stat(ico('chara'), `${chara.copies(id)}<em>/${chara.MAX_COPIES}</em>`, t('cd.s.copies'))}
          ${stat(ico('gift'), bd ? `${bd[0]}/${bd[1]}` : t('cd.none'), t('cd.s.bday'))}
          ${stat(ico('home'), sl ? slotTag(sl) : t('cd.none'), t('cd.s.slot'))}
        </div>` : `<div class="cd-card cd-yet">${ico('lock')}<span>${t('cd.notYet')}</span></div>`)
        + (own ? `<button type="button" class="cd-card cd-go lv" data-act="tab" data-t="level"><span class="cd-gi"><i class="x-cur lvup"></i></span><span>${t('cd.toLevel')}</span>${ico('next')}</button>` : '')
        + `<button type="button" class="cd-card cd-go" data-act="tab" data-t="bond"><span class="cd-gi">${ico('heart')}</span><span>${t('cd.prof')}</span>${ico('next')}</button>
        <div class="cd-acts">${acts}</div>
        ${own ? `<p class="cd-talk">「${esc(bond.talkList(id)[0] || '')}」</p>` : ''}`;
    } else if (cdTab === 'level') {
      pane.innerHTML = levelHTML(LV);
    } else if (cdTab === 'kit') {
      if (!pane.querySelector('.kt')) pane.innerHTML = '';
      import('./kit.js').then((m) => m.paintKit(pane, id, go, () => cdTab === 'kit' && pane.isConnected));
    } else if (cdTab === 'bond') {
      pane.innerHTML = `<div class="cd-sec">${bondUI.sectionHTML(id)}</div>`;   // ★ 2026-11-30 段階3：なかよし度（FRIENDSHIP）・プロフィール
    } else if (cdTab === 'talk') {
      pane.innerHTML = `<div class="cd-sec"><div class="ch-h">TALK</div><ul class="ch-lines">${bond.talkList(id).map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>`;
    } else {
      pane.innerHTML = `<div class="cd-sec"><div class="ch-h">LOBBY</div>
        <div class="ch-slots" role="group" aria-label="${t('chara.lobbySet')}">${slotBtn('main', t('chara.main'))}${slotBtn('sub1', t('chara.sub', { n: 1 }))}${slotBtn('sub2', t('chara.sub', { n: 2 }))}</div>
        <p class="ch-note">${t('chara.lsNote')}</p><div class="cd-acts">${acts}</div></div>`;
    }
  };
  paintArt();
  paintRail();
  paint();
  const offs = [
    chara.onChange(() => { paintArt(); paintRail(); paint(); }),
    bond.onChange(paint),
    level.onChange(() => { if (!lvBusy) paint(); }),
    daily.onChange(() => { if (cdTab === 'level' && !lvBusy) paint(); }),
    bindActs(el, {
      lvN(b) {
        const top = Math.min(wallet.get().lvup, level.bottlesToMax(id));
        useN = b.dataset.d === 'max' ? top : b.dataset.d === '10' && useN === 1 ? 10 : useN + Number(b.dataset.d);
        paint();
      },
      lvUse() {
        if (lvBusy) return;
        lvBusy = true;   // 書いたあとの描きなおしを1回にまとめる
        let r = null;
        try { r = level.useBottles(id, useN); } finally { lvBusy = false; }
        useN = 1;
        paint();
        if (!r) return;
        toast(r.to > r.from ? t('lv.done', { a: r.from, b: r.to }) : t('lv.exp', { n: fmt(r.n * level.EXP) }));
        const b = pane.querySelector('.cdl-lv');
        if (!b) return;
        const R = b.getBoundingClientRect();
        import('../ui/earn.js').then((m) => m.sparkle(R.left + R.width / 2, R.top + R.height / 2, r.to > r.from ? 20 : 8)).catch(() => {});
        if (r.to > r.from) anim(b, [{ scale: 1 }, { scale: 1.25 }, { scale: 1 }], { d: 420 });
      },
      lvApps: () => go('apps'),
      lvLex: () => go('app/lex'),   // ★ 2026-12-26 MagiLex の育成素材
      lvMs: () => import('./missions.js').then((m) => m.openMissions()),
      lvLog: () => import('./logbo.js').then((m) => m.openLogbo()),
      lvShop: () => go('shop'),
      lvEv: () => import('../core/event.js').then((e) => go(e.active() ? 'event' : 'app/burst')),
      ...grow.acts(id, paint, (sel) => {
        const b = pane.querySelector(sel);
        if (!b) return;
        const R = b.getBoundingClientRect();
        import('../ui/earn.js').then((m) => m.sparkle(R.left + R.width / 2, R.top + R.height / 2, 20)).catch(() => {});
        anim(b, [{ scale: 1 }, { scale: 1.3 }, { scale: 1 }], { d: 420 });
      }, go),
      back: () => go('chara'),
      other(b) { if (b.dataset.id !== id) go('chara/' + b.dataset.id, { replace: true }); },
      tab(b) {
        cdTab = b.dataset.t;
        paint();
        // スマホ：中身が見えるところまで（メニューの上へ）
        if (!wideDet.matches) { try { menu.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { /* 古いブラウザ */ } }
      },
      artSw() { artMode = artEl.classList.contains('wd') ? 'tall' : 'wide'; paintArt(); },
      letter: () => bondUI.openLetter(id),
      gacha: () => { const g = gacha.gachaOf(id); go(g ? 'gacha/' + g.id : 'gacha'); },
      lobby: () => go('lobby/' + id),
      fav() { const on = chara.toggleFav(id); toast(t(on ? 'chara.favOn' : 'chara.favOff', { name: c.name })); const b = nameEl.querySelector('.cd-fv'); if (on) b?.animate?.([{ transform: 'scale(.6)' }, { transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); },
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

// XEVARION II — ホーム
// ★ 2026-12-09 ご回答（相談ボード 第9回のアンケート）＝案A ステージ：テラスに立つパートナー（動く）が画面いっぱい・機能は画面のふちに
//   iPhone：上＝自分の札・お金／左＝ガチャの看板・季節と誕生日の札／右＝ショップ・ミッション・メール・お知らせ（丸いメダル・数の札）／
//          下＝名前・なかよし度・サブ2人・ロビー設定・ロビー → アプリの列（ロゴの輪と同じ色の弧）→ 下のタブ
//   iPad 縦：同じ並びを大きく／PC・iPad 横：いただいた横長の背景（ロビー背景横）・左下に大きな名前・右の列に看板と4つの札（説明つき）・下にアプリの板
//   夜明け前・日の出・昼・夕方・夜で景色が変わる（★ 2026-12-28 いただいた絵・portal/scene-bg.js。「いつも昼」の設定あり）・花びらが舞う（portal/drift.js・省電力では止まる）・PC はマウスで景色が少し動く
//   （前の E2 BLOOM POSTER＝3人の絵を斜めに重ねたポスター〔2026-11-24〜12-09〕はやめた）
// ★ 絵の決まり：パートナーは portal/live.js で動く（見えていない・3分さわらない・アプリ中・省電力では止まる）。サブの2人は顔
import { t, addWords } from '../core/i18n.js';
import * as chara from '../core/chara.js';
import { newChars, freshChars, active as activeGachas, gachaOf, lastMinute, tickets, orbit, canExchange, onTickets } from '../core/gacha.js';
import * as wallet from '../core/wallet.js';
import * as power from '../core/power.js';
import { ico } from '../ui/icons.js';
import { esc, fmt, bindActs, loadCSS } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { topbarHTML, bindTopbar } from './shell.js';
import { APPS, appById } from './routes.js';
import { onSign, leftStr } from './derby-sign.js';
import { onCount } from './link-sign.js';   // ★ 2026-12-24 MagiLink の未読
import * as daily from '../core/daily.js';
import * as ev from '../core/event.js';   // ★ 2026-12-15 月替わりのイベント
import { openLogbo } from './logbo.js';
import { openMissions } from './missions.js';
import * as mail from '../core/mail.js';
import * as bond from '../core/bond.js';
import { heartsHTML, gainFx } from './bond-ui.js';
import { drift } from './drift.js';
import { sceneNow, swapPic, UME } from './scene-bg.js';   // ★ 2026-12-28 時間帯とお正月の景色
import * as prefs from '../core/prefs.js';
import * as store from '../core/store.js';
import { serverNow } from '../core/clock.js';
import { openSheet } from '../ui/sheet.js';
import { sayHTML } from '../ui/say.js';   // セリフの吹き出し（<x-say>）
import { nextDebut } from './debut-data.js';   // ★ 2026-12-30 新キャラの登場の演出

/* ★ 2026-12-10 ご指定「ホームの表示されている5つのアプリで MagiChainParty の場所を MagiYacht と交換」：
   ホームのアプリの列だけの並び（アプリの画面などの並びは routes.js の APPS のまま）。ここに無いアプリ（あとで足したもの）は後ろに APPS の順で */
const HOME_ORDER = ['lex', 'link', 'music', 'derby', 'burst', 'cadenza', 'quiz', 'shift', 'yacht', 'chain'];   // ★ 12-25 ご指定：Quiz↔Burst・Cadenza↔Quiz・12-24 Quiz↔Link・12-15 ご指定の入れかえ3回（Yacht↔Cadenza・Shift↔Cadenza・Yacht↔GuraPlate）→ Gura は残りのアプリの並びで最後
const homeApps = () => HOME_ORDER.map(appById).filter(Boolean).concat(APPS.filter((a) => !HOME_ORDER.includes(a.id)));

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'home.sites': '公式サイト',
  'home.all': 'すべて',
  'home.lobby': 'ロビー',
  'home.toGacha': 'ガチャへ',
  'home.noPartner': 'ガチャでパートナーを迎えよう',
  'home.notYet': '未所持',
  'home.talk': '{name} と話す',
  'home.bbFest': '期間限定 あと{t}',
  'home.bbNew': '新キャラ参戦中',
  'home.bbOn': '開催中',
  'home.bbHalf': '半周年キャンペーン',
  'home.bbEv': 'イベント開催中',
  'home.bbDoom': '滅絶級クエスト',
  'home.days': '{n}日',
  'home.hours': '{n}時間',
  'bond.bdChip': '今日は{name}の誕生日',
  'bond.pbChip': 'あなたの誕生日',
  'derby.sale': '発売中',
  'derby.left': 'あと{t}',
  'derby.res': '結果 {n}',
  'ms.homeSub': '今日 {d}/{dn}・今週 {w}/{wn}',
  'shop.homeTk': 'ゴールド {g}枚・シルバー {s}枚',
  'shop.homeEx': '好きな子と交換できます',
  'shop.homeOrb': 'オービットを引きかえられます',
  'shop.homeDt': '今日のガチャチケットがあります',
});

/** PC・iPad 横（左のメニューの形と同じ幅の決まり＝ui/components.css） */
const WIDE = matchMedia('(min-width: 1024px) and (orientation: landscape), (min-width: 1200px)');
/** 期間限定のガチャの残り（「16日」「5時間」） */
function leftOf(g) {
  const ms = lastMinute(g) - Date.now();
  return ms >= 864e5 ? t('home.days', { n: Math.floor(ms / 864e5) }) : t('home.hours', { n: Math.max(1, Math.ceil(ms / 36e5)) });
}

export async function mount(el, { go, params }) {
  await loadCSS('portal/home.css');
  el.classList.add('hm');
  const gs = activeGachas();   // いまひけるガチャ（期間限定が先）＝看板
  const evNow = ev.active();   // ★ 2026-12-15 月替わりのイベント（右の列に「イベント」・ログインのコイン）
  const bbText = (g) => (g.kind === 'fest' ? t('home.bbFest', { t: leftOf(g) }) : newChars(g).length ? t('home.bbNew') : t('home.bbOn'));
  // ★ 2026-12-18 ご指定「左上のバナーにイベントやハーフアニバーサリーの画像も」：看板＝ガチャ1つ目 → 半周年 → イベント → のこりのガチャ（押すと、出ている絵の画面へ）
  const bb = gs.map((g) => ({ img: g.bannerSmall, name: g.name, tx: () => bbText(g), to: 'gacha/' + g.id }));
  // ★ 2026-12-26 ご提案：MagiBurst II の新しい滅絶級クエスト2つも（1月31日まで・押すと MagiBurst II のクエストをえらぶ画面へ）
  const doom = Date.now() < Date.parse('2027-02-01T00:00:00+09:00') ? [['guren', '紅蓮の祭壇'], ['ryugu', '深海の竜宮']].map(([k, n]) => ({ img: `assets/event/doom26/${k}-600.webp`, name: `MagiBurst II ${n}`, tx: () => t('home.bbDoom'), to: 'app/burst/world' })) : [];
  bb.splice(1, 0, ...doom, ...(ev.halfOpen() ? [{ img: ev.HALF.banner, name: 'HALF ANNIVERSARY', tx: () => t('home.bbHalf'), to: 'half' }] : []),
    ...(evNow ? [{ img: evNow.banner, name: evNow.name, tx: () => t('home.bbEv'), to: 'event' }] : []));
  el.innerHTML = `
    <div class="hm-scene">
      <div class="hm-bg"><img alt="" decoding="async"></div>
      <i class="hm-sun"></i><i class="hm-rays"></i>
      <canvas class="hm-fx"></canvas>
      <div class="hm-stage"></div>
      <div class="hm-fg"><img alt="" decoding="async"></div>
      <canvas class="hm-fx near"></canvas>
      <i class="hm-sc t"></i><i class="hm-sc b"></i><i class="hm-sc l"></i>
    </div>
    <div class="hm-hud">
      <header class="hm-top">${topbarHTML()}</header>
      ${bb.length ? `<button type="button" class="hm-bb${bb.length > 3 ? ' many' : ''}" data-act="bb" aria-label="${esc(bb[0].name)}"><span class="hm-bbc"><span class="hm-bbv">${bb.map((g, i) => `<img class="${i ? '' : 'on'}" src="${g.img}" alt="${esc(g.name)}" decoding="async">`).join('')}</span>
        <span class="hm-bbt"><span class="tx">${esc(bb[0].tx())}</span>${bb.length > 1 ? `<i>${bb.map((g, i) => `<s class="${i ? '' : 'on'}"></s>`).join('')}</i>` : ''}</span></span></button>` : ''}
      <div class="hm-day"></div>
      <nav class="hm-med">
        ${ev.halfOpen() ? `<button type="button" data-act="half" class="hm-hfb"><span class="d"><img src="${ev.HALF.face}" alt=""></span><span class="tx">半周年<u data-hf></u></span><em data-hfn hidden></em></button>` : ''}
        ${evNow ? `<button type="button" data-act="event" class="hm-evb"><span class="d"><img src="${evNow.coinImg}" alt=""></span><span class="tx">イベント<u data-ev></u></span><em data-evn hidden></em></button>` : ''}
        <button type="button" data-act="shop"><span class="d">${ico('shop')}</span><span class="tx">${t('tab.shop')}<u data-sp></u></span><em data-spn hidden>!</em></button>
        <button type="button" data-act="missions"><span class="d">${ico('mission')}</span><span class="tx">${t('ms.title')}<u data-ms></u></span><em data-msn hidden></em></button>
        <button type="button" data-act="mail"><span class="d">${ico('mail')}</span><span class="tx">${t('ml.title')}<u data-ml></u></span><em data-mln hidden></em></button>
        <button type="button" data-act="news"><span class="d">${ico('bell')}</span><span class="tx">${t('news.title')}<u data-nw></u></span><em data-nwn hidden>${t('news.new')}</em></button>
      </nav>
      <x-say class="hm-say" tail="top" aria-live="polite"></x-say>
      <div class="hm-nm"></div>
      <div class="hm-con"><i class="hm-cons"></i><div class="hm-dock">
        ${homeApps().map((a) => `<button type="button" class="hm-app" data-act="app" data-id="${a.id}" data-name="${esc(a.name)}"><span class="ic"><img src="assets/apps/${a.id}-192.webp" alt="" decoding="async"></span><b>${esc((a.short || a.name).replace('Magi', ''))}</b>${a.trial || a.mark ? `<i class="ap-trial${a.mark ? ' mk' : ''}">${a.mark || t('app.trial')}</i>` : ''}</button>`).join('')}
        <button type="button" class="hm-app" data-act="sites"><span class="ic sites"><img src="assets/apps/ngx-96.webp" alt=""><img src="assets/apps/ishida-96.webp" alt=""></span><b>${t('home.sites')}</b></button>
        <button type="button" class="hm-app hm-all" data-act="all" aria-haspopup="dialog"><span class="ic"><i></i></span><b>${t('home.all')}</b></button>
      </div><button type="button" class="hm-more l" data-dir="-1" aria-label="${t('home.more')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="hm-more" data-dir="1" aria-label="${t('home.more')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>
    </div>`;
  const q = (s) => el.querySelector(s);
  const stage = q('.hm-stage');
  const nmEl = q('.hm-nm');
  const say = q('.hm-say');
  const dayEl = q('.hm-day');
  let gone = false;   // この画面を閉じた（あとから届く読みこみを捨てる）
  let live = null;    // 動くパートナー（portal/live.js）
  let liveFor = null; // 動かしている（読みこみ中も）子の id
  let liveTok = 0;    // 読みこみの番号（あとから届いた古い読みこみを捨てる）
  let richOn = false; // ★ 2026-12-14 美月の新しい動き（LIVE β）で動いている（名前の横に「LIVE β」の札）
  let talkN = 0;      // 押した回数（新しい動きの子は、仕草のセリフとなかよし度のセリフを交互に）

  // 下のタブ（iPhone・iPad 縦）は、アプリの列の白い板とひと続きに見せる（上のふちの線を消す）
  const tabbar = document.getElementById('tabbar');
  tabbar?.classList.add('hm-flat');

  // 背景：iPhone・iPad 縦＝縦の絵／PC・iPad 横＝横長の絵（使わない絵は読まない）
  const paintBg = () => {
    const w = WIDE.matches, s = sceneNow(w);
    el.dataset.time = s.time;
    el.classList.toggle('ny', s.ny);
    for (const box of el.querySelectorAll('.hm-bg, .hm-fg')) swapPic(box, s.src, w);
  };
  paintBg();

  /** サブ2人：ロビー設定で選んだ子 → 空いている枠はおまかせ（開いているフェスの子・新しく参戦した子〔NEW のあいだ〕→ 日替わり。★ 12-22 お気に入りの子がいれば、いちばん先） */
  function subs(p) {
    const chosen = chara.subsChosen().map((id) => (id ? chara.byId(id) : null));
    const used = new Set([p?.id, ...chosen.map((c) => c?.id)].filter(Boolean));
    const all = chara.list().filter((c) => !used.has(c.id));
    const fresh = freshChars().map(chara.byId).filter((c) => c && all.includes(c));   // ★ 2026-11-29 開いているフェスの子も先に
    const rot = all.filter((c) => !fresh.includes(c));
    const k = rot.length ? Math.floor((Date.now() + 9 * 3600e3) / 864e5) % rot.length : 0;
    const turn = [...rot.slice(k), ...rot.slice(0, k)];
    const fv = (c) => chara.isFav(c.id), line = [...fresh, ...turn];
    const auto = [...line.filter(fv), ...line.filter((c) => !fv(c))];   // ★ 12-22 お気に入りの子を先に
    return chosen.map((c) => c || auto.shift() || null);
  }
  // ★ 2026-11-30 段階3：誕生日の子にケーキの印・季節の日と誕生日の小さな札・パートナーのなかよし度（ハート）
  const cake = (id) => (bond.isBirthday(id) ? '<i class="hm-cake" role="img" aria-label="誕生日">🎂</i>' : '');
  function dayChips() {
    const s = bond.seasonOf();
    const bds = bond.birthdayChars().map((id) => chara.byId(id)).filter(Boolean);
    return [
      ...bds.map((c) => `<span class="hm-chip bd">🎂 ${esc(t('bond.bdChip', { name: c.name }))}</span>`),
      ...(bond.isPlayerBirthday() ? [`<span class="hm-chip pb">🎉 ${t('bond.pbChip')}</span>`] : []),
      ...(s ? [`<span class="hm-chip se">${s.icon} ${esc(s.name)}</span>`] : []),
    ].join('');
  }
  const subHTML = (c) => {
    const own = chara.owned(c.id);
    return `<button type="button" class="hm-sub${own ? '' : ' no'}" data-act="other" data-id="${c.id}" aria-label="${esc(c.name)}"><img src="${chara.art(c.id, 'face-96')}" alt="" decoding="async"><i>${esc(own ? (c.base ? chara.byId(c.base)?.name || c.name : c.name) : t('home.notYet'))}</i>${cake(c.id)}</button>`;
  };
  const bondHTML = (p) => `${heartsHTML(p.id, { small: true })}<i>Lv.${bond.level(p.id)}</i>`;

  /** パートナー（動く）・名前・サブ2人（パートナー・持っている子・誕生日・ロビー設定が変わったとき） */
  let shown = '';
  function paint() {
    const p = chara.partner();
    const rest = subs(p).filter(Boolean);
    const key = (p ? p.id : 'none') + ':' + chara.CHARS.map((c) => (chara.owned(c.id) ? 1 : 0)).join('') + ':' + rest.map((c) => c.id).join() + ':' + bond.dayKey() + ':' + bond.isPlayerBirthday() + ':' + (p && chara.liveBetaOk(p.id) ? 'r' : '');   // ★ 2026-12-15 LIVE β の ON／OFF でも描きなおす
    if (key === shown) return;
    shown = key;
    dayEl.innerHTML = dayChips();
    const E = p && chara.ELEMENTS[p.el];
    const nm = p ? (p.base ? chara.byId(p.base)?.name || p.name : p.name) : '';
    nmEl.innerHTML = p
      ? `<div class="l"><small>MY PARTNER</small><b>${esc(nm)}<span>${esc(p.en)}</span></b>${p.ver ? `<em class="ver">${esc(p.ver)}</em>` : ''}${chara.ART_WIP.has(p.id) ? `<em class="wip">${chara.WIP_LABEL}</em>` : ''}<em class="lvb"${richOn && liveFor === p.id + '+r' ? '' : ' hidden'}>LIVE β</em>
          <p><span class="el ${p.el}">${ico(p.el)}${E.en}</span><span class="hm-bond">${bondHTML(p)}</span>${cake(p.id)}</p></div>
        <div class="r">${rest.map(subHTML).join('')}<button type="button" class="hm-set" data-act="lobbySet" aria-label="${t('ls.title')}" title="${t('ls.title')}">${ico('swap')}</button><button type="button" class="hm-lob" data-act="lobby">${t('home.lobby')}${ico('next')}</button></div>`
      : `<div class="l"><small>WELCOME</small><b><span>XEVARION</span></b><p class="none">${t('home.noPartner')}</p></div>
        <div class="r">${rest.map(subHTML).join('')}<button type="button" class="hm-lob" data-act="gacha">${t('home.toGacha')}${ico('next')}</button></div>`;
    const rich = !!p && chara.liveBetaOk(p.id);   // LIVE β（ロビー設定で ON／OFF）
    const lkey = p ? p.id + (rich ? '+r' : '') : '';
    if (liveFor === lkey) return;   // 同じ子（同じ動き）なら、動くキャラはそのまま（読みこみ中も）
    liveFor = lkey;
    const tok = ++liveTok;
    // ★ 2026-11-25 第7回 M2：パートナーは動く（止めた絵 img.still を先に置く＝動き出す前・省電力・WebGL が使えないときもこの絵）
    live?.destroy(); live = null;
    richOn = false; nmEl.querySelector('.lvb')?.setAttribute('hidden', '');
    stage.innerHTML = p ? `<img class="still" src="${chara.art(p.id, 'full-1024')}" alt="${esc(p.name)}" decoding="async">` : '';
    stage.setAttribute('aria-label', p ? t('home.talk', { name: p.name }) : '');
    if (!p) return;
    const big = (window.devicePixelRatio || 1) * Math.min(innerWidth, innerHeight) > 1000;   // 大きく映る端末は大きな絵（ぼけない）
    import('./live.js').then((L) => {
      if (gone || tok !== liveTok || !stage.isConnected) return;
      live = L.mountLive(stage, p.id, {
        view: 'panel', grid: 12, fps: 30, tex: big ? 'full-1672' : 'full-1024', padT: 0, rich,
        padB: (b) => b.height * (WIDE.matches ? 0.27 : 0.16),   // 腰の下まで（名前とアプリの列が重なるところ）
        onRich: (on) => { if (tok !== liveTok) return; richOn = on; nmEl.querySelector('.lvb')?.toggleAttribute('hidden', !on); placeSay(); },   // ★ 2026-12-14 美月の LIVE β
      });
    }).catch((e) => console.warn('live', e));
  }
  paint();

  // 看板：4.6 秒ごとに入れかえる（押すと、出ている絵の画面へ）
  let bbI = 0;
  const bbT = bb.length > 1 ? setInterval(() => {
    if (document.hidden || document.documentElement.dataset.rest) return;   // ★ 12-17 休み（3分さわらない）は入れかえない（電力）
    bbI = (bbI + 1) % bb.length;
    el.querySelectorAll('.hm-bbv img').forEach((im, i) => im.classList.toggle('on', i === bbI));
    el.querySelectorAll('.hm-bbt s').forEach((s, i) => s.classList.toggle('on', i === bbI));
    const tx = q('.hm-bbt .tx');
    if (tx) tx.textContent = bb[bbI].tx();
    q('.hm-bb')?.setAttribute('aria-label', bb[bbI].name);
  }, 4600) : 0;

  // 時間帯（1分ごとに見る）
  const timeT = setInterval(() => { paintBg(); nyLate(); }, 60e3);

  // 舞う花びら（うしろ・手前）
  const fxs = el.querySelectorAll('.hm-fx');
  const petals = el.classList.contains('ny') ? { colors: UME } : {};   // お正月は、梅の花びら
  const offFx = [drift(fxs[0], { n: WIDE.matches ? 22 : 12, ...petals }), drift(fxs[1], { n: WIDE.matches ? 8 : 5, near: true, ...petals })];

  // PC：マウスで景色が少し動く（--px・--py に -1〜1。省電力・動きを減らすでは動かさない）。動かすのはマウスが動いてから止まるまでだけ
  let tx = 0, ty = 0, px = 0, py = 0, offPar = null;
  const stopPar = () => { offPar?.(); offPar = null; };
  const parStep = () => {
    if (!WIDE.matches || power.shortFx()) { tx = ty = px = py = 0; }
    else { px += (tx - px) * 0.06; py += (ty - py) * 0.06; }
    el.style.setProperty('--px', px.toFixed(4));
    el.style.setProperty('--py', py.toFixed(4));
    if (Math.abs(tx - px) + Math.abs(ty - py) < 0.002) stopPar();
  };
  const onMove = (e) => {
    if (!WIDE.matches || power.shortFx() || e.pointerType === 'touch') return;
    tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1;
    if (!offPar) offPar = power.loop(parStep);
  };
  el.addEventListener('pointermove', onMove, { passive: true });

  // アプリの列（iPhone）：弧に沿って、まん中がいちばん高い
  const dock = q('.hm-dock');
  const arc = () => {
    const apps = dock.querySelectorAll('.hm-app');
    if (WIDE.matches) { apps.forEach((a) => { a.style.transform = ''; }); return; }
    const r0 = dock.getBoundingClientRect(), mid = r0.left + r0.width / 2, half = r0.width / 2 || 1;
    apps.forEach((a) => {
      const r = a.getBoundingClientRect();
      const d = (r.left + r.width / 2 - mid) / half;
      a.style.transform = `translateY(${(Math.min(1.6, d * d) * 9 - 2).toFixed(1)}px)`;
    });
  };
  // ★ 12-15 続きがある向きのはしに矢印（押すとその向きへすべる）。右は いちばん右で、左は いちばん左で隠す（ご指定「左へもほしい」）
  const moreL = q('.hm-more.l'), moreR = q('.hm-more:not(.l)');
  const paintMore = () => {
    moreR.hidden = dock.scrollLeft + dock.clientWidth >= dock.scrollWidth - 6;
    moreL.hidden = dock.scrollLeft <= 6;
  };
  [moreL, moreR].forEach((b) => b.addEventListener('click', () => { dock.scrollBy({ left: +b.dataset.dir * Math.max(140, dock.clientWidth * 0.7), behavior: 'smooth' }); }));
  dock.addEventListener('scroll', () => { arc(); paintMore(); }, { passive: true });
  requestAnimationFrame(paintMore);
  const onResize = () => { arc(); paintMore(); };
  addEventListener('resize', onResize);
  requestAnimationFrame(arc);
  const onWide = () => { paintBg(); arc(); };
  WIDE.addEventListener('change', onWide);

  // MagiDerby の札：発売中（金の札と輪）・締切間近（赤い札に残り時間）・結果（まだ確かめていない馬券の数）
  const derbyBtn = q('.hm-app[data-id="derby"]');
  let derbySig = '';
  const paintDerby = (s) => {
    if (!derbyBtn || s.sig === derbySig) return;
    derbySig = s.sig;
    derbyBtn.classList.toggle('ds-sale', !!s.sale && !s.sale.soon);
    derbyBtn.classList.toggle('ds-soon', !!(s.sale && s.sale.soon));
    derbyBtn.querySelectorAll('.ds-tag, .ds-res').forEach((x) => x.remove());
    if (s.sale) derbyBtn.insertAdjacentHTML('beforeend', `<i class="ds-tag">${esc(s.sale.soon ? t('derby.left', { t: leftStr(s.sale.left) }) : t('derby.sale'))}</i>`);
    if (s.res) derbyBtn.insertAdjacentHTML('beforeend', `<i class="ds-res">${esc(t('derby.res', { n: s.res }))}</i>`);
  };

  // ★ 2026-12-24 MagiLink：アプリの絵に未読の数
  const linkBtn = q('.hm-app[data-id="link"]');
  function paintLink(c) {
    linkBtn?.querySelector('.lk-c')?.remove();
    if (linkBtn && (c.n || c.fans)) linkBtn.insertAdjacentHTML('beforeend', `<i class="lk-c">${c.n ? (c.n > 99 ? '99+' : c.n) : 'NEW'}</i>`);
  }

  // ★ 2026-12-24 ご指定「有馬記念が近いので豪華な感じでホームに」：大きなレース（有馬記念・東京大賞典…）ののぼり旗と、はじめの告知（portal/gp.js）
  let gp = null;
  import('./gp.js').then((m) => { if (!gone) { gp = m.mountGp(q('.hm-hud'), { go }); } }).catch((e) => console.warn('gp', e));

  // ミッション（今日・今週の達成と、受け取れる数）
  const msText = q('[data-ms]'), msBadge = q('[data-msn]');
  const paintMs = () => {
    const M = daily.missions();
    const d = M.daily.filter((m) => m.done).length, w = M.weekly.filter((m) => m.done).length;
    msText.textContent = t('ms.homeSub', { d, dn: M.daily.length, w, wn: M.weekly.length });
    msBadge.hidden = !M.ready;
    msBadge.textContent = M.ready;
  };
  paintMs();

  // ★ 2026-12-09 ご指定「ショップをホームに」：いまできること（交換できる子がいる → オービットの引きかえ → 今日のチケット）があれば「!」。
  //   PC の説明は、いまできること か 持っている天井のチケット（ゴールド・シルバー）
  const spText = q('[data-sp]'), spBadge = q('[data-spn]');
  const paintShop = () => {
    const dts = daily.DT_KINDS.map(daily.dailyTicket);
    const now = canExchange('gold') || canExchange('silver') ? 'shop.homeEx' : orbit() ? 'shop.homeOrb' : dts.some((d) => !d.bought && wallet.get().xeva >= d.price) ? 'shop.homeDt' : '';
    spText.textContent = now ? t(now) : t('shop.homeTk', { g: fmt(tickets('gold')), s: fmt(tickets('silver')) });
    spBadge.hidden = !now;
  };
  paintShop();

  // メール（受け取れる数）。一覧は core/mail.js（5分に1回まで読む）
  const mlText = q('[data-ml]'), mlBadge = q('[data-mln]');
  const paintMail = () => {
    const n = mail.ready();
    mlText.textContent = n ? t('ml.homeN', { n }) : t('ml.homeNone');
    mlBadge.hidden = !n;
    mlBadge.textContent = n;
  };
  paintMail();

  // ★ 2026-12-15 イベント：ログインのコイン（1日1回・ホームを開いたとき）と、受け取れるミッションの数
  const evBadge = q('[data-evn]');
  const hfBadge = q('[data-hfn]');   // ★ 2026-12-17 ハーフアニバーサリー（今日の記念ログボ・受け取れるスタンプのごほうび）
  const paintEv = () => {
    if (hfBadge) { const h = ev.halfReady(); hfBadge.hidden = !h; hfBadge.textContent = h; }
    if (!evBadge) return;
    const n = ev.readyCount();
    evBadge.hidden = !n;
    evBadge.textContent = n;
  };
  if (evNow) {
    const got = ev.dailyCoin();
    if (got) setTimeout(() => toast(`${evNow.coin} +${got}（ログイン）`), 900);
  }
  paintEv();
  mail.refresh();

  // お知らせ（いちばん新しいお知らせの題と NEW の印）。中身は portal/news.js（ホームが出てから読む）
  const nwText = q('[data-nw]'), nwNew = q('[data-nwn]');
  let offNews = null;
  // ★ 2026-12-17 お知らせの板にデベロッパーノートのタブ（はじめに開く）→ まだ読んでいない手紙があっても NEW
  let offDn = null;
  Promise.all([import('./news.js'), import('./devnotes.js')]).then(([N, D]) => {
    if (gone) return;
    const paintNews = () => {
      const list = N.items();
      nwText.textContent = N.latest('news', list)?.title || '';
      nwNew.hidden = !N.unread(list).length && !D.unread().length;
    };
    paintNews();
    offNews = N.onChange(paintNews);
    offDn = D.onChange(paintNews);
    N.refresh();
  }).catch((e) => console.warn('news', e));

  // ★ 2026-12-28 ご依頼「新年を迎えて始めのときに、たきなと千尋の新春のごあいさつ」（portal/newyear.js・1/1 0:00〜1/31・アカウントごとに1回）
  // ・年が明けて、はじめてホームを開いたとき → 見おわったら、いつものログインボーナスへ
  // ・ホームを開いたまま年をこした・裏からもどった → その場で。おわったらホームを開きなおす（新しいガチャの看板・イベント・ログインボーナスを出す）
  const NY = ['2027-01-01', '2027-02-01'].map((d) => Date.parse(d + 'T00:00:00+09:00'));
  const nyDue = () => { const n = serverNow(); return n >= NY[0] && n < NY[1] && !store.get('evGot')['ny27:seen']; };
  let nyOn = false;
  const newYear = async () => {
    if (nyOn || !nyDue()) return false;
    nyOn = true;
    try { const m = await import('./newyear.js'); if (gone) return false; await m.play(); return true; } catch (e) { console.warn('newyear', e); return false; } finally { nyOn = false; }
  };
  const nyLate = () => {
    if (gone || !first || nyOn || document.hidden || !nyDue() || document.querySelector('.x-sheet, .fx-intro, .dn-ov, .fx-get, .gd, .dbt, dialog[open]')) return;
    paintBg();
    newYear().then((ok) => { if (ok && !gone) go('home'); });
  };
  // ★ 2026-12-30 ご依頼「新キャラを実装したときに、ホームに豪華な演出を」（portal/debut.js・1回の登場につき、アカウントで1回）
  const debut = async () => {
    const d = nextDebut();
    if (!d) return false;
    try { const m = await import('./debut.js'); return gone ? false : await m.play(d, { go }); } catch (e) { console.warn('debut', e); return false; }
  };
  const nyLeft = NY[0] - serverNow(), nyT = nyLeft > 0 && nyLeft < 2e9 ? setTimeout(nyLate, nyLeft + 40) : 0;
  let first = false;   // はじめの流れ（下の lbT）が始まった

  // ログインボーナス：その日はじめてホームを開いたとき（画面が出てから少しして）
  // → そのあと（受け取った GET! のカードも終わってから）、まだ読んでいないデベロッパーノートがあれば手紙をひらく（★ 第7回 DN1：更新のあとに1回）
  // ★ 2026-12-30 ごあいさつ → 新キャラの登場 → ログインボーナス → 大きなレースの告知 → はじめのご案内（1回）→ 新しい手紙。長くならないように、大きな演出を見た回は、ご案内と手紙をつぎの回にまわす
  let shows = 0;
  const lbT = setTimeout(() => {
    first = true;
    newYear()
      .then(async (ny) => { if (ny) shows++; if (!gone && await debut()) shows++; })
      .then(async () => {
        const lb = gone ? null : openLogbo({ auto: true });
        if (lb) { await lb.done; await new Promise((r) => setTimeout(r, 420)); }
      })
      .then(() => {   // ★ 2026-12-28 通知を押してひらいた（#/home/mail・#/home/missions）→ その板をひらく（告知と手紙は、つぎの回に）
        if (gone || !(params[0] === 'mail' || params[0] === 'missions')) return false;
        history.replaceState(null, '', '#/home');
        if (params[0] === 'mail') import('./mail.js').then((m) => m.openMail()); else openMissions();
        return true;
      })
      .then(async (hit) => {
        if (gone || hit) return null;
        await gp?.announce();   // ★ 2026-12-24 大きなレースの告知（1つのレースに1回）
        if (gone || shows) return null;
        if (!prefs.guide()) { await import('./guide.js').then((G) => (gone ? null : G.play())); return null; }   // ★ 2026-12-30 誕生日・お知らせ・ボタンの音
        return import('./devnotes.js');
      })
      .then((D) => { if (D && !gone) D.autoOpen(); })
      .catch((e) => console.warn('devnotes', e));
  }, 700);

  // ひとこと（ふきだし）
  let hideT = 0;
  // ★ 2026-12-22 ご指摘「吹き出しが上半身にかぶっていることがある」→ 名前のすぐ上に出す（前は画面の高さの44%）。名前の高さは子によって変わるので、出すたびに測る
  function placeSay() {   // ★ 2026-12-24 「LIVE β」の札があとから出て名前が伸びたときも、置きなおす
    const n = nmEl.firstElementChild?.getBoundingClientRect();
    if (n?.height) say.style.bottom = Math.round(el.getBoundingClientRect().bottom - n.top + 10) + 'px';
    // ★ 2026-12-28 しっぽは、パートナーのほうへ（箱の右寄り）
    const s = stage.getBoundingClientRect(), w = say.offsetWidth;
    if (w) say.setAttribute('at', Math.min(0.84, Math.max(0.3, (s.left + s.width / 2 - el.getBoundingClientRect().left - say.offsetLeft) / w)).toFixed(2));
  }
  const speak = (text, ms) => {
    say.innerHTML = sayHTML(text);
    placeSay();
    say.classList.add('on');
    clearTimeout(hideT);
    hideT = setTimeout(() => say.classList.remove('on'), ms);
  };
  // ★ 2026-11-30 段階3：その日のメインでログイン ＋2（1日1回）・時間と季節のあいさつ（この端末で、同じ子・同じ時間帯には1回）
  const p0 = chara.partner();
  if (p0) bond.login(p0.id);
  const greetT = setTimeout(() => {
    const p = chara.partner();
    if (gone || !p || !bond.shouldGreet(p.id)) return;
    live?.cue('welcome');   // ★ 2026-12-14 美月（LIVE β）は「おかえり」の仕草・ほかの子は小さくはずむ
    speak(bond.greetLine(p.id, { main: true }), 4200);
  }, 1100);
  // パートナーを押す：絵に当たったとき（まだ当たりの形が読めていないときは、まん中あたり）
  stage.addEventListener('click', (e) => {
    const b = el.getBoundingClientRect();
    const mid = Math.abs(e.clientX - (b.left + b.width * (WIDE.matches ? 0.45 : 0.5))) < b.width * 0.2;
    if (live?.hitAt(e.clientX, e.clientY) || mid) talk();
  });
  function talk() {
    const p = chara.partner();
    if (!p) { go('gacha'); return; }
    const r = bond.talk(p.id, { main: true });   // ★ 2026-11-30 段階3：なかよし度（話す ＋1・誕生日 ＋10）
    // ★ 2026-12-14 美月（LIVE β）：押すたびに仕草（ほほえみ→ウインク→潮風→照れる）。セリフは仕草のものと、なかよし度のものを交互に（誕生日の特別なセリフは必ず）
    const c = live?.cue('next');   // ほかの子は小さくはずむ（null）
    const mine = c && !(r && (r.bdayFirst || r.pbFirst)) && talkN++ % 2 === 0;
    speak(mine ? c.line : bond.talkLine(p.id, r), mine ? Math.max(3400, c.ms) : 3400);
    if (r && r.gain) gainFx(el, r.gain, WIDE.matches ? { x: 47, y: 30 } : { x: 54, y: 36 });
    daily.note('talk');   // ミッション「パートナーと話す」
  }
  const paintBond = () => {
    const p = chara.partner(), hb = nmEl.querySelector('.hm-bond');
    if (p && hb) hb.innerHTML = bondHTML(p);
  };

  // ★ 2026-12-26 左上の名前と ID を、いつも最後まで出す（スマホの縦）：入りきらないときだけ字を小さく。称号の札は、空いているほうの行へ
  const who = q('.hm-top .p-who'), tb = (k) => who.querySelector(`[data-tb="${k}"]`);
  const [tbName, tbId, tbTtl, tbVet] = ['name', 'id', 'ttl', 'vet'].map(tb), rows = [tbName.parentNode, tbId.parentNode];
  const fitTop = () => {
    let row = 0;
    for (const x of [tbName, tbId]) x.style.fontSize = '';
    tbTtl.style.display = '';
    const W = who.clientWidth;
    if (W && matchMedia('(max-width: 699px) and (orientation: portrait)').matches) {
      const fit = (x, room, min) => {   // 字の幅は大きさにきっちり比例しないので、入るまで少しずつ
        for (let s = parseFloat(getComputedStyle(x).fontSize), w; s > min && (w = Math.max(x.scrollWidth, x.offsetWidth)) > room;) x.style.fontSize = (s = Math.max(min, Math.min(s - 0.2, (s * room) / w))) + 'px';
      };
      const v = tbVet.hidden ? 0 : tbVet.offsetWidth + 5;
      fit(tbName, W, 10);
      fit(tbId, W - v, 7.5);
      const n = tbName.offsetWidth, i = tbId.offsetWidth;
      const room = [W - n - 5, W - v - i - 5];
      if (tbTtl.scrollWidth > room[0] && room[1] > room[0]) row = 1;
      if (room[row] < 34) tbTtl.style.display = 'none';
    }
    if (tbTtl.parentNode !== rows[row]) rows[row].append(tbTtl);
  };
  const topRO = new ResizeObserver(fitTop);

  const offs = [
    prefs.on('homeDay', paintBg),
    power.onVisible((v) => { if (v) setTimeout(nyLate, 600); }),
    bond.onChange(paintBond),
    bindTopbar(q('.hm-top')),
    () => topRO.disconnect(),
    chara.onChange(paint),
    onSign(paintDerby),
    onCount(paintLink),
    daily.onChange(() => { paintMs(); paintShop(); }),
    wallet.on(paintShop),
    onTickets(paintShop),
    mail.onChange(paintMail),
    ev.onChange(paintEv),
    daily.onChange(paintEv),
    bindActs(el, {
      other(b) {
        const id = b.dataset.id;
        if (chara.owned(id)) { go('lobby/' + id); return; }   // ★ 2026-12-28 ご指定「サブ1・サブ2を押したら、その子のロビーへ」（前はキャラの詳細。詳細はロビーの右上から）
        const g = gachaOf(id);   // ★ 2026-11-29 まだ会っていない子は、その子が出るガチャへ
        go(g ? 'gacha/' + g.id : 'gacha');
      },
      bb() { go(bb[bbI]?.to || 'gacha'); },
      event() { go('event'); },
      half() { go('half'); },
      gacha() { go('gacha'); },
      missions() { openMissions(); },
      shop() { go('shop'); },
      app(b) {
        if (appById(b.dataset.id)?.path) go('app/' + b.dataset.id);
        else toast(t('soon', { name: b.dataset.name }));
      },
      sites() { go('apps/sites'); },
      // ★ 2026-12-25 ご指定（相談ボード第11回の C）：スマホは5つ＋「すべて」。押すと、列の上に全部のアプリの板（札・未読の数は、いまの列の写し）
      all() {
        const apps = [...dock.querySelectorAll('.hm-app:not(.hm-all)')];
        const s = openSheet({ title: t('tab.apps'), body: `<div class="hm-alls">${apps.map((a) => { const c = a.cloneNode(true); c.style.transform = ''; return c.outerHTML; }).join('')}</div>` });
        s.el.classList.add('hm-allp');
        s.el.addEventListener('click', (e) => {
          const i = [...s.el.querySelectorAll('.hm-app')].indexOf(e.target.closest('.hm-app'));
          if (i >= 0) { s.close(); apps[i].click(); }
        });
      },
      news() { import('./news.js').then((N) => N.openNews()); },
      mail() { import('./mail.js').then((m) => m.openMail()); },
      lobby() { go('lobby'); },
      lobbySet() { import('./lobbyset.js').then((m) => m.openLobbySet()); },
    }),
  ];
  for (const x of [who, tbName, tbId, tbTtl, tbVet]) topRO.observe(x);
  return () => {
    gone = true;
    live?.destroy();
    offNews?.();
    offDn?.();
    gp?.off();
    offFx.forEach((f) => f());
    stopPar();
    clearTimeout(hideT); clearTimeout(lbT); clearTimeout(greetT); clearTimeout(nyT);
    clearInterval(bbT); clearInterval(timeT);
    el.removeEventListener('pointermove', onMove);
    removeEventListener('resize', onResize);
    WIDE.removeEventListener('change', onWide);
    tabbar?.classList.remove('hm-flat');
    offs.forEach((f) => f());
  };
}

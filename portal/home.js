// XEVARION II — ホーム
// ★ 2026-11-24 第6回の刷新：E2 BLOOM POSTER（3人の絵を斜めに重ねたポスター＋大きな英字の名前）× D1（幅で組みかえる）
//   iPhone：上のバー → ポスター → パートナーの板（ロビーへ）→ ショップ（★ 2026-12-09）→ イベント → あそぶ → ミッション・メール・お知らせ
//   iPad 縦：同じ並びを大きく／PC・iPad 横：左のメニュー（shell）・まん中に絵・右に今日のこと・アプリは横並び（CSS の grid）
// ★ 絵の決まり：パートナーは全身（完凸バナーはごほうびなので、ロビーの「完凸バナー」で見る）。ほかの2人も全身
// ★ 2026-11-25 第7回 M2：パートナーの板だけ動く（portal/live.js：見えていないとき・1分さわらないとき・アプリ中・省電力では止まる）。ほかの絵は止まっている
import { t, addWords } from '../core/i18n.js';
import * as chara from '../core/chara.js';
import { GRAND_DEBUT, newChars, freshChars, active as activeGachas, gachaOf, lastMinute, untilStr, tickets, orbit, canExchange, onTickets } from '../core/gacha.js';
import * as wallet from '../core/wallet.js';
import { ico } from '../ui/icons.js';
import { esc, fmt, bindActs } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { topbarHTML, bindTopbar, decoHTML } from './shell.js';
import { APPS, appById } from './routes.js';
import { onSign, leftStr } from './derby-sign.js';
import * as daily from '../core/daily.js';
import { openLogbo } from './logbo.js';
import { openMissions } from './missions.js';
import * as mail from '../core/mail.js';
import * as bond from '../core/bond.js';
import { heartsHTML, gainFx } from './bond-ui.js';

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'home.sites': '公式サイト',
  'home.lobby': 'ロビーへ',
  'home.noPartner': 'ガチャでパートナーを迎えよう',
  'home.play': 'あそぶ',
  'home.partnerJa': 'パートナー',
  'home.notYet': '未所持',
  'home.sitesSub': 'NGX・ISHIDA',
  'home.evOn': '開催中',
  'home.evLimited': '期間限定',
  'home.evSubFest': '{t} まで　{c}',
  'home.evSub': '{n}人そろって登場・10回目はキャラが出やすい',
  'home.evSubNew': '{names}が新しく参戦！',
  'home.evNew': 'NEW',
  'home.talk': '{name} と話す',
  'bond.bdChip': '今日は{name}の誕生日',
  'bond.pbChip': 'あなたの誕生日',
  'derby.sale': '発売中',
  'derby.left': 'あと{t}',
  'derby.res': '結果 {n}',
  'ms.homeSub': '今日 {d}/{dn}・今週 {w}/{wn}',
  'shop.homeSub': 'チケット交換・今日のチケット・両替',
  'shop.homeEx': '好きな子と交換できます',
  'shop.homeOrb': 'オービットを引きかえられます',
  'shop.homeDt': '今日のガチャチケットがあります',
});

export async function mount(el, { go }) {
  el.classList.add('hm');
  const evNew = newChars().map(chara.byId).filter(Boolean);   // ★ 2026-11-25 新しく参戦した子（イベントの札に NEW）
  // ★ 2026-11-29 イベントの札＝いまひけるガチャごとに1枚（期間限定のフェスを先に・押すとそのガチャをひらく）
  const evHTML = (g) => (g.kind === 'fest'
    ? `<button type="button" class="hm-ev fest" data-act="gacha" data-g="${g.id}"><img class="x-sk" src="${g.bannerSmall}" alt="" decoding="async"><div><em>${t('home.evLimited')}</em><b>${esc(g.name)}</b><small>${esc(t('home.evSubFest', { t: untilStr(lastMinute(g)), c: g.catch || '' }))}</small></div>${ico('next')}</button>`
    : `<button type="button" class="hm-ev" data-act="gacha" data-g="${g.id}"><img class="x-sk" src="${g.bannerSmall}" alt="" decoding="async"><div><em>${t('home.evOn')}</em>${evNew.length ? `<em class="nw">${t('home.evNew')}</em>` : ''}<b>${esc(g.name)}</b><small>${evNew.length ? esc(t('home.evSubNew', { names: evNew.map((c) => c.name).join('・') })) : t('home.evSub', { n: g.chars.length })}</small></div>${ico('next')}</button>`);
  el.innerHTML = `
    ${decoHTML()}
    <div class="hm-scroll x-scroll"><div class="hm-wrap">
      <header class="hm-top">${topbarHTML()}</header>
      <section class="hm-hero"><div class="hm-pans"></div><div class="hm-day"></div><div class="hm-bubble" aria-live="polite"></div></section>
      <div class="hm-info"></div>
      <div class="hm-side">
        <button type="button" class="hm-shop" data-act="shop"><span class="ic">${ico('shop')}</span><span class="tx"><b>${t('tab.shop')}<i>SHOP</i></b><small data-sp></small></span><span class="tk"><em><img src="assets/ui/gold-128.webp" alt="ゴールドチケット"><b data-tk="gold"></b></em><em><img src="assets/ui/silver-128.webp" alt="シルバーチケット"><b data-tk="silver"></b></em></span><em class="hm-badge" data-spn hidden>!</em>${ico('next')}</button>
        <div class="hm-evs">${activeGachas().map(evHTML).join('')}</div>
        <div class="hm-rows">
          <button type="button" class="hm-row" data-act="missions">${ico('mission')}<span><b>${t('ms.title')}</b><small data-ms></small></span><em class="hm-badge" data-msn hidden></em>${ico('next')}</button>
          <button type="button" class="hm-row" data-act="mail">${ico('mail')}<span><b>${t('ml.title')}</b><small data-ml></small></span><em class="hm-badge" data-mln hidden></em>${ico('next')}</button>
          <button type="button" class="hm-row" data-act="news">${ico('bell')}<span><b>${t('news.title')}</b><small data-nw></small></span><em class="hm-badge" data-nwn hidden>${t('news.new')}</em>${ico('next')}</button>
        </div>
      </div>
      <section class="hm-apps">
        <h2>${t('home.play')}<small>PLAY</small><i></i></h2>
        <div class="hm-grid">
          ${APPS.map((a) => `<button type="button" class="hm-app" data-act="app" data-id="${a.id}" data-name="${esc(a.name)}"><img class="x-appic" src="assets/apps/${a.id}-192.webp" alt="" decoding="async"><b>${esc(a.short || a.name)}</b><small>${esc(t('app.' + a.id))}</small></button>`).join('')}
          <button type="button" class="hm-app" data-act="sites"><span class="hm-fold"><img src="assets/apps/ngx-96.webp" alt=""><img src="assets/apps/ishida-96.webp" alt=""></span><b>${t('home.sites')}</b><small>${t('home.sitesSub')}</small></button>
        </div>
      </section>
    </div></div>`;

  const pansEl = el.querySelector('.hm-pans');
  const infoEl = el.querySelector('.hm-info');
  const bubble = el.querySelector('.hm-bubble');
  const dayEl = el.querySelector('.hm-day');
  let shown = '';

  /** サブの小さな絵（★ 2026-11-25 ご指定：LD なしの絵＝banner の上の方＝顔が見えるところ）。まだ会っていない子は「まだ」の札（押すとガチャへ） */
  const side = (cls, c) => {
    const own = chara.owned(c.id);
    return `<button type="button" class="hm-pan ${cls} ${c.el}${own ? '' : ' no'}" data-act="other" data-id="${c.id}" aria-label="${esc(c.name)}">
      <img class="ban x-sk" src="${chara.art(c.id, 'banner-470')}" alt="" decoding="async"><span class="nm">${esc(c.name)}</span>${own ? '' : `<span class="nw">${t('home.notYet')}</span>`}${cake(c.id)}</button>`;
  };

  /** サブ2人：ロビー設定で選んだ子 → 空いている枠はおまかせ（開いているフェスの子・新しく参戦した子〔NEW のあいだ〕を先に、あとは日替わり） */
  function subs(p) {
    const chosen = chara.subsChosen().map((id) => (id ? chara.byId(id) : null));
    const used = new Set([p?.id, ...chosen.map((c) => c?.id)].filter(Boolean));
    const all = chara.CHARS.filter((c) => !used.has(c.id));
    const fresh = freshChars().map(chara.byId).filter((c) => c && all.includes(c));   // ★ 2026-11-29 開いているフェスの子も先に
    const rot = all.filter((c) => !fresh.includes(c));
    const k = rot.length ? Math.floor((Date.now() + 9 * 3600e3) / 864e5) % rot.length : 0;
    const auto = [...fresh, ...rot.slice(k), ...rot.slice(0, k)];
    return chosen.map((c) => c || auto.shift() || null);
  }

  // ★ 2026-11-30 段階3：誕生日の子にケーキの印・季節の日と誕生日の小さな飾り（ポスターの左上）・パートナーのなかよし度（ハート）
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
  function paint() {
    const p = chara.partner();
    const rest = subs(p);
    const key = (p ? p.id : 'none') + ':' + chara.CHARS.map((c) => (chara.owned(c.id) ? 1 : 0)).join('') + ':' + rest.map((c) => c?.id).join() + ':' + bond.dayKey() + ':' + bond.isPlayerBirthday();
    if (key === shown) return;
    shown = key;
    // ★ 2026-11-25 第7回 M2：メイン（パートナー）はテラス（LD背景）の上で動く（portal/live.js・止めた絵は img.still＝LD の全身）
    //   ★ 同日ご指定：凸で見た目は変えない（完凸の金のふち・札はやめた。完凸はアイコンが光る＝上のバーの顔）
    const main = !p
      ? `<div class="hm-pan m" data-act="gacha"><img class="ban" src="${GRAND_DEBUT.bannerSmall}" alt="" style="object-position:50% 50%"></div>`
      : `<div class="hm-pan m ${p.el}" data-act="talk" role="button" aria-label="${esc(t('home.talk', { name: p.name }))}"><div class="hm-live"><img class="still" src="${chara.art(p.id, 'full-1024')}" alt="${esc(p.name)}"></div>${cake(p.id)}</div>`;
    live?.destroy(); live = null;
    pansEl.innerHTML = `${rest[0] ? side('s1', rest[0]) : ''}${rest[1] ? side('s2', rest[1]) : ''}${main}
      <div class="hm-head"><small>${p ? 'MY PARTNER' : 'WELCOME'}</small><b>${p ? p.en : 'XEVARION'}</b></div>`;
    if (p) {
      const stage = pansEl.querySelector('.hm-live');
      import('./live.js').then((L) => {
        if (gone || !stage.isConnected) return;
        live = L.mountLive(stage, p.id, { view: 'panel', padT: 4, padB: 0, grid: 12, fps: 30 });
      }).catch((e) => console.warn('live', e));
    }
    // ロビーは完凸を待たずに、持っている子ならだれでも（第7回 M2）
    dayEl.innerHTML = dayChips();
    infoEl.innerHTML = p
      ? `<div class="who"><small>${t('home.partnerJa')}</small><span class="hm-bond">${heartsHTML(p.id, { small: true })}<i>Lv.${bond.level(p.id)}</i></span><b>${esc(p.base ? chara.byId(p.base)?.name || p.name : p.name)}${p.ver ? `<i>${esc(p.ver)}</i>` : ''}</b><span class="x-chip x-el ${p.el}">${chara.ELEMENTS[p.el].en}</span></div>
        <button type="button" class="hm-set" data-act="lobbySet" aria-label="${t('ls.title')}" title="${t('ls.title')}">${ico('swap')}</button>
        <button type="button" class="x-btn primary" data-act="lobby">${t('home.lobby')}${ico('next')}</button>`
      : `<div class="who"><b style="font-size:16px">${t('home.noPartner')}</b></div><button type="button" class="x-btn primary" data-act="gacha">${t('tab.gacha')}${ico('next')}</button>`;
  }
  let live = null;   // 動くパートナー（portal/live.js）
  let gone = false;  // この画面を閉じた（あとから届く読みこみを捨てる）
  paint();

  // MagiDerby の札：発売中（金の札と輪）・締切間近（赤い札に残り時間）・結果（まだ確かめていない馬券の数）
  const derbyBtn = el.querySelector('.hm-app[data-id="derby"]');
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

  // ミッション（今日・今週の達成と、受け取れる数）
  const msText = el.querySelector('[data-ms]');
  const msBadge = el.querySelector('[data-msn]');
  const paintMs = () => {
    const M = daily.missions();
    const d = M.daily.filter((m) => m.done).length, w = M.weekly.filter((m) => m.done).length;
    msText.textContent = t('ms.homeSub', { d, dn: M.daily.length, w, wn: M.weekly.length });
    msBadge.hidden = !M.ready;
    msBadge.textContent = M.ready;
  };
  paintMs();

  // ★ 2026-12-09 ご指定「ショップをホームに」：持っている天井のチケット・いまできること（交換できる子がいる → オービットの引きかえ → 今日のチケット）
  const spText = el.querySelector('[data-sp]');
  const spBadge = el.querySelector('[data-spn]');
  const paintShop = () => {
    for (const k of ['gold', 'silver']) el.querySelector(`[data-tk="${k}"]`).textContent = fmt(tickets(k));
    const dt = daily.dailyTicket();
    const now = canExchange('gold') || canExchange('silver') ? 'shop.homeEx' : orbit() ? 'shop.homeOrb' : !dt.bought && wallet.get().xeva >= dt.price ? 'shop.homeDt' : '';
    spText.textContent = t(now || 'shop.homeSub');
    spBadge.hidden = !now;
  };
  paintShop();

  // メール（受け取れる数）。一覧は core/mail.js（5分に1回まで読む）
  const mlText = el.querySelector('[data-ml]');
  const mlBadge = el.querySelector('[data-mln]');
  const paintMail = () => {
    const n = mail.ready();
    mlText.textContent = n ? t('ml.homeN', { n }) : t('ml.homeNone');
    mlBadge.hidden = !n;
    mlBadge.textContent = n;
  };
  paintMail();
  mail.refresh();

  // お知らせ（いちばん新しいお知らせの題と NEW の印）。中身は portal/news.js（ホームが出てから読む）
  const nwText = el.querySelector('[data-nw]');
  const nwNew = el.querySelector('[data-nwn]');
  let offNews = null;
  import('./news.js').then((N) => {
    if (gone) return;
    const paintNews = () => {
      const list = N.items();
      nwText.textContent = N.latest('news', list)?.title || '';
      nwNew.hidden = !N.unread(list).length;
    };
    paintNews();
    offNews = N.onChange(paintNews);
    N.refresh();
  }).catch((e) => console.warn('news', e));

  // ログインボーナス：その日はじめてホームを開いたとき（画面が出てから少しして）
  // → そのあと（受け取った GET! のカードも終わってから）、まだ読んでいないデベロッパーノートがあれば手紙をひらく（★ 第7回 DN1：更新のあとに1回）
  const lbT = setTimeout(() => {
    const lb = openLogbo({ auto: true });
    Promise.resolve(lb && lb.done)
      .then(() => new Promise((r) => setTimeout(r, lb ? 420 : 0)))
      .then(() => (gone ? null : import('./devnotes.js')))
      .then((D) => { if (D && !gone) D.autoOpen(); })
      .catch((e) => console.warn('devnotes', e));
  }, 700);

  let hideT = 0;
  // ★ 2026-11-30 段階3：その日のメインでログイン ＋2（1日1回）・時間と季節のあいさつ（この端末で、同じ子・同じ時間帯には1回）
  const p0 = chara.partner();
  if (p0) bond.login(p0.id);
  const greetT = setTimeout(() => {
    const p = chara.partner();
    if (gone || !p || !bond.shouldGreet(p.id)) return;
    bubble.textContent = bond.greetLine(p.id, { main: true });
    bubble.classList.add('show');
    clearTimeout(hideT);
    hideT = setTimeout(() => bubble.classList.remove('show'), 4200);
    live?.poke(2400);
  }, 1100);
  const paintBond = () => {
    const p = chara.partner(), hb = infoEl.querySelector('.hm-bond');
    if (p && hb) hb.innerHTML = `${heartsHTML(p.id, { small: true })}<i>Lv.${bond.level(p.id)}</i>`;
  };
  const offs = [
    bond.onChange(paintBond),
    bindTopbar(el.querySelector('.hm-top')),
    chara.onChange(paint),
    onSign(paintDerby),
    daily.onChange(() => { paintMs(); paintShop(); }),
    wallet.on(paintShop),
    onTickets(paintShop),
    mail.onChange(paintMail),
    bindActs(el, {
      talk() {
        const p = chara.partner();
        if (!p) { go('gacha'); return; }
        const r = bond.talk(p.id, { main: true });   // ★ 2026-11-30 段階3：なかよし度（話す ＋1・誕生日 ＋10）
        bubble.textContent = bond.talkLine(p.id, r);
        if (r && r.gain) gainFx(el.querySelector('.hm-hero'), r.gain, { x: 46, y: 30 });
        bubble.classList.add('show');
        clearTimeout(hideT);
        hideT = setTimeout(() => bubble.classList.remove('show'), 3400);
        live?.poke(2400);     // 押すと小さくはずむ（動いているときだけ）
        daily.note('talk');   // ミッション「パートナーと話す」
      },
      other(b) {
        const id = b.dataset.id;
        if (chara.owned(id)) { go('chara/' + id); return; }
        const g = gachaOf(id);   // ★ 2026-11-29 まだ会っていない子は、その子が出るガチャへ
        go(g ? 'gacha/' + g.id : 'gacha');
      },
      gacha(b) { go(b?.dataset?.g ? 'gacha/' + b.dataset.g : 'gacha'); },
      missions() { openMissions(); },
      shop() { go('shop'); },
      app(b) {
        if (appById(b.dataset.id)?.path) go('app/' + b.dataset.id);
        else toast(t('soon', { name: b.dataset.name }));
      },
      sites() { go('apps'); },
      news() { import('./news.js').then((N) => N.openNews()); },
      mail() { import('./mail.js').then((m) => m.openMail()); },
      lobby() { go('lobby'); },
      lobbySet() { import('./lobbyset.js').then((m) => m.openLobbySet()); },
    }),
  ];
  return () => { gone = true; live?.destroy(); offNews?.(); clearTimeout(hideT); clearTimeout(lbT); clearTimeout(greetT); offs.forEach((f) => f()); };
}

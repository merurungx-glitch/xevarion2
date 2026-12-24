// XEVARION II — メニュー（アカウント・お財布・設定・この端末の状態）
import { t, addWords } from '../core/i18n.js';
import { VERSION, BUILD, IS_DEV } from '../core/config.js';
import * as store from '../core/store.js';
import * as power from '../core/power.js';
import * as account from '../core/account.js';
import * as sync from '../core/sync.js';
import * as wallet from '../core/wallet.js';
import * as vet from '../core/veteran.js';
import * as mail from '../core/mail.js';
import * as install from '../core/install.js';
import * as swc from '../core/swc.js';
import { ico } from '../ui/icons.js';
import { esc, fmt, bindActs, loadCSS } from '../ui/dom.js';
import { openSheet, ask } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { balancesHTML } from './wallet-sheet.js';
import { headHTML, decoHTML } from './shell.js';
import * as bond from '../core/bond.js';
import { openBirthday, birthdayText } from './bond-ui.js';
import * as chara from '../core/chara.js';
import { auto as iconAuto, openIconPick } from './icon-pick.js';

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'dn.note': '開発チームからの手紙（版ごとに1通）',
  'bond.myBd': 'あなたの誕生日',
  'bond.myBdNote': '入れておくと、その日にメインの子がお祝いしてくれます',
  'bond.myBdIs': '{d}（その日にメインの子がお祝い・メールで 🎫5）',
  'bond.myBdGo': '入れる',
  'pf.idRow': 'ID カード',
  'pf.achRow': '称号と実績',
  'pf.achRowNote': 'アプリをまたいだやりこみ。段に届くとごほうびと称号',
  'pf.achRowReady': '受け取れる実績が {n} つあります',
  'earn.dev': '試験用',
  'menu.account': 'アカウント',
  'menu.signout': 'サインアウト',
  'menu.signoutAsk': 'サインアウトしますか？ この端末に残ったデータは、次にサインインしたときに使われます。',
  'menu.wallet': 'お財布',
  'menu.shop': 'ショップをひらく',
  'menu.daily': '毎日',
  'menu.open': 'ひらく',
  'menu.msNote': '今日の3つ・今週の3つ',
  'menu.lbNote': '7日で1周（休んでもつづきから）',
  'menu.newsNote': 'お知らせ・更新内容',
  'menu.newsCard': 'お知らせ・メール',
  'menu.code': 'コード入力',
  'menu.codeNote': 'コードを入れてプレゼントを受け取る',
  'menu.codeGo': '入れる',
  'menu.admin': '運営',
  'menu.adminRow': '管理画面',
  'menu.adminNote': 'お知らせ・メール・コード・合言葉の再設定',
  'menu.devAdmin': 'このアカウントを運営にする',
  'menu.devAdminOff': '運営をやめる',
  'menu.vetNote': '初代 XEVARION のアカウントをお持ちの方へ',
  'menu.vetDone': '初代のアカウント「{name}」',
  'menu.vetGo': '受け取る',
  'menu.vetSee': '見る',
  'menu.settings': '設定',
  'menu.power': '動作モード',
  'menu.power.auto': '自動',
  'menu.power.high': '高画質',
  'menu.power.balanced': 'バランス',
  'menu.power.saver': '省電力',
  'menu.power.autoNote': 'いまは「{mode}」で動いています（{why}）',
  'menu.power.note.auto': 'ふだんは「バランス」。端末の性能が低いとき・電池が 20% 以下で充電していないとき・動きがカクついたとき（5分だけ）は「省電力」に自動で切りかえます。',
  'menu.power.note.high': '高画質：いちばん豪華に。1秒60コマ・ガチャの光の粒をすべて出し、ホームのパートナーとロビーのキャラも動きます。電池は多めに使います。',
  'menu.power.note.balanced': 'バランス：1秒60コマのなめらかさと、パートナー・ロビーの動きはそのままに、ガチャの光の粒を半分にして電池を少し節約します。',
  'menu.power.note.saver': '省電力：1秒30コマに・演出を短く（ガチャはすぐ結果へ）・画面の切りかわりや光の輪をなくし、パートナーとロビーは止めた絵に。アプリの中も1秒30コマ・細かさを下げて、電池を長持ちさせます。',
  'menu.theme': '中身の色',
  'menu.theme.auto': '自動',
  'menu.theme.light': '明るい',
  'menu.theme.dark': '暗い',
  'menu.shortFx': '演出を短くする',
  'menu.shortFxNote': 'ガチャなどの演出を短い版にします',
  'menu.device': 'この端末の状態',
  'menu.fps': 'コマ数',
  'menu.load': '起動の読み込み',
  'menu.saved': '保存',
  'menu.version': '版',
  'menu.sync': '同期',
  'menu.sync.idle': '同期ずみ',
  'menu.sync.busy': '同期中…',
  'menu.sync.offline': '通信なし（あとで送ります）',
  'menu.sync.local': '手元の試験モード',
  'menu.dev': '試験用（手元だけに出ます）',
  'menu.devGive': 'XEVA +10,000・ジェム +100',
  'menu.devReset': 'このアカウントの試験データを消す',
  'menu.devResetAsk': '手元の試験用のアカウントとデータを消します。本物のデータには影響しません。',
  'menu.pass': '合言葉を変える',
  'menu.passNote': '今の合言葉を入れてから変えます',
  'menu.passGo': '変える',
  'menu.inst': 'アプリとして入れる',
  'menu.instNote': 'ホーム画面のアイコンから、全画面で開けます',
  'menu.instOn': 'アプリとして開いています',
  'menu.instOnNote': 'ホーム画面から開いた XEVARION II です',
  'menu.upd': '更新とダウンロード',
  'menu.updNote': '版・新しい版の確認・オフラインで使えるもの',
  'menu.updGo': '見る',
  'menu.updReady': '新しい版があります',
  'pw.title': '合言葉を変える',
  'pw.old': '今の合言葉',
  'pw.new': '新しい合言葉',
  'pw.new2': '新しい合言葉（もう一度）',
  'pw.lead': 'まず今の合言葉を入れてください。合っていれば、新しい合言葉に変わります。',
  'pw.note': 'ほかの端末やブラウザでは、次に開いたときに新しい合言葉でサインインし直すことがあります。パーティーの連携も新しい合言葉になります。',
  'pw.go': '変える',
  'pw.done': '合言葉を変えました',
});

const kb = (n) => (n >= 1024 * 1024 ? (n / 1048576).toFixed(1) + 'MB' : Math.round(n / 1024) + 'KB');

/** 起動の読み込み量（タイトルが「TAP TO START」になるまでに読んだもの）→ { code: プログラム, all: 絵もふくむ全部 } */
function startupBytes() {
  const until = window.__x2ready || performance.now();
  const size = (e) => e.encodedBodySize || e.transferSize || 0;
  const isCode = (u) => /\.(js|css|html|webmanifest)(\?|#|$)/.test(u) || /\/(\?|#|$)/.test(u);
  let all = 0;
  let code = 0;
  for (const e of performance.getEntriesByType('navigation')) { all += size(e); code += size(e); }
  for (const e of performance.getEntriesByType('resource')) {
    if (e.startTime > until) continue;
    all += size(e);
    if (isCode(e.name)) code += size(e);
  }
  return { all, code };
}

const seg = (key, cur, opts) => `<div class="x-seg" data-seg="${key}">${opts.map(([v, label, sub]) => `<button type="button" data-v="${v}" class="${v === cur ? 'on' : ''}">${label}${sub ? `<small>${sub}</small>` : ''}</button>`).join('')}</div>`;

export async function mount(el, { go }) {
  await loadCSS('portal/profile.css');   // ★ 2026-12-01 段階4：アカウントの自分の札（.mn-me）の見た目
  el.innerHTML = `${decoHTML()}${headHTML('menu')}<div class="p-body x-scroll"><div class="mn-body"></div></div>`;
  const body = el.querySelector('.mn-body');
  let fpsText = '—';
  let news = null; // portal/news.js（あとから読む：NEW の印に使う）
  let notes = null; // portal/devnotes.js（同じく）
  let admin = false; // 運営のアカウントか（core/admin.js であとから聞く）
  let ach = null; // core/achieve.js（あとから読む：称号・受け取れる実績の数）★ 2026-12-01 段階4

  function paint() {
    const u = account.current();
    const vm = vet.mark();
    const newsN = news ? news.unread().length : 0;
    const dnN = notes ? notes.unread().length : 0; // まだ読んでいないデベロッパーノート
    const mlN = mail.ready();
    const modeNames = { high: t('menu.power.high'), balanced: t('menu.power.balanced'), saver: t('menu.power.saver') };
    const inst = install.standalone();          // ホーム画面から開いているか（★ 2026-11-28）
    const updReady = swc.info().waiting;         // 新しい版が待っているか
    const syncText = account.backendName() === 'local' ? t('menu.sync.local') : t('menu.sync.' + sync.getStatus());
    const ic = chara.iconChar();
    const tt = ach ? ach.current() : null;          // 飾っている称号
    const achN = ach ? ach.readyCount() : 0;        // 受け取れる実績の段
    body.innerHTML = `
      <div class="mn-h">${t('menu.account')}</div>
      <div class="x-card">
        <button type="button" class="mn-me" data-act="profile">
          ${ic ? `<span class="p-avw"><img class="mn-me-ava${chara.isMax(ic.id) ? ' p-mx x-fx' : ''}${/^[a-z0-9]{1,16}$/.test(store.get('iconFr') || '') ? ' fr-' + store.get('iconFr') : ''}" src="${chara.art(ic.id, 'face-96')}" alt=""></span>` : `<span class="mn-me-ava">${ico('user')}</span>`}
          <div><b>${esc(account.profile().name)}${vm ? `<i class="p-vet">${t('vet.badge')}</i>` : ''}</b>${tt ? `<span class="p-ttl r-${tt.r}">${esc(tt.name)}</span>` : ''}<small>ID ${esc(u ? u.id : '')}</small></div>
          <span class="mn-me-go">${t('pf.idRow')}${ico('next')}</span>
        </button>
        <div class="x-row">${ico('star')}<div><b>${t('pf.achRow')}</b><small>${achN ? `<em class="mn-upd">${esc(t('pf.achRowReady', { n: achN }))}</em>` : t('pf.achRowNote')}</small></div>${achN ? `<em class="p-new">${achN}</em>` : ''}<button type="button" class="x-btn ${achN ? 'primary' : 'secondary'} small" data-act="profile">${t('menu.open')}</button></div>
        ${ic ? `<div class="x-row">${ico('chara')}<div><b>アイコン</b><small>${esc(ic.name)}${iconAuto() ? '（メインの子に合わせています）' : ''}</small></div><button type="button" class="x-btn secondary small" data-act="icon">変える</button></div>` : ''}
        <div class="x-row">${ico('user')}<div><b>${t('auth.name')}</b><small>${esc(account.profile().name)}</small></div><button type="button" class="x-btn secondary small" data-act="rename">変える</button></div>
        <div class="x-row">${ico('gift')}<div><b>${t('bond.myBd')}</b><small>${birthdayText() ? esc(t('bond.myBdIs', { d: birthdayText() })) : t('bond.myBdNote')}</small></div><button type="button" class="x-btn secondary small" data-act="birthday">${birthdayText() ? '変える' : t('bond.myBdGo')}</button></div>
        <div class="x-row">${ico('lock')}<div><b>${t('menu.pass')}</b><small>${t('menu.passNote')}</small></div><button type="button" class="x-btn secondary small" data-act="pass">${t('menu.passGo')}</button></div>
        <div class="x-row">${ico('gift')}<div><b>${t('vet.title')}</b><small>${vm ? esc(t('menu.vetDone', { name: vm.name })) : t('menu.vetNote')}</small></div><button type="button" class="x-btn ${vm ? 'secondary' : 'primary'} small" data-act="veteran">${vm ? t('menu.vetSee') : t('menu.vetGo')}</button></div>
        <div class="x-row">${ico('out')}<div><b>${t('menu.signout')}</b></div><button type="button" class="x-btn secondary small" data-act="signout">${t('menu.signout')}</button></div>
      </div>

      <div class="mn-h">${t('menu.newsCard')}</div>
      <div class="x-card">
        <div class="x-row">${ico('bell')}<div><b>${t('news.title')}</b><small>${t('menu.newsNote')}</small></div>${newsN ? `<em class="p-new">${t('news.new')}</em>` : ''}<button type="button" class="x-btn secondary small" data-act="news">${t('menu.open')}</button></div>
        <div class="x-row">${ico('note')}<div><b>${t('dn.title')}</b><small>${t('dn.note')}</small></div>${dnN ? `<em class="p-new">${t('news.new')}</em>` : ''}<button type="button" class="x-btn secondary small" data-act="devnotes">${t('menu.open')}</button></div>
        <div class="x-row">${ico('mail')}<div><b>${t('ml.title')}</b><small>${mlN ? t('ml.homeN', { n: mlN }) : t('ml.homeNone')}</small></div>${mlN ? `<em class="p-new">${mlN}</em>` : ''}<button type="button" class="x-btn secondary small" data-act="mail">${t('menu.open')}</button></div>
        <div class="x-row">${ico('key')}<div><b>${t('menu.code')}</b><small>${t('menu.codeNote')}</small></div><button type="button" class="x-btn secondary small" data-act="code">${t('menu.codeGo')}</button></div>
      </div>
      ${admin ? `
      <div class="mn-h">${t('menu.admin')}</div>
      <div class="x-card">
        <div class="x-row">${ico('gear')}<div><b>${t('menu.adminRow')}</b><small>${t('menu.adminNote')}</small></div><button type="button" class="x-btn primary small" data-act="admin">${t('menu.open')}</button></div>
      </div>` : ''}

      <div class="mn-h">${t('menu.wallet')}</div>
      <div class="x-card">${balancesHTML()}<button type="button" class="x-btn secondary block small" data-act="shop">${ico('shop')}${t('menu.shop')}</button></div>

      <div class="mn-h">${t('menu.daily')}</div>
      <div class="x-card">
        <div class="x-row">${ico('mission')}<div><b>${t('ms.title')}</b><small>${t('menu.msNote')}</small></div><button type="button" class="x-btn secondary small" data-act="missions">${t('menu.open')}</button></div>
        <div class="x-row">${ico('star')}<div><b>${t('logbo.title')}</b><small>${t('menu.lbNote')}</small></div><button type="button" class="x-btn secondary small" data-act="logbo">${t('menu.open')}</button></div>
      </div>

      <div class="mn-h">${t('menu.settings')}</div>
      <div class="x-card">
        <span class="mn-seg-l">${t('menu.power')}</span>
        ${seg('power', power.setting(), [['auto', t('menu.power.auto'), 'おすすめ'], ['high', t('menu.power.high'), '60fps'], ['balanced', t('menu.power.balanced'), '60fps'], ['saver', t('menu.power.saver'), '30fps']])}
        <p class="mn-note">${power.setting() === 'auto' ? t('menu.power.autoNote', { mode: modeNames[power.currentMode()], why: power.reason() }) + '<br>' : ''}${t('menu.power.note.' + power.setting())}</p>
        <span class="mn-seg-l">${t('menu.theme')}</span>
        ${seg('theme', power.theme(), [['auto', t('menu.theme.auto')], ['light', t('menu.theme.light')], ['dark', t('menu.theme.dark')]])}
        <div class="x-row" style="margin-top:8px"><div><b>${t('menu.shortFx')}</b><small>${t('menu.shortFxNote')}</small></div><button type="button" class="x-switch ${store.get('shortFx') ? 'on' : ''}" data-act="shortFx" aria-label="${t('menu.shortFx')}"></button></div>
        ${IS_DEV ? '' : `<div class="x-row"><div><b>${t('menu.analytics')}</b></div><button type="button" class="x-switch ${store.get('analytics') ? 'on' : ''}" data-act="analytics" aria-label="${t('menu.analytics')}"></button></div>`}
      </div>

      <div class="mn-h">${t('menu.device')}</div>
      <div class="x-card">
        <div class="x-row">${ico(inst ? 'check' : 'install')}<div><b>${inst ? t('menu.instOn') : t('menu.inst')}</b><small>${inst ? t('menu.instOnNote') : t('menu.instNote')}</small></div><button type="button" class="x-btn ${inst ? 'secondary' : 'primary'} small" data-act="install">${inst ? t('menu.updGo') : t('menu.instGo')}</button></div>
        <div class="x-row">${ico('sync')}<div><b>${t('menu.upd')}</b><small>${updReady ? `<em class="mn-upd">${t('menu.updReady')}</em>` : t('menu.updNote')}</small></div><button type="button" class="x-btn ${updReady ? 'primary' : 'secondary'} small" data-act="device">${t('menu.updGo')}</button></div>
      </div>
      <div class="x-card">
        <div class="mn-meter">
          <div><b data-m="fps">${fpsText}</b><small>${t('menu.fps')}</small></div>
          <div><b>${kb(startupBytes().code)}</b><small>${t('menu.load')}（絵をふくむと ${kb(startupBytes().all)}）</small></div>
          <div><b>${kb(store.usedBytes())}</b><small>${t('menu.saved')}</small></div>
          <div><b style="font-size:13px">${esc(syncText)}</b><small>${t('menu.sync')}</small></div>
        </div>
        <button type="button" class="x-btn secondary block small" style="margin-top:10px" data-act="fps">${ico('bolt')}コマ数をはかる（5秒）</button>
        <p class="mn-note">${t('menu.version')} ${VERSION}${BUILD === 'dev' ? '（手元）' : '・' + BUILD}</p>
      </div>

      ${IS_DEV ? `
      <div class="mn-h">${t('menu.dev')}</div>
      <div class="x-card mn-dev">
        <button type="button" class="x-btn secondary block small" data-act="devGive">${t('menu.devGive')}</button>
        <button type="button" class="x-btn secondary block small" style="margin-top:8px" data-act="devAdmin">${admin ? t('menu.devAdminOff') : t('menu.devAdmin')}</button>
        <button type="button" class="x-btn secondary block small" style="margin-top:8px" data-act="devReset">${t('menu.devReset')}</button>
      </div>` : ''}`;
  }
  paint();

  let stopFps = null;
  const acts = {
    birthday() { openBirthday(); },   // ★ 2026-11-30 段階3：あなたの誕生日（月と日だけ）
    icon() { openIconPick(); },       // ★ 2026-12-25 アイコンの子をえらぶ
    profile() { go('profile'); },     // ★ 2026-12-01 段階4：ID カード・称号と実績
    rename() {
      const s = openSheet({
        title: t('auth.name'),
        body: `<label class="x-field"><span>${t('auth.name')}</span><input maxlength="24" value="${esc(account.profile().name)}"><small>${t('auth.nameHint')}</small></label>`,
        actions: [{ label: t('btn.cancel'), value: false }, { label: t('btn.ok'), kind: 'primary', value: true }],
        onAction: async (a, api) => {
          if (!a.value) { api.close(); return; }
          try { await account.rename(api.el.querySelector('input').value); api.close(); paint(); } catch (e) { toast(e.message); }
        },
      });
      setTimeout(() => s.el.querySelector('input')?.focus(), 300);
    },
    async signout() {
      if (await ask({ title: t('menu.signout'), text: t('menu.signoutAsk'), ok: t('menu.signout') })) {
        // MagiLink の通知：サインアウトしたあとも、この端末に前の人のメッセージが届きつづけないように（★ 2026-12-24）
        await Promise.race([import('../core/link-push.js').then((p) => p.pause()).catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
        await account.signOut();
      }
    },
    /** 合言葉を変える（★ 2026-11-28）：今の合言葉 → 新しい合言葉 ×2。まちがいは板の中に出す（板は閉じない） */
    pass() {
      const f = (k, ac) => `<label class="x-field" data-f="${k}"><span>${t('pw.' + k)}</span><input type="password" autocomplete="${ac}" maxlength="64"></label>`;
      const s = openSheet({
        title: t('pw.title'),
        body: `<p class="mn-note" style="margin:0 2px 12px">${t('pw.lead')}</p>
          <input type="text" name="username" autocomplete="username" value="${esc(account.current()?.id || '')}" hidden>
          ${f('old', 'current-password')}${f('new', 'new-password')}${f('new2', 'new-password')}
          <p class="mn-err" role="alert"></p>
          <p class="mn-note">${t('pw.note')}</p>`,
        actions: [{ label: t('btn.cancel'), value: false }, { label: t('pw.go'), kind: 'primary', value: true }],
        onAction: async (a, api) => {
          if (!a.value) { api.close(); return; }
          const v = (k) => api.el.querySelector(`[data-f="${k}"] input`).value;
          const err = api.el.querySelector('.mn-err');
          const go = api.el.querySelector('.x-sheet-f .primary');
          err.textContent = '';
          go.disabled = true;
          try {
            await account.changePass({ old: v('old'), pass: v('new'), pass2: v('new2') });
            api.close();
            toast(t('pw.done'));
          } catch (e) {
            err.textContent = e.message;
          } finally { go.disabled = false; }
        },
      });
      s.el.addEventListener('keydown', (e) => {   // 入れ終えて Enter（キーボードの「開く」）で変える
        if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); s.el.querySelector('.x-sheet-f .primary')?.click(); }
      });
      setTimeout(() => s.el.querySelector('[data-f="old"] input')?.focus(), 300);
    },
    install() { import('./install.js').then((m) => m.openInstall()); },
    device() { import('./device.js').then((m) => m.openDevice()); },
    shop() { go('shop'); },   // ★ 2026-12-09 ショップ（両替・今日のチケット・チケット交換）はホームから開く画面に
    missions() { import('./missions.js').then((m) => m.openMissions()); },
    logbo() { Promise.all([import('./logbo.js'), loadCSS('portal/home.css')]).then(([m]) => m.openLogbo()); },
    news() { import('./news.js').then((N) => N.openNews()); },
    devnotes() { import('./devnotes.js').then((D) => D.openList()); },
    veteran() { import('./veteran.js').then((m) => m.openVeteran()); },
    mail() { import('./mail.js').then((m) => m.openMail()); },
    code() { import('./mail.js').then((m) => m.openCode()); },
    admin() { go('admin'); },
    async devAdmin() {
      const A = await import('../core/admin.js');
      await A.devSetAdmin(!admin);
      admin = await A.isAdmin();
      toast(admin ? '運営にしました（試験用）' : '運営をやめました（試験用）');
      paint();
    },
    shortFx() { power.setShortFx(!store.get('shortFx')); paint(); },
    analytics() {
      const on = !store.get('analytics');
      store.set('analytics', on);
      if (on) account.analytics(true);
      toast(on ? '利用状況の送信をオンにしました' : '次の起動から送らなくなります');
      paint();
    },
    fps() {
      if (stopFps) return;
      toast('5秒はかります');
      stopFps = power.loop(() => {});
      setTimeout(() => {
        fpsText = power.fps + ' fps';
        stopFps?.();
        stopFps = null;
        paint();
      }, 5000);
    },
    devGive() {
      wallet.add('xeva', 10000);
      wallet.add('gem', 100);
      import('../ui/earn.js').then((m) => m.earnCard({ xeva: 10000, gem: 100 }, { sub: t('earn.dev') }));
    },
    async devReset() {
      if (await ask({ title: t('menu.devReset'), text: t('menu.devResetAsk'), ok: '消す' })) {
        await account.devDelete();
        go('title');
      }
    },
  };

  const onSeg = (e) => {
    const b = e.target.closest('[data-seg] button');
    if (!b) return;
    const k = b.closest('[data-seg]').dataset.seg;
    if (k === 'power') power.setSetting(b.dataset.v);
    if (k === 'theme') power.setTheme(b.dataset.v);
    paint();
  };
  el.addEventListener('click', onSeg);
  const offs = [bindActs(el, acts), wallet.on(paint), power.onChange(paint), sync.onStatus(paint), store.on('profile', paint), vet.onMark(paint), mail.onChange(paint), install.onChange(paint), swc.onState(paint), bond.onChange(paint), chara.onChange(paint)];
  let gone = false;
  mail.refresh();
  import('../core/admin.js').then((A) => A.isAdmin()).then((v) => { if (!gone && v !== admin) { admin = v; paint(); } }).catch(() => {});
  import('./news.js').then((N) => {
    if (gone) return;
    news = N;
    paint();
    offs.push(N.onChange(paint));
    N.refresh();
  }).catch((e) => console.warn('news', e));
  import('../core/achieve.js').then((M) => {   // ★ 2026-12-01 段階4：称号・受け取れる実績
    if (gone) return;
    ach = M;
    paint();
    offs.push(M.onChange(paint));
  }).catch((e) => console.warn('achieve', e));
  import('./devnotes.js').then((D) => {
    if (gone) return;
    notes = D;
    paint();
    offs.push(D.onChange(paint));
  }).catch((e) => console.warn('devnotes', e));
  return () => { gone = true; stopFps?.(); offs.forEach((f) => f()); el.removeEventListener('click', onSeg); };
}

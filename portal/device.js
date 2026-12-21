// XEVARION II — 更新とダウンロード（メニューの「この端末の状態」から）
// ★ 2026-11-28 ご指定「自分の端末の更新状況やダウンロード状況を見られるようにしてください」
// ・版：この端末の版（VER と日付の版）・いちばん新しい版（サーバーの version.json）・状態（最新／受け取り中／準備できた→「更新する」）・「新しい版を確かめる」
// ・アプリとして：ホーム画面から開いているか（入れ方の板へ）
// ・この端末に入っているもの：本体・アプリ7本・大きな絵などが、オフラインで使えるだけ入っているか（Service Worker の保存）。
//   アプリごとに「ダウンロード」・「すべてダウンロード」（sw.js の message 'status'／'get'・core/swc.js の ask）
// ・手元の試験（8800・BUILD 'dev'）では SW を使わないので、版と「手元の試験モード」だけを出す
// ★★ 2026-12-09 ご指定「更新がうまくいっていないと、オフラインで開けない。オンラインのときに全部ダウンロードする形に」
//   ・新しい版は、Service Worker が**全部**（本体・アプリ・公式サイト・絵）受け取ってから「更新する」を聞く（openUpdate・sw.js と core/swc.js の頭に説明）。
//     受け取っているあいだは、下に進みぐあいの札（watchInstall）。前の「全部まとめてダウンロード」のスイッチ（2026-12-01）はなくした＝いつも全部
//   ・はじめて入れた端末など、この版のものがまだ全部は入っていないときは、通信できるときに自動で取る（downloadAll：本体 → アプリ → 公式サイト sites → 絵 lazy。
//     1組ずつ順に取り、終わったら入りぐあいを確かめて、足りなければもう2回までやり直す。途中で切れても、画面にもどったとき・通信がもどったときに続きから）
import { t, addWords } from '../core/i18n.js';
import { VERSION, BUILD } from '../core/config.js';
import * as swc from '../core/swc.js';
import * as install from '../core/install.js';
import { APPS } from './routes.js';
import { ico } from '../ui/icons.js';
import { esc, loadCSS } from '../ui/dom.js';
import { openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { showLoading } from '../ui/loading.js';

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'upd.title': '新しい版があります',
  'upd.titleReady': '新しい版の準備ができました',
  'upd.body': '「更新する」を押すと、新しい版をダウンロードしてから入れかわります。終わると自動で読みなおします。',
  'upd.bodyReady': '新しい版のダウンロードは、もう終わっています。更新すると、最新の XEVARION II になります（数秒で終わります）。',
  'upd.note': 'アプリも公式サイトもキャラの絵も、全部ダウンロードします。更新のあと、電波がなくても使えます。電波のよいところでどうぞ。',
  'upd.go': '更新する',
  'upd.later': 'あとで',
  'upd.inst': '新しい版をダウンロード中',
  'upd.dlTitle': '新しい版をダウンロードしています',
  'upd.dlBody': '終わると自動で読みなおして、新しい版になります。このまましばらくお待ちください。',
  'upd.dlP': '{p}%（{a} / {b}）',
  'upd.dlStart': 'ダウンロードを始めています…',
  'upd.dlSwap': '入れかえています…',
  'upd.dlFailB': 'ダウンロードできませんでした。電波のよいところで、もう一度ためしてください（いまの版はそのまま使えます）。',
  'upd.retry': 'もう一度',
  'upd.dlBusy': 'ダウンロード中：{name}',
  'upd.dlDone': '全部入りました（電波がなくても使えます）',
  'upd.dlFail': 'ダウンロードできなかったものがあります（押して、もう一度）',
  'upd.dlFull': 'この端末の空きが足りません（全部は入りませんでした）',
  'dv.title': '更新とダウンロード',
  'dv.here': 'この端末',
  'dv.latest': 'いちばん新しい版',
  'dv.checked': '{t} に確かめました',
  'dv.check': '新しい版を確かめる',
  'dv.checking': '確かめています…',
  'dv.st.latest': 'いちばん新しい版です',
  'dv.st.waiting': '新しい版の準備ができました（全部ダウンロードずみ）',
  'dv.st.installing': '新しい版をダウンロードしています…',
  'dv.st.instP': '新しい版をダウンロードしています… {p}%（{a} / {b}）',
  'dv.st.stopped': '新しい版のダウンロードが途中で止まりました。通信できるときに、続きから受け取ります（いまの版はそのまま使えます）',
  'dv.st.offline': '通信できないので確かめられません',
  'dv.st.dev': '手元の試験モード（直したものがいつもそのまま出ます）',
  'dv.st.none': 'このブラウザは、更新とオフラインのしくみ（Service Worker）が使えません',
  'dv.st.behind': '新しい版 {b} があります。「更新する」を押すと、ダウンロードして入れかわります',
  'dv.go': '更新する',
  'dv.app': 'アプリとして',
  'dv.appOn': 'ホーム画面から開いています',
  'dv.appOff': 'ブラウザで開いています',
  'dv.dl': 'この端末に入っているもの',
  'dv.dlNote': '通信できるときに、全部自動でダウンロードします。新しい版も、全部そろってから入れかわります。全部入っていれば、電波のないところでも使えます。',
  'dv.g.shell': '本体（ホーム・ガチャ・キャラなど）',
  'dv.g.sites': '公式サイト',
  'dv.g.lazy': 'キャラの大きな絵など',
  'dv.in': '入っています',
  'dv.part': '{n}% 入っています',
  'dv.notyet': 'まだ',
  'dv.get': 'ダウンロード',
  'dv.getting': 'ダウンロード中… {p}%',
  'dv.wait': '順番を待っています',
  'dv.all': 'すべてダウンロード（あと {mb}）',
  'dv.allDone': 'すべて入っています',
  'dv.fail': 'ダウンロードできなかったものがあります。電波のよいところでもう一度ためしてください',
  'dv.use': '保存に使っている大きさ {u}（この端末で使える {q}）',
  'dv.tidyNote': '前の版のファイルや使わなくなったフォントは、自動で片づけます（遊んだ記録は消えません）。',
  'dv.tidy': 'いらないデータを片づける',
  'dv.tidyOk': '{s} 片づけました',
  'dv.tidyNo': 'いらないデータはありませんでした',
  'dv.tidyBusy': '新しい版の用意が終わってから、自動で片づけます',
  'dv.devNote': '手元の試験モードでは、オフラインの保存を使いません（公開版で見られます）。',
  'dv.noCtl': 'もう一度ひらくと、この端末に入っているものを見られます（更新のしくみが動き始めたところです）',
});

const size = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB');
const hhmm = (ms) => new Date(ms).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
/** 日付の版（2026-11-28-2）を比べられる数の並びに */
const bkey = (b) => String(b || '').split('-').map((x) => Number(x) || 0);
const newer = (a, b) => { const x = bkey(a), y = bkey(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };

// ---- ダウンロードの列（この板のボタンと、更新のあとの自動ダウンロードで共有・1組ずつ順に） ----
const busy = {};              // 組 → 0〜1（順番を待っている組は 0）
let now = '';                 // いま取っている組
let state = null;             // SW のいちばん新しい答え（組ごとの入りぐあい）
let queue = Promise.resolve();
const busySubs = new Set();
const emitBusy = () => { for (const f of [...busySubs]) { try { f(); } catch (e) { console.error(e); } } };
/** 全部入っているか */
const allIn = (G) => Object.values(G || {}).every((s) => s.have >= s.n);
/** 組を1つずつダウンロード（SW の 'get'）。{ bad: うまくいかなかった組の数, full: 端末の空きが足りない } */
function fetchGroups(groups) {
  for (const g of groups) busy[g] ??= 0;
  emitBusy();
  const run = async () => {
    let bad = 0;
    let full = false;
    for (const g of groups) {
      now = g;
      const r = await swc.ask({ t: 'get', groups: [g] }, (p) => { busy[g] = p.all ? p.bytes / p.all : p.total ? p.done / p.total : 1; emitBusy(); });
      if (r && r.groups) state = r;
      if (!r || r.t === 'error' || r.bad) bad++;
      if (r && r.full) full = true;
      delete busy[g];
      emitBusy();
    }
    if (state && allIn(state.groups)) swc.fullDone();
    return { bad, full };
  };
  const p = queue.then(run);
  queue = p.catch(() => {});
  return p;
}

/** 下に出る進みぐあいの札（押すと「更新とダウンロード」の板） */
let pillEl = null;
let pillTimer = 0;
function pill(text, p, { done = false } = {}) {
  if (!pillEl) {
    pillEl = document.createElement('button');
    pillEl.type = 'button';
    pillEl.className = 'x-dlp';
    pillEl.setAttribute('aria-live', 'polite');
    pillEl.addEventListener('click', () => openDevice());
    document.body.appendChild(pillEl);
  }
  clearTimeout(pillTimer);
  pillEl.innerHTML = `${ico(done ? 'check' : 'install')}<span>${esc(text)}</span>${p === null ? '' : `<b>${Math.round(p * 100)}%</b>`}<i class="bar"><i style="width:${p === null ? 100 : Math.round(p * 100)}%"></i></i>`;
  pillEl.classList.toggle('done', !!done);
  requestAnimationFrame(() => pillEl.classList.toggle('show', !open));   // 「更新とダウンロード」を開いているあいだは出さない（表に出ているので）
}
function pillHide(ms) {
  clearTimeout(pillTimer);
  pillTimer = setTimeout(() => { if (pillEl) pillEl.classList.remove('show'); }, ms);
}

/** 全部まとめてダウンロード（自動・core/swc.js の fill から）：足りない組を全部。全部入ったら、その版を覚える（swc.fullDone）。true＝全部入った */
let dlRun = null;
export function downloadAll() {
  if (dlRun) return dlRun;
  dlRun = (async () => {
    let shown = false;
    let full = false;
    for (let i = 0; ; i++) {
      const st = await swc.ask({ t: 'status' });
      if (!st || !st.groups) break;                        // まだ SW が答えない（次のときにやり直す）
      state = st;
      const G = st.groups;
      const need = rowsOf(G).map((r) => r.g).filter((g) => G[g].have < G[g].n);
      if (!need.length) {
        swc.fullDone();
        if (shown) { pill(t('upd.dlDone'), null, { done: true }); pillHide(3600); }
        return true;
      }
      if (i >= 3 || full || navigator.onLine === false) break;     // 3回ためしてもだめなら、あとで
      shown = true;
      const rest = (g) => Math.max(1, G[g].bytes - G[g].haveBytes);
      const all = need.reduce((a, g) => a + rest(g), 0);
      const draw = () => pill(t('upd.dlBusy', { name: nameOf(now || need[0]) }), need.reduce((a, g) => a + rest(g) * (g in busy ? busy[g] : 1), 0) / all);
      busySubs.add(draw);
      try { full = (await fetchGroups(need)).full; } finally { busySubs.delete(draw); }
    }
    if (shown) { pill(t(full ? 'upd.dlFull' : 'upd.dlFail'), null); pillHide(6000); }
    return false;
  })().finally(() => { dlRun = null; });
  return dlRun;
}

/** 新しい版を受け取っているあいだの札（boot.js から1回だけ）。受け取り終わったら消える（「更新する」の板が出る） */
let instOn = false;
export function watchInstall() {
  if (instOn) return;
  instOn = true;
  let shown = false;
  const draw = () => {
    const p = swc.info().inst;
    if (p && p.total) {
      shown = true;
      pill(t('upd.inst'), p.all ? p.bytes / p.all : p.done / p.total);
    } else if (shown) { shown = false; pillHide(400); }
  };
  swc.onState(draw);
  draw();
}

/** 「新しい版があります」の板（更新する／あとで）。
 *  ★ 2026-12-15 ご指摘「更新するを押す前にダウンロードが始まっている」：知らせるだけ。押してからダウンロード（進みの板）→ 終わったら自動で入れかわる */
const CSS = 'portal/device.css';   // 2つの板の見た目（起動では読まない・2026-12-03）
let updOpen = null;
let dlOpen = null;
function go() {
  if (swc.info().waiting) {   // もう全部そろっている（別のタブで受け取った など）
    const L = showLoading({ delay: 0 });
    if (!swc.applyUpdate()) L.done();
    return;
  }
  openProgress();
  swc.beginUpdate();
}
/** 「更新する」のあとの進みの板（とじられない・失敗したら「もう一度」「あとで」） */
async function openProgress() {
  await loadCSS(CSS);
  if (dlOpen) return dlOpen;
  const body = () => {
    const I = swc.info();
    if (I.failN > 0 && !I.inst) return `<p class="dv-upb">${t('upd.dlFailB')}</p>`;
    const p = I.inst && I.inst.all ? I.inst.bytes / I.inst.all : I.inst && I.inst.total ? I.inst.done / I.inst.total : 0;
    const msg = I.waiting ? t('upd.dlSwap') : I.inst && I.inst.all ? t('upd.dlP', { p: Math.floor(p * 100), a: size(I.inst.bytes), b: size(I.inst.all) }) : t('upd.dlStart');
    return `<p class="dv-upb">${t('upd.dlBody')}</p><div class="dv-upg"><i class="dv-bar"><i style="width:${Math.round(p * 100)}%"></i></i><small>${msg}</small></div>`;
  };
  dlOpen = openSheet({ title: t('upd.dlTitle'), body: body(), dismiss: false });
  const s = dlOpen;
  const el = s.el.querySelector('.x-sheet-b');
  const paint = () => {
    const I = swc.info();
    el.innerHTML = body();
    if (I.failN > 0 && !I.inst) el.insertAdjacentHTML('beforeend', `<div class="dv-upbtn"><button type="button" class="x-btn secondary" data-up="later">${t('upd.later')}</button><button type="button" class="x-btn primary" data-up="retry">${t('upd.retry')}</button></div>`);
  };
  const off = swc.onState(paint);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-up]');
    if (!b) return;
    if (b.dataset.up === 'retry') { swc.beginUpdate(); paint(); }
    if (b.dataset.up === 'later') s.close(false);
  });
  s.closed.then(() => { off(); dlOpen = null; });
  return s;
}
export async function openUpdate() {
  await loadCSS(CSS);
  if (updOpen || dlOpen) return updOpen || dlOpen;
  const ready = swc.info().waiting;
  updOpen = openSheet({
    title: t(ready ? 'upd.titleReady' : 'upd.title'),
    body: `<p class="dv-upb">${t(ready ? 'upd.bodyReady' : 'upd.body')}</p><p class="dv-upn">${ico('check')}<span>${t('upd.note')}</span></p>`,
    actions: [{ label: t('upd.later'), kind: 'secondary', value: false }, { label: t('upd.go'), kind: 'primary', value: true }],
  });
  const s = updOpen;
  s.closed.then((v) => {
    updOpen = null;
    if (v === true) go();
  });
  return s;
}

/** 表に出す組（本体 → アプリ7本 → 公式サイト → 大きな絵など）。SW の一覧にある組だけ。ダウンロードもこの順 */
function rowsOf(groups) {
  const rows = [{ g: 'shell', name: t('dv.g.shell'), icon: 'home' }];
  for (const a of APPS) {
    if (!a.path) continue;
    rows.push({ g: 'app:' + a.path.split('/')[1], name: a.name, img: `assets/apps/${a.id}-96.webp` });
  }
  rows.push({ g: 'sites', name: t('dv.g.sites'), img: 'assets/apps/ngx-96.webp' });
  rows.push({ g: 'lazy', name: t('dv.g.lazy'), icon: 'chara' });
  return rows.filter((r) => groups[r.g]);
}
const nameOf = (g) => rowsOf({ [g]: 1 }).map((r) => r.name)[0] || '';

let open = null;
export async function openDevice() {
  await loadCSS(CSS);
  if (open) return open;
  let latest = null;        // サーバーの version.json
  let latestTried = false;
  let noCtl = false;
  let est = null;           // 保存の使用量

  function verPart() {
    const I = swc.info();
    let cls = 'ok';
    let msg = t('dv.st.latest');
    if (I.dev) { cls = 'dev'; msg = t('dv.st.dev'); }
    else if (!I.enabled) { cls = 'dev'; msg = t('dv.st.none'); }
    else if (I.waiting) { cls = 'new'; msg = t('dv.st.waiting'); }
    else if (I.inst && I.inst.all) { cls = 'busy'; msg = t('dv.st.instP', { p: Math.floor((100 * I.inst.bytes) / I.inst.all), a: size(I.inst.bytes), b: size(I.inst.all) }); }
    else if (I.installing) { cls = 'busy'; msg = t('dv.st.installing'); }
    else if (I.stopped) { cls = 'off'; msg = t('dv.st.stopped'); }
    else if (I.checking) { cls = 'busy'; msg = t('dv.checking'); }
    else if (latest && newer(latest.build, BUILD)) { cls = 'busy'; msg = t('dv.st.behind', { b: latest.build }); }
    else if (I.failed || (latestTried && !latest)) { cls = 'off'; msg = t('dv.st.offline'); }
    const icon = { ok: 'check', new: 'star', busy: 'sync', off: 'info', dev: 'info' }[cls];
    return `<div class="dv-sec">
      <div class="dv-ver">
        <div><small>${t('dv.here')}</small><b>VER ${esc(VERSION)}</b><span>${BUILD === 'dev' ? '（手元）' : esc(BUILD)}</span></div>
        <div><small>${t('dv.latest')}</small><b>${I.dev ? '—' : latest ? esc(latest.build) : latestTried ? '—' : '…'}</b><span>${latest && latest.at ? esc(String(latest.at).slice(0, 16).replace('T', ' ')) : ''}</span></div>
      </div>
      <p class="dv-st ${cls}">${ico(icon)}<span>${msg}</span></p>
      ${I.waiting || (!I.dev && I.enabled && !I.inst && !I.installing && (I.avail || (latest && newer(latest.build, BUILD)))) ? `<button type="button" class="x-btn primary block" data-dv="apply">${ico('sync')}${t('dv.go')}</button>` : ''}
      ${I.enabled && !I.dev ? `<button type="button" class="x-btn secondary block small" data-dv="check" ${I.checking ? 'disabled' : ''}>${I.checking ? t('dv.checking') : t('dv.check')}</button>
        ${I.lastOk ? `<p class="mn-note">${t('dv.checked', { t: hhmm(I.lastOk) })}</p>` : ''}` : ''}
    </div>`;
  }

  function appPart() {
    const on = install.standalone();
    return `<div class="dv-sec"><div class="x-row">${ico(on ? 'check' : 'phone')}<div><b>${t('dv.app')}</b><small>${on ? t('dv.appOn') : t('dv.appOff')}</small></div>
      ${on ? '' : `<button type="button" class="x-btn primary small" data-dv="install">${t('menu.instGo')}</button>`}</div></div>`;
  }

  function dlPart() {
    const I = swc.info();
    const head = `<div class="dv-h"><b>${t('dv.dl')}</b></div><p class="mn-note dv-lead">${t('dv.dlNote')}</p>`;
    if (I.dev || !I.enabled) return `<div class="dv-sec">${head}<p class="dv-st dev">${ico('info')}<span>${t('dv.devNote')}</span></p></div>`;
    if (!state) return `<div class="dv-sec">${head}${noCtl ? `<p class="dv-st off">${ico('info')}<span>${t('dv.noCtl')}</span></p>` : '<div class="dv-wait"><div class="x-spin"></div></div>'}</div>`;
    const G = state.groups || {};
    let restB = 0;
    const list = rowsOf(G).map((r) => {
      const s = G[r.g];
      const full = s.have >= s.n;
      const pct = s.n ? Math.round((100 * s.have) / s.n) : 100;
      if (!full) restB += Math.max(0, s.bytes - s.haveBytes);
      const b = busy[r.g];
      const inLine = b !== undefined && r.g !== now;   // 順番を待っている
      const right = inLine ? `<span class="dv-pct w">${ico('dots')}</span>` : b !== undefined ? `<span class="dv-pct">${Math.round(b * 100)}%</span>`
        : full ? `<span class="dv-in">${ico('check')}${t('dv.in')}</span>`
          : `<button type="button" class="x-btn secondary small" data-dv="get" data-g="${esc(r.g)}">${ico('install')}${t('dv.get')}</button>`;
      const msg = inLine ? t('dv.wait') : b !== undefined ? t('dv.getting', { p: Math.round(b * 100) }) : full ? t('dv.in') : s.have ? t('dv.part', { n: pct }) : t('dv.notyet');
      const bar = b !== undefined && !inLine ? pct + (100 - pct) * b : pct;
      return `<div class="dv-r${full ? ' full' : ''}">
        ${r.img ? `<img src="${r.img}" alt="" loading="lazy">` : `<span class="dv-ic">${ico(r.icon)}</span>`}
        <div class="dv-t"><b>${esc(r.name)}</b><small>${size(s.bytes)}${full && b === undefined ? '' : `・${msg}`}</small><i class="dv-bar"><i style="width:${bar}%"></i></i></div>
        ${right}
      </div>`;
    }).join('');
    const anyBusy = Object.keys(busy).length > 0;
    const all = restB > 0
      ? `<button type="button" class="x-btn primary block" data-dv="all" ${anyBusy ? 'disabled' : ''}>${ico('install')}${t('dv.all', { mb: size(restB) })}</button>`
      : `<p class="dv-st ok">${ico('check')}<span>${t('dv.allDone')}</span></p>`;
    const use = est && est.quota ? `<p class="mn-note">${t('dv.use', { u: size(est.usage || 0), q: size(est.quota) })}</p>` : '';
    return `<div class="dv-sec">${head}${list}${all}${use}<button type="button" class="x-btn secondary block small" data-dv="tidy" ${anyBusy ? 'disabled' : ''}>${t('dv.tidy')}</button><p class="mn-note">${t('dv.tidyNote')}</p></div>`;
  }

  const body = () => `<div class="dv">${verPart()}${appPart()}${dlPart()}</div>`;
  open = openSheet({ title: t('dv.title'), body: body() });
  pillEl?.classList.remove('show');
  const b = open.el.querySelector('.x-sheet-b');
  let alive = true;
  const paint = () => { if (alive) b.innerHTML = body(); };
  let soonT = 0;
  const soon = () => { if (!soonT) soonT = setTimeout(() => { soonT = 0; paint(); }, 180); };   // ダウンロード中の描きなおしは、まとめて

  async function loadStatus() {
    if (!swc.info().enabled) return;
    const r = await swc.ask({ t: 'status' });
    if (!alive) return;
    if (r && r.groups) { state = r; noCtl = false; if (allIn(r.groups)) swc.fullDone(); } else if (!r) noCtl = true;
    try { est = await navigator.storage?.estimate?.(); } catch { est = null; }
    paint();
  }
  async function loadLatest() {
    if (swc.info().dev) return;
    latest = await swc.latest();
    latestTried = true;
    paint();
  }
  async function get(groups) {
    const r = await fetchGroups(groups);
    if (r.bad) toast(t('dv.fail'), 3200);
    try { est = await navigator.storage?.estimate?.(); } catch {}
    paint();
  }

  open.el.addEventListener('click', async (e) => {
    const x = e.target.closest('[data-dv]');
    if (!x) return;
    const k = x.dataset.dv;
    if (k === 'apply') go();
    if (k === 'check') { await swc.checkNow(); await loadLatest(); }
    if (k === 'install') import('./install.js').then((m) => m.openInstall());
    if (k === 'tidy') {   // ★ 2026-12-21
      x.disabled = true;
      const r = await swc.ask({ t: 'tidy' });
      toast(!r || r.t === 'error' ? t('dv.noCtl') : r.busy ? t('dv.tidyBusy') : r.n ? t('dv.tidyOk', { s: size(r.bytes) }) : t('dv.tidyNo'), 2600);
      await loadStatus();
    }
    if (k === 'get' && busy[x.dataset.g] === undefined) get([x.dataset.g]);
    if (k === 'all' && state) get(rowsOf(state.groups).map((r) => r.g).filter((g) => state.groups[g].have < state.groups[g].n && busy[g] === undefined));
  });
  // ダウンロードの進み（全部終わったら、入っているものを読みなおす）
  const onBusy = () => { soon(); if (!Object.keys(busy).length) loadStatus(); };
  busySubs.add(onBusy);
  const offs = [swc.onState(paint), install.onChange(paint), () => busySubs.delete(onBusy)];
  open.closed.then(() => { alive = false; offs.forEach((f) => f()); open = null; });
  loadStatus();
  loadLatest();
  return open;
}

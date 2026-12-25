// XEVARION II — 運営の管理画面（#/admin・段階2・2026-11-24）
// ・運営のアカウント（admins/<uid> が true）だけ。ほかの人には「運営のアカウントではありません」と、自分の uid（運営の印を入れるのに使う）を出す
// ・タブ：ユーザー（★ 2026-12-01 ⑥：一覧・検索・くわしい状況）／お知らせ（news を書く・直す・消す）／メール（みんなへ・ひとりへ・消す）／
//   コード（作る・消す）／合言葉（PC の道具のコマンドを作る・★ 2026-12-01 ID を入れるとその人の名簿の行が出る＝本人か確かめてから）
// ・★ 2026-12-01 ⑥ ご回答「一覧＋くわしく」「合言葉は PC の道具のまま」：名簿＝dir（core/dir.js が本人の端末で書く）・くわしく＝users/<uid>
//   （ルールで運営だけ読める）。数は core/achieve.js の statsOf（本人の画面と同じ数え方）。その人へのメール・合言葉の再設定へもここから
// ・書けるかどうかは Firebase のルールが決める（この画面は運営にしか出さないだけ）
// ★ 運営だけが見る画面なので、言葉は i18n に入れずにここに置く（起動で読む i18n を軽く保つ・英語にしない）
import * as store from '../core/store.js';
import * as A from '../core/admin.js';
import * as chara from '../core/chara.js';
import { normItems, normCode, CODE_RE, refresh as refreshMail } from '../core/mail.js';
import { serverNow } from '../core/clock.js';
import { ID_RULE } from '../core/config.js';
import { ico } from '../ui/icons.js';
import { esc, fmt, loadCSS } from '../ui/dom.js';
import { openSheet, ask } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';

const DAY = 86400000;
const TABS = { users: 'ユーザー', news: 'お知らせ', mail: 'メール', code: 'コード', early: '先行入手', pass: '合言葉' };
const NEWS_TABS = { news: 'お知らせ', update: '更新内容' };   // ★ 2026-12-01 ご指定で「開発メモ」（dev）はやめた（前に書いた 'dev' は画面に出ない＝一覧では「開発メモ（出ません）」・直すとお知らせに）
const ACTS = { '': 'なし', gacha: 'ガチャへ', missions: 'ミッションを見る', logbo: 'ログインボーナス', veteran: 'はじまり特典' };
const ITEM_NAMES = { xeva: 'XEVA', gem: 'ジェム', ticket: '限定ガチャチケット', ticketS: '恒常ガチャチケット', lvup: 'レベルアップクリスタル', skup: 'スキルアップの書', limup: '限界突破の星', limsh: '限界突破のかけら', dtk: '馬券チケット' };
const LIMITS = [[0, 'なし'], [7, '7日'], [14, '14日'], [30, '30日'], [60, '60日']];

const pad = (n) => String(n).padStart(2, '0');
const dateOf = (at) => { const d = new Date(Number(at) + 9 * 3600000); return `${d.getUTCFullYear()}.${pad(d.getUTCMonth() + 1)}.${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`; };
const dayOf = (at) => (at ? dateOf(at).slice(0, 10) : '—');
/** 「今日 14:05」「昨日」「3日前」「2026.11.23」 */
function ago(at) {
  if (!at) return '—';
  const jd = (t) => Math.floor((Number(t) + 9 * 3600000) / DAY);
  const n = jd(serverNow()) - jd(at);
  return n <= 0 ? `今日 ${dateOf(at).slice(11)}` : n === 1 ? '昨日' : n < 30 ? `${n}日前` : dayOf(at);
}
const faceImg = (id, cls = '') => (id && chara.byId(id) ? `<img class="ad-fc ${cls}" src="${chara.art(id, 'face-96')}" alt="">` : `<span class="ad-fc ${cls}">${ico('user')}</span>`);
const itemsText = (it) => Object.entries(normItems(it)).map(([k, n]) => `${ITEM_NAMES[k]} ${fmt(n)}`).join('・') || '—';
const untilText = (u) => (u ? `${dateOf(u)} まで${u <= serverNow() ? '（過ぎた）' : ''}` : '期限なし');
const bodyHTML = (s) => esc(s || '').replace(/\n/g, '<br>');
const errText = (e) => (/permission|denied/i.test(String(e?.code || e?.message || ''))
  ? '読み書きできませんでした（Firebase のルールを貼り直したか・admins に運営の印があるかを確かめてください）'
  : `うまくいきませんでした（${String(e?.message || e)}）`);
const seg = (name, cur, opts) => `<div class="x-seg ad-seg" data-seg="${name}">${Object.entries(opts).map(([v, l]) => `<button type="button" data-v="${v}" class="${v === cur ? 'on' : ''}">${l}</button>`).join('')}</div>`;
const select = (name, cur, opts) => `<select data-f="${name}">${opts.map(([v, l]) => `<option value="${v}"${String(v) === String(cur) ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
const itemFields = (it = {}) => `<div class="ad-items">${Object.entries(ITEM_NAMES).map(([k, l]) => `<label class="x-field"><span>${l}</span><input data-item="${k}" type="number" inputmode="numeric" min="0" step="1" value="${it[k] || ''}" placeholder="0"></label>`).join('')}</div>`;
function copy(text) {
  (navigator.clipboard?.writeText(text) || Promise.reject(new Error('no clipboard')))
    .then(() => toast('コピーしました'))
    .catch(() => toast('コピーできませんでした（長押しで選んでコピーしてください）'));
}

// ★ 2026-12-21 ご指定「サッカーのための配布を楽に」：相手とスコアだけで、題と本文を作る
const CLUBS = ['鹿島アントラーズ', '水戸ホーリーホック', '浦和レッズ', '柏レイソル', 'FC東京', '東京ヴェルディ', 'FC町田ゼルビア', '川崎フロンターレ', '横浜F・マリノス', '清水エスパルス', '名古屋グランパス', '京都サンガF.C.', 'ガンバ大阪', 'セレッソ大阪', 'ヴィッセル神戸', 'ファジアーノ岡山', 'サンフレッチェ広島', 'アビスパ福岡', 'V・ファーレン長崎'];
const FB_TEAM = 'ジェフユナイテッド市原・千葉';
/** n日後の 23:59 まで（日本の時刻）→ { until, text:'1/31（日）23:59' } */
function dayEnd(n) {
  const J = 9 * 3600000, until = (Math.floor((serverNow() + J) / DAY) + n + 1) * DAY - J, d = new Date(until - 1 + J);
  return { until, text: `${d.getUTCMonth() + 1}/${d.getUTCDate()}（${'日月火水木金土'[d.getUTCDay()]}）23:59` };
}

/** 入力の板（form）。onSave(api の q) が true を返したら閉じる */
function formSheet({ title, body, ok, onSave }) {
  let busy = false;
  const s = openSheet({
    title,
    body: `<div class="ad-f">${body}<p class="ad-err" aria-live="polite"></p></div>`,
    actions: [{ label: 'やめる', value: false }, { label: ok, kind: 'primary', value: 'go' }],
    onAction: async (a, api) => {
      if (a.value !== 'go') { api.close(null); return; }
      if (busy) return;
      const err = api.el.querySelector('.ad-err');
      const q = (n) => api.el.querySelector(`[data-f="${n}"]`);
      const segv = (n) => api.el.querySelector(`[data-seg="${n}"] .on`)?.dataset.v || '';
      const items = () => {
        const o = {};
        api.el.querySelectorAll('[data-item]').forEach((i) => { o[i.dataset.item] = i.value; });
        return normItems(o);
      };
      busy = true;
      err.textContent = '';
      try {
        const res = await onSave({ q, segv, items, err });
        if (res === true) api.close('ok');
      } catch (e) { err.textContent = errText(e); } finally { busy = false; }
    },
  });
  // 種類などの切りかえ（data-seg）。宛先の「ひとり」だけ ID の欄を出す
  s.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-seg] button');
    if (!b) return;
    b.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    if (b.parentElement.dataset.seg === 'to') s.el.querySelectorAll('[data-when]').forEach((x) => { x.hidden = x.dataset.when !== b.dataset.v; });
  });
  return s;
}

export async function mount(el, { go }) {
  await loadCSS('portal/admin.css'); // 管理画面の見た目（起動では読まない）
  el.innerHTML = `<header class="x-head"><button type="button" class="ad-back" data-back aria-label="もどる">${ico('back')}</button><h1>ADMIN</h1></header>
    <div class="p-body x-scroll"><div class="ad"><p class="ad-wait">確かめています…</p></div></div>`;
  el.querySelector('[data-back]').addEventListener('click', () => go('menu'));
  const root = el.querySelector('.ad');
  let gone = false;

  if (!(await A.isAdmin())) {
    const uid = store.userId() || '';
    root.innerHTML = `<div class="ad-no">
        <b>運営のアカウントではありません</b>
        <p>このアカウントを運営にするには、Firebase コンソールの Realtime Database（データ）で、<code>admins</code> の下に次の番号（uid）を名前にして <code>true</code> を入れてください。入れたら、この画面を開きなおします。</p>
        <div class="ad-copy"><code>${esc(uid)}</code><button type="button" class="x-btn secondary small" data-copy="${esc(uid)}">コピー</button></div>
      </div>`;
    root.addEventListener('click', (e) => { const c = e.target.closest('[data-copy]'); if (c) copy(c.dataset.copy); });
    return () => { gone = true; };
  }

  let tab = 'users';
  root.innerHTML = `${seg('tab', tab, TABS)}<div class="ad-body"></div>`;
  const body = root.querySelector('.ad-body');
  let seq = 0;
  /** タブを切りかえる（ほかのタブから：その人へのメール・合言葉の再設定へ） */
  function setTab(k) {
    tab = k;
    root.querySelectorAll('[data-seg="tab"] button').forEach((x) => x.classList.toggle('on', x.dataset.v === k));
    return paint();
  }

  // ── ユーザー（★ 2026-12-01 ⑥：名簿の一覧・検索・くわしい状況） ──
  let users = null;   // 名簿（読んだもの）
  let uq = '';        // 探す文字
  async function loadUsers(force = false) {
    if (!users || force) users = await A.listUsers();
    return users;
  }
  function usersList() {
    const q = uq.trim().toLowerCase();
    const xs = users.filter((u) => !q || u.id.includes(q) || u.name.toLowerCase().includes(q) || u.uid.toLowerCase().includes(q));
    if (!xs.length) return `<p class="ad-empty">${users.length ? '見つかりません' : 'まだだれもいません（この版のあとに XEVARION II をひらいた人から出ます）'}</p>`;
    return `<p class="ad-cnt">${xs.length} 人${q ? `（${users.length} 人のうち）` : '・最後に開いた順'}</p>` + xs.map((u) => `<button type="button" class="ad-u" data-user="${esc(u.uid)}">
        ${faceImg(u.face)}<div class="ad-ut"><b>${esc(u.name)}</b><small>ID ${esc(u.id)}</small><small>最後に開いた ${esc(ago(u.seen))}・はじめた日 ${dayOf(u.at)}${u.ver ? `・VER ${esc(u.ver)}` : ''}</small></div>${ico('next')}</button>`).join('');
  }
  async function usersView() {
    await loadUsers(true);
    return `<div class="ad-tools"><input class="ad-q" type="search" data-uq maxlength="24" placeholder="ID・表示名で探す" value="${esc(uq)}" autocapitalize="off" autocorrect="off" spellcheck="false">
        <button type="button" class="x-btn secondary small" data-urefresh aria-label="読みなおす">${ico('sync')}</button></div>
      <p class="ad-note">名簿に出るのは、VER 1.1.0 のあとに一度 XEVARION II をひらいた人です。押すと、その人のくわしい状況（お財布・キャラ・記録など）が見られます。合言葉を忘れた人の本人確認にも使えます。</p>
      <div class="ad-ul">${usersList()}</div>`;
  }

  /** その人のくわしい状況（板） */
  async function openUser(uid) {
    const u = (users || []).find((x) => x.uid === uid) || { uid, id: '', name: '', face: '', at: 0, seen: 0, ver: '' };
    const sheet = openSheet({
      title: u.name || 'ユーザー',
      body: '<div class="ad-ud"><p class="ad-wait">読んでいます…</p></div>',
      actions: [{ label: 'メールを送る', kind: 'secondary', value: 'mail' }, { label: '合言葉を再設定', kind: 'secondary', value: 'pass' }],
    });
    sheet.closed.then((v) => {
      if (v === 'mail') mailForm({ id: u.id });
      if (v === 'pass') setTab('pass').then(() => setPassId(u.id));
    });
    sheet.el.addEventListener('click', (e) => { const c = e.target.closest('[data-copy]'); if (c) copy(c.dataset.copy); });
    const box = sheet.el.querySelector('.ad-ud');
    try {
      const [raw, ach, bond] = await Promise.all([A.readUser(uid), import('../core/achieve.js'), import('../core/bond.js')]);
      if (!box.isConnected) return;
      box.innerHTML = raw ? userHTML(u, raw, ach, bond) : '<p class="ad-err">このアカウントの記録が見つかりません（消されたアカウントかもしれません）</p>';
    } catch (e) { if (box.isConnected) box.innerHTML = `<p class="ad-err">${esc(errText(e))}</p>`; }
  }
  function userHTML(u, raw, ach, bond) {
    const G = A.rawGetter(raw.data);
    const P = raw.profile || {};
    const S = ach.statsOf(G.get, G.rec);
    const w = G.get('wallet') || {}, orbit = G.get('orbit') || {}, cp = G.get('copies') || {}, bp = G.get('bond') || {};
    const partner = G.get('partner'), icon = G.get('icon'), vet = G.get('vet'), bday = G.get('bday');
    const days = Object.keys(G.get('logbo') || {}).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
    const got = G.get('achGot') || {};
    let gotN = 0, readyN = 0;
    for (const a of ach.ACH) a.at.forEach((at, i) => { const k = `a:${a.id}:${i + 1}`; if (got[k]) gotN++; else if ((Number(S[a.v]) || 0) >= at) readyN++; });
    const rank = ach.RANKS.reduce((r, x) => (gotN >= x.at ? x : r), ach.RANKS[0]);
    const tid = G.get('myTitle');
    const titleName = !tid ? 'なし' : tid === 'vet' ? '初代からの仲間' : String(tid).startsWith('bond:') ? `${chara.byId(tid.slice(5))?.name || '?'}の親友` : (() => { const [aid, n] = String(tid).split(':'); return ach.achById(aid)?.titles[Number(n) - 1] || tid; })();
    const mails = Object.keys(G.get('mailgot') || {}), codes = Object.keys(G.get('codegot') || {});
    const glog = (Array.isArray(G.get('glog')) ? G.get('glog') : []).filter((x) => x && x.type === 'char').slice(0, 5);
    const row = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
    const copyBtn = (v) => `<button type="button" class="ad-cp" data-copy="${esc(v)}">コピー</button>`;
    const charsHTML = chara.CHARS.map((c) => {
      const n = Math.max(0, Number(cp[c.id]) || 0);
      const lv = bond.levelOf(Math.max(0, Number(bp[c.base || c.id]) || 0));
      const st = !n ? 'まだ' : n >= chara.MAX_COPIES ? '完凸' : `${n - 1}凸`;
      const tags = [partner === c.id ? 'メイン' : '', icon === c.id ? 'アイコン' : ''].filter(Boolean);
      return `<div class="ad-ch${n ? '' : ' no'}">${faceImg(c.id, n >= chara.MAX_COPIES ? 'mx' : '')}<b>${esc(c.name)}</b><small>${st}${n && !c.base ? `・Lv.${lv}` : ''}</small>${tags.length ? `<em>${tags.join('・')}</em>` : ''}</div>`;
    }).join('');
    return `<p class="ad-note ad-hint">本人確認には、表示名・メインの子・持っている子・はじめたころ・だいたいの XEVA などを本人に聞いて、ここと照らし合わせてください（合言葉は聞きません）。</p>
      <h3 class="ad-h">アカウント</h3>
      <div class="ad-dl">
        ${row('ID', `${esc(P.id || u.id)}${copyBtn(P.id || u.id)}`)}
        ${row('表示名', esc(P.name || u.name || '—'))}
        ${row('uid', `<code>${esc(u.uid)}</code>${copyBtn(u.uid)}`)}
        ${row('はじめた日', P.createdAt ? dateOf(P.createdAt) : dayOf(u.at))}
        ${row('最後に開いた', u.seen ? `${dateOf(u.seen)}（${esc(ago(u.seen))}）` : '—')}
        ${row('最後に記録が届いた', G.last ? dateOf(G.last) : '—')}
        ${row('使っている版', u.ver ? `VER ${esc(u.ver)}` : '—')}
        ${row('はじまり特典', vet && vet.name ? `受け取りずみ（初代「${esc(vet.name)}」）` : 'まだ')}
        ${row('あなたの誕生日', bday && bday.m ? `${Number(bday.m)}月${Number(bday.d)}日` : '入れていない')}
      </div>
      <h3 class="ad-h">お財布</h3>
      <div class="ad-dl ad-dl2">
        ${row('XEVA', fmt(w.xeva))}${row('ジェム', fmt(w.gem))}${row('限定ガチャチケット', fmt(w.ticket))}${row('恒常ガチャチケット', fmt(w.ticketS))}${['lvup', 'skup', 'limup', 'limsh', 'dtk'].map((k) => row(ITEM_NAMES[k], fmt(w[k]))).join('')}${row('ゴールドチケット', fmt(orbit.gold))}${row('シルバーチケット', fmt(orbit.silver))}${orbit.pt > 0 ? row('オービット（引きかえ前）', fmt(orbit.pt)) : ''}
      </div>
      <h3 class="ad-h">キャラ（${S.meet} / ${S.charsAll} 人・完凸 ${S.max} 人）</h3>
      <div class="ad-chs">${charsHTML}</div>
      <h3 class="ad-h">毎日・ガチャ</h3>
      <div class="ad-dl">
        ${row('ログインボーナス', `${days.length} 日${days.length ? `（最後 ${days[days.length - 1].replace(/-/g, '.')}）` : ''}`)}
        ${row('今日のミッション3つとも', `${fmt(S.daily)} 日`)}
        ${row('今週のミッション3つとも', `${fmt(S.week)} 週`)}
        ${row('ガチャをひいた回数', `${fmt(S.pull)} 回`)}
        ${row('最近出たキャラ', glog.length ? glog.map((x) => `${esc(chara.byId(x.id)?.name || x.id)}${x.pity ? '（天井）' : ''}<small> ${x.at ? dayOf(x.at) : ''}</small>`).join('<br>') : 'なし')}
      </div>
      <h3 class="ad-h">アプリ</h3>
      <div class="ad-dl">
        ${row('MagiLex', `といた問題 ${fmt(S.lexQ)}・習得 ${fmt(S.lexM)}`)}
        ${row('MagiDerby', `的中 ${fmt(S.derbyHit)} 枚・いちばん大きい払い戻し ${fmt(S.derbyBig)} XEVA`)}
        ${row('MagiBurst II', `クリア ${fmt(S.burstC)} クエスト・星 ${fmt(S.burstS)}`)}
        ${row('MagiCadenza', `クリア ${fmt(S.cadC)} ステージ・星 ${fmt(S.cadS)}`)}
        ${row('パーティーゲーム', `あそんだ ${fmt(S.party)} 回・1位 ${fmt(S.win)} 回`)}
        ${row('MagiYacht', `最高点 ${fmt(S.yacht)}（1回モード ${fmt(S.yacht1)}）・ヨット ${fmt(S.yachtY)} 回`)}
      </div>
      <h3 class="ad-h">実績・称号</h3>
      <div class="ad-dl">
        ${row('受け取った段', `${gotN} / ${ach.TOTAL}（${rank.name}）${readyN ? `・受け取れる段 ${readyN}` : ''}`)}
        ${row('飾っている称号', esc(titleName))}
      </div>
      <h3 class="ad-h">メール・コード</h3>
      <div class="ad-dl">
        ${row('受け取ったメール', `${mails.length} 通`)}
        ${row('入れたコード', codes.length ? codes.map(esc).join('・') : 'なし')}
      </div>`;
  }

  async function paint() {
    const my = ++seq;
    body.innerHTML = '<p class="ad-wait">読んでいます…</p>';
    let html;
    try { html = await VIEWS[tab](); } catch (e) { html = `<p class="ad-err">${esc(errText(e))}</p>`; }
    if (my === seq && !gone) body.innerHTML = html;
  }

  // ── お知らせ ──
  async function newsView() {
    const v = await A.read('news');
    const rows = Object.entries(v).filter(([, x]) => x && typeof x.title === 'string').sort((a, b) => (Number(b[1].at) || 0) - (Number(a[1].at) || 0));
    return `<button type="button" class="x-btn primary block" data-new="news">${ico('plus')}お知らせを書く</button>
      <p class="ad-note">ここで書いたお知らせは、みんなの「お知らせ」に出ます（開いている人には10分以内）。版といっしょに配るお知らせ（更新内容など）は <code>src/portal/news-data.js</code>。</p>
      ${rows.length ? rows.map(([id, x]) => `<div class="ad-i">
          <div class="ad-m"><span class="x-chip">${NEWS_TABS[x.tab] || (x.tab === 'dev' ? '開発メモ（出ません）' : 'お知らせ')}</span><small>${dateOf(x.at)}${x.until ? '・' + untilText(Number(x.until)) : ''}${x.act ? '・ボタン「' + (ACTS[x.act] || x.act) + '」' : ''}</small></div>
          <b>${esc(x.title)}</b>${x.body ? `<p>${bodyHTML(x.body)}</p>` : ''}
          <div class="ad-b"><button type="button" class="x-btn secondary small" data-edit-news="${esc(id)}">直す</button><button type="button" class="x-btn secondary small" data-del="news/${esc(id)}" data-what="お知らせ「${esc(x.title)}」">消す</button></div>
        </div>`).join('') : '<p class="ad-empty">まだありません</p>'}`;
  }
  function newsForm(id, x) {
    const limits = x && x.until ? [['keep', `そのまま（${untilText(Number(x.until))}）`], ...LIMITS] : LIMITS;
    formSheet({
      title: id ? 'お知らせを直す' : 'お知らせを書く',
      ok: id ? '直す' : '出す',
      body: `<span class="ad-l">種類</span>${seg('tab', x?.tab || 'news', NEWS_TABS)}
        <label class="x-field"><span>題</span><input data-f="title" maxlength="80" value="${esc(x?.title || '')}"></label>
        <label class="x-field"><span>本文</span><textarea data-f="body" maxlength="2000" rows="6">${esc(x?.body || '')}</textarea><small>改行はそのまま出ます（HTML は文字のまま）</small></label>
        <label class="x-field"><span>ボタン</span>${select('act', x?.act || '', Object.entries(ACTS))}</label>
        <label class="x-field"><span>出す期限</span>${select('limit', x && x.until ? 'keep' : 0, limits)}</label>`,
      onSave: async ({ q, segv, err }) => {
        const title = q('title').value.trim();
        if (!title) { err.textContent = '題を入れてください'; return false; }
        const rec = { at: Number(x?.at) || serverNow(), tab: segv('tab') || 'news', title, body: q('body').value.replace(/\r/g, '').trim() };
        const act = q('act').value;
        if (act) rec.act = act;
        const lim = q('limit').value;
        if (lim === 'keep' && x?.until) rec.until = Number(x.until);
        else if (Number(lim) > 0) rec.until = serverNow() + Number(lim) * DAY;
        await A.write(`news/${id || A.newId()}`, rec);
        toast(id ? 'お知らせを直しました' : 'お知らせを出しました');
        import('./news.js').then((N) => N.refresh({ force: true })).catch(() => {});
        paint();
        return true;
      },
    });
  }

  // ── メール ──
  async function mailView() {
    const [all, to] = await Promise.all([A.read('mail/all'), A.read('mail/to')]);
    const rows = [];
    for (const [mid, m] of Object.entries(all)) rows.push({ path: `mail/all/${mid}`, who: 'みんな', m });
    for (const [id, box] of Object.entries(to)) for (const [mid, m] of Object.entries(box || {})) rows.push({ path: `mail/to/${id}/${mid}`, who: `ID ${id}`, m });
    const list = rows.filter((r) => r.m && typeof r.m.title === 'string').sort((a, b) => (Number(b.m.at) || 0) - (Number(a.m.at) || 0));
    return `<button type="button" class="x-btn primary block" data-new="mail">${ico('mail')}メールを送る</button>
      <button type="button" class="x-btn secondary block" data-new="fb">⚽ サッカーの勝利記念を配る</button>
      <p class="ad-note">受け取ったかどうかは、それぞれのアカウントに記録されます（1人1回）。消すと、まだ受け取っていない人は受け取れなくなります。</p>
      ${list.length ? list.map((r) => `<div class="ad-i${r.m.until && Number(r.m.until) <= serverNow() ? ' old' : ''}">
          <div class="ad-m"><span class="x-chip">${esc(r.who)}</span><small>${dateOf(r.m.at)}・${untilText(Number(r.m.until) || 0)}</small></div>
          <b>${esc(r.m.title)}</b><p class="ad-it">${itemsText(r.m.items)}</p>${r.m.body ? `<p>${bodyHTML(r.m.body)}</p>` : ''}
          <div class="ad-b"><button type="button" class="x-btn secondary small" data-del="${esc(r.path)}" data-what="メール「${esc(r.m.title)}」">消す</button></div>
        </div>`).join('') : '<p class="ad-empty">まだありません</p>'}`;
  }
  /** pre.id：その人あて（★ 2026-12-01 ユーザーのくわしい状況から） */
  function mailForm(pre = {}) {
    const one = !!pre.id;
    formSheet({
      title: 'メールを送る',
      ok: '送る',
      body: `<span class="ad-l">宛先</span>${seg('to', one ? 'one' : 'all', { all: 'みんな', one: 'ひとり（ID）' })}
        <label class="x-field" data-when="one"${one ? '' : ' hidden'}><span>相手の ID</span><input data-f="id" maxlength="16" value="${esc(pre.id || '')}" autocapitalize="off" autocorrect="off" spellcheck="false"><small>XEVARION II の ID（半角の英小文字・数字・_）</small></label>
        <label class="x-field"><span>題</span><input data-f="title" maxlength="80"></label>
        <label class="x-field"><span>本文</span><textarea data-f="body" maxlength="2000" rows="5"></textarea></label>
        <span class="ad-l">プレゼント（1つ以上）</span>${itemFields()}
        <label class="x-field"><span>受け取り期限</span>${select('limit', 30, LIMITS)}</label>`,
      onSave: async ({ q, segv, items, err }) => {
        const toOne = segv('to') === 'one';
        const id = q('id').value.trim().toLowerCase();
        if (toOne && !ID_RULE.test(id)) { err.textContent = 'ID は半角の英小文字・数字・_ で3〜16文字です'; return false; }
        const title = q('title').value.trim();
        if (!title) { err.textContent = '題を入れてください'; return false; }
        const it = items();
        if (!Object.keys(it).length) { err.textContent = 'プレゼントを1つ以上入れてください'; return false; }
        const who = toOne ? `ID「${id}」` : 'みんな';
        if (!(await ask({ title: 'メールを送る', text: `${esc(who)}に「${esc(title)}」（${esc(itemsText(it))}）を送りますか？`, ok: '送る' }))) return false;
        const rec = { at: serverNow(), title, items: it };
        const b = q('body').value.replace(/\r/g, '').trim();
        if (b) rec.body = b;
        const days = Number(q('limit').value);
        if (days > 0) rec.until = serverNow() + days * DAY;
        await A.write(toOne ? `mail/to/${id}/${A.newId()}` : `mail/all/${A.newId()}`, rec);
        toast('メールを送りました');
        refreshMail({ force: true }); // この端末のメールの数もすぐに
        paint();
        return true;
      },
    });
  }

  // ── サッカーの勝利記念（相手とスコアを入れるだけ → みんなへのメール） ──
  function fbForm() {
    const score = (n, v) => `<span class="ad-sc"><button type="button" data-sc="${n}" data-d="-1" aria-label="1へらす">−</button><input data-f="${n}" type="number" inputmode="numeric" min="0" max="30" value="${v}"><button type="button" data-sc="${n}" data-d="1" aria-label="1ふやす">＋</button></span>`;
    const read = (el) => {
      const q = (n) => el.querySelector(`[data-f="${n}"]`).value.trim();
      const a = Math.max(0, Math.floor(+q('a')) || 0), b = Math.max(0, Math.floor(+q('b')) || 0), xeva = Math.max(0, Math.floor(+q('xeva')) || 0);
      const lim = dayEnd(Number(q('limit')) || 30), short = q('team') === FB_TEAM ? 'ジェフ千葉' : q('team');
      return { team: q('team'), vs: q('vs'), a, b, xeva, until: lim.until, title: `${short} 勝利記念プレゼント`,
        body: `${q('team')}が、${q('vs') || '（相手）'}に ${a}-${b} で勝利しました！\n勝利を記念して、みなさんへ ${fmt(xeva)} XEVA をお届けします。\n受け取り期限は ${lim.text} です。\nNGX × ISHIDA Production` };
    };
    const s = formSheet({
      title: 'サッカーの勝利記念',
      ok: 'みんなに送る',
      body: `<label class="x-field"><span>勝ったチーム</span><input data-f="team" maxlength="30" value="${FB_TEAM}"></label>
        <label class="x-field"><span>相手</span><input data-f="vs" maxlength="30" list="ad-clubs" placeholder="えらぶか、書く"><datalist id="ad-clubs">${CLUBS.map((c) => `<option value="${c}">`).join('')}</datalist></label>
        <span class="ad-l">スコア（勝ったチーム − 相手）</span><div class="ad-score">${score('a', 1)}<b>−</b>${score('b', 0)}</div>
        <label class="x-field"><span>配る XEVA</span><input data-f="xeva" type="number" inputmode="numeric" min="1" step="500" value="3000"></label>
        <div class="ad-q4">${[1000, 3000, 5000, 10000].map((n) => `<button type="button" data-xv="${n}">${fmt(n)}</button>`).join('')}</div>
        <label class="x-field"><span>受け取り期限</span>${select('limit', 30, LIMITS.slice(1))}</label>
        <span class="ad-l">できあがり</span><div class="ad-pv"></div>`,
      onSave: async ({ err }) => {
        const r = read(s.el);
        if (!r.team || !r.vs) { err.textContent = 'チームの名前を入れてください'; return false; }
        if (r.a <= r.b) { err.textContent = '勝ったチームの点を、相手より多くしてください'; return false; }
        if (!r.xeva) { err.textContent = '配る XEVA を入れてください'; return false; }
        if (!(await ask({ title: 'みんなに送る', text: `「${esc(r.title)}」（${esc(r.vs)}に ${r.a}-${r.b}）で、みんなに ${fmt(r.xeva)} XEVA を送りますか？`, ok: '送る' }))) return false;
        await A.write(`mail/all/${A.newId()}`, { at: serverNow(), title: r.title, body: r.body, items: { xeva: Math.min(r.xeva, 1e6) }, until: r.until });
        toast('勝利記念を送りました');
        refreshMail({ force: true });
        paint();
        return true;
      },
    });
    const pv = () => { const r = read(s.el); s.el.querySelector('.ad-pv').innerHTML = `<b>${esc(r.title)}</b><p>${bodyHTML(r.body)}</p>`; };
    s.el.addEventListener('input', pv);
    s.el.addEventListener('click', (e) => {
      const c = e.target.closest('[data-sc]'), x = e.target.closest('[data-xv]');
      if (c) { const i = s.el.querySelector(`[data-f="${c.dataset.sc}"]`); i.value = Math.max(0, Math.min(30, (+i.value || 0) + +c.dataset.d)); }
      if (x) s.el.querySelector('[data-f="xeva"]').value = x.dataset.xv;
      if (c || x) pv();
    });
    pv();
  }

  // ── コード ──
  async function codeView() {
    const v = await A.read('codes');
    const rows = Object.entries(v).filter(([, x]) => x && typeof x === 'object').sort((a, b) => (Number(b[1].at) || 0) - (Number(a[1].at) || 0));
    return `<button type="button" class="x-btn primary block" data-new="code">${ico('plus')}コードを作る</button>
      <p class="ad-note">コードを知っている人は、メニューの「コード入力」で受け取れます（1つのアカウントで1回）。消すと、それからは受け取れません。</p>
      ${rows.length ? rows.map(([c, x]) => `<div class="ad-i${x.until && Number(x.until) <= serverNow() ? ' old' : ''}">
          <div class="ad-m"><code class="ad-code">${esc(c)}</code><small>${dateOf(x.at)}・${untilText(Number(x.until) || 0)}</small></div>
          ${x.title ? `<b>${esc(x.title)}</b>` : ''}<p class="ad-it">${itemsText(x.items)}</p>
          <div class="ad-b"><button type="button" class="x-btn secondary small" data-copy="${esc(c)}">コピー</button><button type="button" class="x-btn secondary small" data-del="codes/${esc(c)}" data-what="コード ${esc(c)}">消す</button></div>
        </div>`).join('') : '<p class="ad-empty">まだありません</p>'}`;
  }
  function codeForm() {
    const s = formSheet({
      title: 'コードを作る',
      ok: '作る',
      body: `<label class="x-field"><span>コード</span><span class="ad-row"><input data-f="code" maxlength="16" value="${A.randomCode()}" autocapitalize="characters" autocorrect="off" spellcheck="false"><button type="button" class="x-btn secondary small" data-regen>作りなおす</button></span><small>英字と数字の4〜16文字（大文字になります）</small></label>
        <label class="x-field"><span>題（受け取った人に見える）</span><input data-f="title" maxlength="60" placeholder="例：リリース記念"></label>
        <span class="ad-l">プレゼント（1つ以上）</span>${itemFields()}
        <label class="x-field"><span>使える期限</span>${select('limit', 30, LIMITS)}</label>`,
      onSave: async ({ q, items, err }) => {
        const c = normCode(q('code').value);
        if (!CODE_RE.test(c)) { err.textContent = 'コードは英字と数字の4〜16文字です'; return false; }
        const it = items();
        if (!Object.keys(it).length) { err.textContent = 'プレゼントを1つ以上入れてください'; return false; }
        if (Object.keys(await A.read(`codes/${c}`)).length) { err.textContent = 'そのコードはもうあります'; return false; }
        const rec = { at: serverNow(), items: it };
        const title = q('title').value.trim();
        if (title) rec.title = title;
        const days = Number(q('limit').value);
        if (days > 0) rec.until = serverNow() + days * DAY;
        await A.write(`codes/${c}`, rec);
        toast(`コード ${c} を作りました`);
        paint();
        return true;
      },
    });
    s.el.querySelector('[data-regen]').addEventListener('click', () => { s.el.querySelector('[data-f="code"]').value = A.randomCode(); });
  }

  // ── 合言葉の再設定（PC の道具）。★ 2026-12-01 ⑥ ご回答「PC の道具のまま」：ID を入れると名簿の行（本人か確かめる）→ コマンド ──
  async function passView() {
    loadUsers().catch(() => {});   // ID を入れたときに名簿の行を出す（読めなければ出さないだけ）
    return `<div class="ad-pass">
        <p class="ad-note">合言葉の再設定は、運営の PC の道具で行います（XEVARION II はサーバーのない作りなので、画面からは変えられません）。変えると、その人のほかの端末はサインアウトされます。</p>
        <ol class="ad-ol ad-steps">
          <li><b>本人か確かめる</b>：ID を入れると、その人の名簿の行が出ます。「くわしく見る」で、表示名・メインの子・持っている子・はじめたころなどを本人に聞いて照らし合わせてください（合言葉は聞きません）</li>
          <li><b>コマンドを打つ</b>：下のコマンドをコピーして、運営の PC の XEVARION2 のフォルダで打つ</li>
          <li><b>本人に伝える</b>：新しい合言葉は、XEVARION II の外（直接・ふだんの連絡の方法）で伝える（その人はサインインできないので、II のメールでは届きません）。サインインできたら、メニューの「合言葉を変える」で自分の合言葉に変えてもらう</li>
        </ol>
        <label class="x-field"><span>合言葉を変える人の ID</span><input data-pass-id maxlength="16" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
        <div class="ad-who" data-pass-who></div>
        <span class="ad-l">XEVARION2 のフォルダで打つコマンド</span>
        <div class="ad-copy"><code data-pass-cmd>python -X utf8 tools/reset_pass.py ID</code><button type="button" class="x-btn secondary small" data-copy-cmd>コピー</button></div>
        <p class="ad-note">新しい合言葉を2回聞かれます（<code>--random</code> を足すと、道具が作って表示します）。新しい合言葉は本人に伝えてください。</p>
        <span class="ad-l">はじめの1回だけ</span>
        <ol class="ad-ol">
          <li>Firebase コンソール → プロジェクトの設定 → サービス アカウント →「新しい秘密鍵を生成」で JSON を保存する。<b>XEVARION2 のフォルダの外</b>に置き、人に渡さない（この鍵があると何でもできる）</li>
          <li>その JSON の場所を、環境変数 <code>XEVARION2_ADMIN_KEY</code> に入れる（または <code>--key 場所</code>）</li>
          <li><code>pip install firebase-admin</code></li>
        </ol>
      </div>`;
  }

  /** 合言葉のタブ：ID を入れた（または、くわしい状況から来た）→ コマンドと名簿の行 */
  function passWho(id) {
    const box = root.querySelector('[data-pass-who]');
    if (!box) return;
    if (!ID_RULE.test(id)) { box.innerHTML = ''; return; }
    const u = (users || []).find((x) => x.id === id);
    box.innerHTML = u
      ? `<div class="ad-u ad-u-pass">${faceImg(u.face)}<div class="ad-ut"><b>${esc(u.name)}</b><small>ID ${esc(u.id)}</small><small>最後に開いた ${esc(ago(u.seen))}・はじめた日 ${dayOf(u.at)}</small></div>
          <button type="button" class="x-btn secondary small" data-user="${esc(u.uid)}">くわしく見る</button></div>`
      : `<p class="ad-note">名簿にこの ID はありません（ID のまちがい・まだ VER 1.1.0 のあとにひらいていない人は出ません）。コマンドは使えます。</p>`;
  }
  function setPassId(id) {
    const inp = root.querySelector('[data-pass-id]');
    if (!inp) return;
    inp.value = id;
    root.querySelector('[data-pass-cmd]').textContent = `python -X utf8 tools/reset_pass.py ${ID_RULE.test(id) ? id : 'ID'}`;
    loadUsers().then(() => passWho(id)).catch(() => passWho(id));
  }

  // ★ 2026-12-21 ご指定「この新キャラは、運営側は先に入手できるように」：これから登場する子を、自分のアカウントに入れる（この画面は運営だけ）
  async function earlyView() {
    const l = chara.CHARS.filter((c) => c.from && Date.parse(c.from) > serverNow());
    return `<p class="ad-note">これから登場するキャラを、このアカウントに先に入れます。ほかの人の図鑑やガチャには、登場の時刻まで出ません。</p>
      ${l.map((c) => { const n = chara.copies(c.id), mx = chara.isMax(c.id); return `<div class="ad-card ad-ear">${faceImg(c.id, mx ? 'mx' : '')}<div><b>${esc(c.name)}</b><small>${dateOf(Date.parse(c.from))} から・いま ${!n ? '持っていない' : mx ? '完凸' : `${n - 1}凸`}</small></div>
        <button type="button" class="x-btn ${mx ? 'secondary' : 'primary'} small" data-early="${c.id}" data-n="1"${mx ? ' disabled' : ''}>${n ? '＋1凸' : '入手する'}</button><button type="button" class="x-btn secondary small" data-early="${c.id}" data-n="9"${mx ? ' disabled' : ''}>完凸にする</button></div>`; }).join('') || '<p class="ad-note">いま、これから登場するキャラはいません。</p>'}`;
  }

  const VIEWS = { users: usersView, news: newsView, mail: mailView, code: codeView, early: earlyView, pass: passView };

  root.addEventListener('click', async (e) => {
    const tb = e.target.closest('[data-seg="tab"] button');
    if (tb) { setTab(tb.dataset.v); return; }
    const us = e.target.closest('[data-user]');
    if (us) { openUser(us.dataset.user); return; }
    if (e.target.closest('[data-urefresh]')) { paint(); return; }
    const er = e.target.closest('[data-early]');
    if (er) {
      const id = er.dataset.early, n = Math.min(Number(er.dataset.n) || 1, chara.MAX_COPIES - chara.copies(id));
      if (n > 0) { store.add('copies', id, n); toast(`${chara.byId(id).name} を入手しました（${chara.isMax(id) ? '完凸' : `${chara.awk(id)}凸`}）`); }
      paint();
      return;
    }
    const nw = e.target.closest('[data-new]');
    if (nw) { ({ news: () => newsForm(null, null), mail: () => mailForm(), fb: fbForm, code: codeForm })[nw.dataset.new](); return; }
    const ed = e.target.closest('[data-edit-news]');
    if (ed) {
      try { newsForm(ed.dataset.editNews, await A.read(`news/${ed.dataset.editNews}`)); } catch (err) { toast(errText(err)); }
      return;
    }
    const del = e.target.closest('[data-del]');
    if (del) {
      if (!(await ask({ title: '消す', text: `${del.dataset.what}を消しますか？（もとにもどせません）`, ok: '消す', danger: true }))) return;
      try {
        await A.write(del.dataset.del, null);
        toast('消しました');
        if (del.dataset.del.startsWith('news/')) import('./news.js').then((N) => N.refresh({ force: true })).catch(() => {});
        if (del.dataset.del.startsWith('mail/')) refreshMail({ force: true });
        paint();
      } catch (err) { toast(errText(err)); }
      return;
    }
    const cp = e.target.closest('[data-copy]');
    if (cp) { copy(cp.dataset.copy); return; }
    if (e.target.closest('[data-copy-cmd]')) copy(root.querySelector('[data-pass-cmd]').textContent);
  });
  root.addEventListener('input', (e) => {
    if (e.target.matches('[data-uq]')) {   // ユーザーを探す（一覧だけ描きなおす＝入力の欄はそのまま）
      uq = e.target.value;
      const ul = root.querySelector('.ad-ul');
      if (ul && users) ul.innerHTML = usersList();
      return;
    }
    if (!e.target.matches('[data-pass-id]')) return;
    const id = e.target.value.trim().toLowerCase();
    root.querySelector('[data-pass-cmd]').textContent = `python -X utf8 tools/reset_pass.py ${ID_RULE.test(id) ? id : 'ID'}`;
    passWho(id);
  });

  paint();
  return () => { gone = true; };
}

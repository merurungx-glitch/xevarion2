// MagiLink — 画面（★ 2026-12-24）。データのやりとりは全部 X2.link（src/portal/link-api.js → src/core/link.js）
// ・人が入れた文字（名前・メッセージ・ひとこと）は、かならず esc() を通す
import { make as qrMake } from './qr.js';
import { suggest } from './suggest.js';

const X = window.X2, L = X.link;
const $ = (s, r = document) => r.querySelector(s);
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
const I = {
  swap: '<path d="M4 8h13M13.5 4.5 17 8l-3.5 3.5M20 16H7M10.5 12.5 7 16l3.5 3.5"/>',
  back: '<path d="M15 5 8 12l7 7"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>', search: '<circle cx="10.5" cy="10.5" r="6.2"/><path d="m15.2 15.2 4.8 4.8"/>',
  dots: '<circle cx="12" cy="5.5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="18.5" r="1.2"/>', send: '<path d="M4 11.2 20 4l-5.6 16-3.2-6.4Z"/>',
  face: '<circle cx="12" cy="12" r="8.6"/><path d="M8.4 14.2c.8 1.4 2 2.1 3.6 2.1s2.8-.7 3.6-2.1M9 9.4v.8M15 9.4v.8"/>', down: '<path d="M12 5v13M6.5 12.5 12 18l5.5-5.5"/>',
  reply: '<path d="M9.5 6 4.5 11l5 5M5 11h8.5a6 6 0 0 1 6 6v1.5"/>', copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.4"/><path d="M15.5 8.5V6.2a1.7 1.7 0 0 0-1.7-1.7H6.2a1.7 1.7 0 0 0-1.7 1.7v7.6a1.7 1.7 0 0 0 1.7 1.7h2.3"/>',
  undo: '<path d="M7 6.5 3.5 10 7 13.5M4 10h10a5 5 0 0 1 0 10h-3"/>', pin: '<path d="M9 4.5h6l-.8 5.6 3 3.1H6.8l3-3.1ZM12 13.2V20"/>', mute: '<path d="M6 16.5V11a6 6 0 0 1 9.4-4.9M18 11v5.5l1.5 2H8.5M4 4l16 16M10 20.5a2 2 0 0 0 4 0"/>',
  block: '<circle cx="12" cy="12" r="8.4"/><path d="m6.2 6.2 11.6 11.6"/>', pen: '<path d="M4.5 19.5 5.6 15 16 4.6a1.8 1.8 0 0 1 2.6 0l.8.8a1.8 1.8 0 0 1 0 2.6L9 18.4Z"/>', out: '<circle cx="9.5" cy="8.5" r="3.7"/><path d="M3 19.5c.7-3.6 3.2-5.6 6.5-5.6s5.8 2 6.5 5.6M15.5 10h6"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="3.2"/><circle cx="8.6" cy="11" r="2.1"/><path d="M5.6 16c.4-1.5 1.5-2.3 3-2.3s2.6.8 3 2.3M14.4 10h3.8M14.4 13.6h3.8"/>', talk: '<path d="M12 4.2c4.9 0 8.6 3 8.6 7s-3.7 7-8.6 7c-.9 0-1.8-.1-2.6-.3L5 20.2l.9-3.6c-1.6-1.3-2.5-3.2-2.5-5.4 0-4 3.7-7 8.6-7Z"/>',
  plus: '<circle cx="9.5" cy="8.5" r="3.7"/><path d="M3 19.5c.7-3.6 3.2-5.6 6.5-5.6s5.8 2 6.5 5.6M18.5 7v6M15.5 10h6"/>', check: '<path d="m5.5 12.5 4.2 4.2 8.8-9.2"/>', qr: '<rect x="4" y="4" width="6" height="6" rx="1.2"/><rect x="14" y="4" width="6" height="6" rx="1.2"/><rect x="4" y="14" width="6" height="6" rx="1.2"/><path d="M14 14h2.5v2.5M20 14v3M14 20h2.5M20 20h-1"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>', eye: '<path d="M3 12c2-3.9 5.2-6 9-6s7 2.1 9 6c-2 3.9-5.2 6-9 6s-7-2.1-9-6Z"/><circle cx="12" cy="12" r="2.7"/>', key: '<path d="M4 7.5h16v9H4zM8 13.5h8"/>',
  share: '<path d="M12 3.6v10.6M8.3 7.3 12 3.6l3.7 3.7M8 10.5H6.4a1.6 1.6 0 0 0-1.6 1.6v6.7a1.6 1.6 0 0 0 1.6 1.6h11.2a1.6 1.6 0 0 0 1.6-1.6v-6.7a1.6 1.6 0 0 0-1.6-1.6H16"/>', photo: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="m4 16.5 4.6-4.6 3.6 3.6 2.6-2.6 5.2 5.2"/><circle cx="15.6" cy="9.4" r="1.3"/>', trash: '<path d="M5 7h14M10 7V4.8h4V7M7 7l.8 12.2h8.4L17 7"/>',
};
const ic = (k, c = '') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const av = (p) => `<span class="av${p.mx ? ' mx' : ''}">${p.src ? `<img src="${esc(p.src)}" alt="" loading="lazy">` : esc([...(p.name || '?')][0])}</span>`;
const WIDE = matchMedia('(min-width: 820px)');
const FINE = matchMedia('(hover: hover) and (pointer: fine)');
const ERR = { empty: '相手の ID か名前を入れてください。', both: '画像は、おたがいにフォローしている相手にだけ送れます。', soon: '画像を送る機能は、いま準備中です。', follow: 'フォローした相手にだけ送れます。', short: '2文字以上入れてください。', nobody: '見つかりませんでした。相手が新しい版の XEVARION II を一度ひらくと、見つかるようになります。それでも出ないときは、相手に ID か QR を見せてもらってください。', names: '名前や、ID の途中まででの検索は、いま準備中です。相手の ID をぜんぶ入れてください。', format: 'ID は、半角の英小文字・数字・_ の3〜16文字です。', self: 'これは自分の ID です。', none: 'この ID の人は見つかりませんでした。相手が新しい版の XEVARION II を一度ひらくと、見つかるようになります。', net: '通信できませんでした。電波のよいところで、もう一度ためしてください。', denied: 'できませんでした。相手の設定か、MagiLink の準備中のため、いまは使えません。' };
const say = (r, ok) => { if (r && r.error) X.link.toast(ERR[r.error] || ERR.net, 3200); else if (ok) L.toast(ok); return !(r && r.error); };

/** スタンプの文（番号で送るので、並びは変えない・足すときは後ろに） */
const STAMPS = ['おはよう！', 'おやすみ', 'ありがとう', 'りょうかい！', 'おめでとう！', 'ごめんね', 'いいね！', 'がんばれ！', 'あそぼう！', 'いま行くね', 'おつかれさま', 'えーっ！？', 'やったー！', 'またね', 'まってるよ', 'だいすき！'];
const EL = { flare: 'linear-gradient(90deg,#ff5b4a,#ff9a56)', tide: 'linear-gradient(90deg,#1f8bff,#35c3ff)', terra: 'linear-gradient(90deg,#16a864,#5fd08e)', nova: 'linear-gradient(90deg,#e79a08,#ffc93d)', void: 'linear-gradient(90deg,#7a45f5,#b07bff)' };
/** 1枚にまとめた絵の n 番目（横4つ・たて rows 段） */
const cell = (url, n, rows) => `<i class="cl" style="background:url('${esc(url)}') ${(n % 4) / 3 * 100}% ${(n >> 2) / (rows - 1) * 100}% / 400% ${rows * 100}%"></i>`;
function stamp(t) {
  const m = /^([a-z0-9-]{1,24}):(\d{1,2})$/.exec(t || '');
  const s = m && STAMPS[+m[2]], c = m && L.char(m[1]);
  if (!s) return '<div class="stp no"><span>スタンプ</span></div>';
  // ★ 2026-12-25 いただいたスタンプの絵（4×4・STAMPS と同じ順）
  if (c?.st) return `<div class="stp im" style="--c:${EL[c.el] || 'var(--b1)'}">${cell(c.st, +m[2], 4)}<span>${s}</span></div>`;
  return c ? `<div class="stp" style="--c:${EL[c.el] || 'var(--b1)'}"><img src="${esc(c.src)}" alt=""><span>${s}</span></div>` : `<div class="stp no"><span>${s}</span></div>`;
}

/** リアクション（★ 2026-12-24 ご要望）。番号で送るので、並びは変えない・足すときは後ろに（24個まで＝ルール） */
const RX = ['👍', '❤️', '😂', '😮', '😢', '🎉', '🙏', '🔥'], RXN = ['いいね', 'ハート', '笑い', 'おどろき', 'かなしい', 'おめでとう', 'ありがとう', 'もえる'];
/** ★ 2026-12-25 リアクションの絵＝押した人のアイコンの子の顔（4×2・RX と同じ順）。絵のない子は絵文字 */
const rxi = (u, i) => (u ? cell(u, i, 2) : RX[i]);
const rxBar = (m) => { const w = L.me(), me = w?.uid, on = m.r?.[me]; return `<div class="rxs${w?.rx ? ' im' : ''}" role="group" aria-label="リアクション">${RX.map((_, i) => `<button type="button" class="${on === i ? 'on' : ''}" data-rx="${i}" aria-label="${RXN[i]}" aria-pressed="${on === i}">${rxi(w?.rx, i)}</button>`).join('')}</div>`; };
const doRx = async (m, i) => say(await L.react(m.mid, m.r?.[L.me()?.uid] === i ? null : i));

// ---- 日と時刻 ----
const p2 = (n) => String(n).padStart(2, '0');
const hm = (d) => `${d.getHours()}:${p2(d.getMinutes())}`;
const dayOf = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const WD = '日月火水木金土';
function dayName(t) {
  const d = new Date(t), n = new Date(X.now()), y = new Date(n.getTime() - 864e5);
  if (dayOf(d) === dayOf(n)) return '今日';
  if (dayOf(d) === dayOf(y)) return '昨日';
  return `${d.getFullYear() === n.getFullYear() ? '' : d.getFullYear() + '年'}${d.getMonth() + 1}月${d.getDate()}日（${WD[d.getDay()]}）`;
}
function when(t) {
  if (!t) return '';
  const d = new Date(t), n = new Date(X.now());
  if (dayOf(d) === dayOf(n)) return hm(d);
  if (dayOf(d) === dayOf(new Date(n.getTime() - 864e5))) return '昨日';
  return d.getFullYear() === n.getFullYear() ? `${d.getMonth() + 1}/${d.getDate()}` : `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}

// ---- 重なり（トーク・板）と、ブラウザの「戻る」----
// 何か重なっているあいだだけ、履歴を1つ足しておく。戻ると上の1枚を閉じる
const layers = [];
let extra = false;
const hold = () => { if (!extra) { extra = true; history.pushState({ lk: 1 }, ''); } };
function layer(close) { const o = { close }; layers.push(o); hold(); return o; }
function shut(o) { const i = layers.indexOf(o); if (i >= 0) layers.splice(i, 1); }
addEventListener('popstate', () => {
  extra = false;
  const top = layers.pop();
  if (!top) { X.exit(); return; }
  top.close();
  if (layers.length) hold();
});
function exit() {
  if (!extra) { X.exit(); return; }
  layers.length = 0;
  history.back();   // 足した履歴をもどす → popstate → X.exit()
}

// ---- 板 ----
let sheets = 0;
function sheet(title, html, { onClose } = {}) {
  const bd = document.createElement('div'), el = document.createElement('div');
  bd.className = 'sbd'; el.className = 'sh';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', title);
  el.innerHTML = `<div class="sh-h"><h2>${esc(title)}</h2><button type="button" class="rb" data-x aria-label="とじる">${ic('close')}</button></div><div class="sh-b scr">${html}</div>`;
  bd.style.zIndex = 40 + sheets * 2; el.style.zIndex = 41 + sheets * 2;
  sheets++;
  document.body.append(bd, el);
  void el.offsetWidth;
  bd.classList.add('on'); el.classList.add('on');
  let open = true;
  const gone = () => { if (!open) return; open = false; sheets--; bd.classList.remove('on'); el.classList.remove('on'); setTimeout(() => { bd.remove(); el.remove(); }, 270); onClose?.(); };
  const lay = layer(gone);
  const s = { el, body: $('.sh-b', el), get open() { return open; }, close() { shut(lay); gone(); } };
  bd.addEventListener('click', s.close);
  $('[data-x]', el).addEventListener('click', s.close);
  return s;
}
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing) { menuOff(); const t = layers.pop(); if (t) t.close(); } });

// ---- 小さなメニュー ----
let pm = null;
const menuOff = () => { pm?.remove(); pm = null; };
function menu(at, items, head = '', onHead) {
  menuOff();
  pm = document.createElement('div');
  pm.className = 'pm';
  pm.innerHTML = head + items.map((x, i) => `<button type="button" data-i="${i}" class="${x.bad ? 'bad' : ''}">${ic(x.i)}${esc(x.t)}</button>`).join('');
  document.body.appendChild(pm);
  const r = at.getBoundingClientRect(), w = pm.offsetWidth, h = pm.offsetHeight, v = $('#root').getBoundingClientRect();
  pm.style.left = Math.max(10, Math.min(innerWidth - w - 10, r.right - w > 10 && r.left > innerWidth / 3 ? r.right - w : r.left)) + 'px';
  pm.style.top = Math.max(v.top + 10, r.bottom + h + 12 < v.bottom ? r.bottom + 6 : r.top - h - 6) + 'px';
  pm.addEventListener('click', (e) => { const h = e.target.closest('[data-rx]'); if (h) { menuOff(); onHead(+h.dataset.rx); return; } const b = e.target.closest('[data-i]'); if (b) { menuOff(); items[+b.dataset.i].f(); } });
}
addEventListener('pointerdown', (e) => { if (pm && !pm.contains(e.target)) menuOff(); }, true);

async function copy(s, done = 'コピーしました') {
  try { await navigator.clipboard.writeText(s); L.toast(done); } catch {
    const t = document.createElement('textarea');
    t.value = s; t.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(t); t.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* 下へ */ }
    t.remove();
    L.toast(ok ? done : 'コピーできませんでした');
  }
}

// ==== 左：一覧 ====
let tab = 'talk', q = '';
const pane = $('#pane');
const BUB = '<svg class="bub" viewBox="0 0 128 96" aria-hidden="true"><defs><linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1f6bff"/><stop offset="1" stop-color="#18b6ff"/></linearGradient></defs><path d="M84 34c17 0 30 9 30 22 0 7-4 13-10 17l4 12-15-7c-3 .6-6 1-9 1-17 0-30-10-30-23s13-22 30-22Z" fill="#a9d8ff" stroke="none"/><path d="M50 8c23 0 40 13 40 30S73 68 50 68c-4 0-8-.4-12-1.2L18 77l5-16C15 55 10 47 10 38 10 21 27 8 50 8Z" fill="url(#lg1)" stroke="none"/><g fill="#fff" stroke="none"><circle cx="34" cy="38" r="5"/><circle cx="50" cy="38" r="5"/><circle cx="66" cy="38" r="5"/></g></svg>';
const notReady = () => (L.state() === 'denied' ? '<p class="note">MagiLink は、いま準備中です。準備が終わると、友だちのフォローとメッセージが使えるようになります。</p>' : navigator.onLine === false ? '<p class="note">通信できないので、この端末に残っているぶんを出しています。送ったメッセージは、つながったときに届きます。</p>' : '');
const findBox = (ph) => `<label class="find">${ic('search')}<input type="search" data-q placeholder="${ph}" value="${esc(q)}" autocomplete="off" aria-label="${ph}"></label>`;
const hit = (p) => { const k = q.trim().toLowerCase(); return !k || [p.name, p.real, p.id].some((s) => String(s).toLowerCase().includes(k)); };

function talkRows() {
  return L.talks().map((t) => ({ t, p: L.person(t.peer) })).filter((x) => hit(x.p)).map(({ t, p }) => `<button type="button" class="row${t.n ? ' new' : ''}${cur && cur.peer === t.peer ? ' sel' : ''}" data-a="talk" data-u="${t.peer}">${av(p)}
    <span class="tx"><b><span>${esc(p.name)}</span>${p.pin ? ic('pin', 'mk') : ''}${p.mute ? ic('mute', 'mk') : ''}</b><small class="${t.wait === 'err' ? 'bad' : ''}">${t.wait === 'err' ? '送れませんでした' : (t.wait ? '送信待ち：' : t.f && t.f !== t.peer ? 'あなた：' : '') + esc(t.text)}</small></span>
    <span class="rt"><span>${when(t.at)}</span>${t.n ? `<em class="un${p.mute ? ' mute' : ''}">${t.n > 99 ? '99+' : t.n}</em>` : ''}</span></button>`).join('');
}
function peopleRow(uid, tail) {
  const p = L.person(uid);
  return hit(p) ? `<div class="row" role="group"><button type="button" class="av-b" data-a="who" data-u="${uid}" aria-label="${esc(p.name)} のプロフィール">${av(p)}</button><button type="button" class="tx" data-a="who" data-u="${uid}" style="text-align:left"><b><span>${esc(p.name)}</span>${p.fol && p.fan ? '<i class="tag" style="font-style:normal">おたがいにフォロー</i>' : ''}</b><small>${esc(p.msg || (p.id ? 'ID ' + p.id : ''))}</small></button>${tail(p)}</div>` : '';
}
const starter = () => `<div class="nil">${BUB}<h2>友だちとつながろう</h2><p>ID か名前、QR コードでさがして、<br>フォローするとメッセージを送れます。</p>
  <div class="bts"><button type="button" class="bt p" data-a="add">${ic('plus')}ID・名前でさがす</button><button type="button" class="bt s" data-a="scan">${ic('qr')}QR を読みとる</button><button type="button" class="bt s" data-a="myqr">${ic('card')}自分の QR を見せる</button></div></div>`;
let myCardSrc = '', cardBusy = false;
function listHTML() {
  if (tab === 'talk') {
    const any = L.talks().length;
    if (!any && !L.follows().length) return notReady() + starter();
    if (!any) return `${notReady()}<div class="nil">${BUB}<h2>さいしょのメッセージを送ろう</h2><p>友だちをえらんで、話しかけてみましょう。</p><div class="bts"><button type="button" class="bt p" data-a="tab" data-t="people">友だちをえらぶ</button></div></div>`;
    const ask = L.noteState() === 'off' && !localStorage.getItem('x2a.link.noteAsk') ? `<div class="note" style="background:#e2f0ff;color:var(--ink);display:flex;align-items:center;gap:10px"><span style="flex:1">届いたとき、この端末でお知らせしますか？</span><button type="button" class="bt p m" data-a="notify">通知</button><button type="button" class="rb" style="width:32px;height:32px" data-a="noteNo" aria-label="とじる">${ic('close')}</button></div>` : '';
    return notReady() + ask + (any > 6 || q ? findBox('トークをさがす') : '') + (talkRows() || '<div class="nil"><p>見つかりませんでした</p></div>');
  }
  if (tab === 'people') {
    const fo = L.follows(), fa = L.fans();
    if (!fo.length && !fa.length) return notReady() + starter();
    const names = [...fo].sort((a, b) => L.person(a).name.localeCompare(L.person(b).name, 'ja'));
    return notReady() + (fo.length > 6 || q ? findBox('友だちをさがす') : '')
      + (fa.length ? `<div class="hd">あなたをフォローした人<span>${fa.length}</span></div>` + fa.map((u) => peopleRow(u, () => `<button type="button" class="bt p m" data-a="follow" data-u="${u}">フォロー</button>`)).join('') : '')
      + (fo.length ? `<div class="hd">フォロー中<span>${fo.length}</span></div>` + names.map((u) => peopleRow(u, () => `<button type="button" class="rb" style="color:var(--b1);background:#e6f0ff" data-a="talk" data-u="${u}" aria-label="メッセージを送る">${ic('talk')}</button>`)).join('') : '');
  }
  const m = L.me(), pf = L.pref(), note = { on: 'オン', off: 'オフ', blocked: '止められています', install: 'ホーム画面に追加すると使えます', none: 'この端末では使えません' }[L.noteState()];
  if (!m) return '';
  const sw = (k, on, i, t, s) => `<button type="button" role="switch" aria-checked="${on}" data-a="${k}">${ic(i)}<span>${t}<small>${s}</small></span><i class="sw"></i></button>`;
  const cardTx = { fol: 'フォローした人に', all: 'だれでも', no: '見せない' }[pf.card || 'fol'];
  return `${notReady()}<div class="pr">${av(m)}<h3>${esc(m.name)}</h3><button type="button" class="id" data-a="copyId">ID ${esc(m.id)}${ic('copy')}</button><p>${m.msg ? esc(m.msg) : ''}</p><button type="button" class="bt s m" style="margin-top:8px" data-a="msg">${ic('pen')}ひとことを${m.msg ? '変える' : '書く'}</button></div>
    <div class="big3"><button type="button" class="bt p" data-a="myqr">${ic('qr')}自分の QR</button><button type="button" class="bt s" data-a="shareMe">${ic('share')}リンクで送る</button><button type="button" class="bt s" data-a="myCard">${ic('card')}ID カード</button></div>
    <div class="hd">設定</div>
    <div class="ls"><button type="button" data-a="notify">${ic('bell')}<span>通知<small>この端末でのお知らせ</small></span><em>${note}</em></button>
      ${sw('byName', pf.find !== false, 'search', '名前でも見つかるようにする', 'オフなら、ID をぜんぶ入れるか QR を読んだ人にだけ見つかります')}
      ${sw('read', pf.read !== false, 'eye', '読んだことを知らせる', 'オフなら「既読」が出ません')}
      <button type="button" data-a="cardWho">${ic('card')}<span>ID カードを見せる相手<small>称号・記録・持っている子</small></span><em>${cardTx}</em></button>
      ${sw('sug', pf.sug !== false, 'face', '入力に合うスタンプを出す', '「ありがとう」などと入れると、上に候補が並びます')}
      ${FINE.matches ? sw('enter', pf.enter !== false, 'key', 'Enter キーで送る', 'オフなら Ctrl＋Enter で送ります') : ''}
      <button type="button" data-a="blocks">${ic('block')}<span>ブロックした人</span><em>${L.blocks().length}人</em></button></div>`;
}
let paneHTML = '';
function paint() {
  const h = listHTML();
  if (h !== paneHTML) {   // 変わったときだけ描き直す（入力のとちゅうの位置を守る）
    const a = document.activeElement, inQ = a && a.matches?.('[data-q]'), pos = inQ ? a.selectionStart : 0, y = pane.scrollTop;
    paneHTML = h;
    pane.innerHTML = h;
    pane.scrollTop = y;
    if (inQ) { const i = $('[data-q]', pane); if (i) { i.focus(); i.setSelectionRange(pos, pos); } }
  }
  const n = L.talks().reduce((s, t) => s + (L.person(t.peer).mute ? 0 : t.n), 0), f = L.newFans().length;
  for (const b of document.querySelectorAll('#nav [data-tab]')) {
    b.classList.toggle('on', b.dataset.tab === tab);
    b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false');
    const e = $('em', b), v = b.dataset.tab === 'talk' ? n : b.dataset.tab === 'people' ? f : 0;
    e.hidden = !v;
    e.textContent = b.dataset.tab === 'talk' ? (v > 99 ? '99+' : v) : '';
    e.classList.toggle('dot', b.dataset.tab !== 'talk');
  }
}
function setTab(t) { tab = t; q = ''; paneHTML = ''; pane.scrollTop = 0; paint(); if (t === 'people') setTimeout(() => { if (tab === 'people') L.seeFans(); }, 1500); }

// ==== 右：トーク ====
const talkEl = $('#talk');
let cur = null;   // { peer, view, reply, stick, els, lay, stOpen, stChar }
const draftKey = (u) => `x2a.link.draft.${L.me()?.uid}.${u}`;
function blank() { talkEl.innerHTML = `<div class="tk-nil"><div class="nil">${BUB}<h2>MagiLink</h2><p>左の一覧からトークをえらぶと、ここに出ます。</p></div></div>`; }
function openTalk(uid) {
  if (cur && cur.peer === uid) return;
  if (cur) leaveTalk(true);
  const p = L.person(uid);
  cur = { peer: uid, view: null, reply: null, stick: true, els: new Map(), first: true, lay: null, st: false, ch: '' };
  talkEl.innerHTML = `<header class="tk-top"><button type="button" class="rb bk" data-a="backTalk" aria-label="一覧へもどる">${ic('back')}</button><button type="button" class="who" data-a="who" data-u="${uid}"></button><button type="button" class="rb" data-a="talkMenu" aria-label="メニュー">${ic('dots')}</button></header>
    <div class="tk-bd"><div class="tk-ms scr" tabindex="-1"></div><button type="button" class="dn" data-a="bottom" hidden>${ic('down')}<span></span></button></div><div class="stw" hidden></div><div class="sgw scr" role="group" aria-label="合うスタンプ" hidden></div><footer class="cp"></footer>`;
  $('.sgw', talkEl).addEventListener('mousedown', (e) => e.preventDefault());   // 押してもキーボードを閉じない
  headTalk(p);
  composer(true);
  const box = $('.tk-ms', talkEl);
  box.addEventListener('scroll', () => {
    if (!cur) return;
    cur.stick = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
    if (cur.stick) $('.dn', talkEl).hidden = true; else if (box.scrollHeight - box.scrollTop - box.clientHeight > 500) down('');
    if (box.scrollTop < 80 && cur.view?.more && !cur.first) older();
  }, { passive: true });
  if (!WIDE.matches) cur.lay = layer(() => leaveTalk());
  talkEl.classList.add('on');
  L.open(uid, show);
  paneHTML = ''; paint();
}
function down(t) { const d = $('.dn', talkEl); d.hidden = false; const s = $('span', d); if (t || !s.textContent) s.textContent = t; s.hidden = !s.textContent; }
function leaveTalk(keep) {
  if (!cur) return;
  saveDraft();
  if (cur.lay) shut(cur.lay);
  L.close();
  cur = null;
  if (!keep) { talkEl.classList.remove('on'); if (WIDE.matches) blank(); else setTimeout(() => { if (!cur) talkEl.innerHTML = ''; }, 280); }
  paneHTML = ''; paint();
}
function headTalk(p) {
  const w = $('.who', talkEl);
  const s = p.block ? 'ブロック中' : p.fol && p.fan ? 'おたがいにフォロー中' : p.fol ? 'フォロー中' : 'まだフォローしていません';
  if (w) w.innerHTML = `${av(p)}<span style="min-width:0"><b>${esc(p.name)}</b><small>${s}</small></span>`;
}
/** 入力のところ。フォローしていない相手には、入力のかわりに「フォローすると返信できます」 */
let compSig = '';
function composer(force) {
  const p = L.person(cur.peer), f = $('.cp', talkEl), got = !p.fol && !!cur.view?.list.length && cur.view.list.every((m) => m.f === cur.peer), sig = `${cur.peer}/${p.fol}/${p.block}/${got}`;
  if (!force && sig === compSig) return;
  compSig = sig;
  if (!p.fol) {
    $('.stw', talkEl).hidden = $('.sgw', talkEl).hidden = true;
    f.innerHTML = p.block ? `<div class="gate"><span><b>${esc(p.name)}</b> をブロックしています。</span><div class="bts"><button type="button" class="bt s" data-a="unblock">ブロックを外す</button></div></div>`
      : `<div class="gate"><span><b>${esc(p.name)}</b> をフォローすると、${got ? '返信' : 'メッセージを送ること'}ができます。${got ? '<br>知らない人なら、返信しなくてだいじょうぶです。' : ''}</span><div class="bts"><button type="button" class="bt s" data-a="block">ブロック</button><button type="button" class="bt p" data-a="followHere">${ic('plus')}フォロー</button></div></div>`;
    return;
  }
  f.innerHTML = `<div class="rpw"></div><div class="ln"><button type="button" class="rb" data-a="photo" aria-label="画像を送る">${ic('photo')}</button><button type="button" class="rb" data-a="stamps" aria-label="スタンプ">${ic('face')}</button><textarea rows="1" maxlength="${L.TEXT_MAX}" placeholder="メッセージ" aria-label="メッセージ" enterkeyhint="${FINE.matches ? 'send' : 'enter'}"></textarea><button type="button" class="rb go" data-a="send" aria-label="送る" disabled>${ic('send')}</button></div><div class="cnt" hidden></div>`;
  const ta = $('textarea', f);
  try { ta.value = localStorage.getItem(draftKey(cur.peer)) || ''; } catch { /* なし */ }
  ta.addEventListener('input', grow);
  ta.addEventListener('focus', () => { if (cur?.st && !FINE.matches) stamps(false); });
  ta.addEventListener('paste', (e) => { const fs = [...(e.clipboardData?.files || [])].filter((x) => x.type.startsWith('image/')); if (fs.length) { e.preventDefault(); picSheet(fs); } });
  ta.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || !FINE.matches) return;
    if (L.pref().enter === false ? e.ctrlKey || e.metaKey : !e.shiftKey) { e.preventDefault(); send(); }
  });
  grow();
  if (FINE.matches) ta.focus();
}
function grow() {
  const ta = $('.cp textarea', talkEl);
  if (!ta) return;
  ta.style.height = '44px';
  ta.style.height = Math.min(132, Math.max(44, ta.scrollHeight)) + 'px';
  ta.style.overflowY = ta.scrollHeight > 134 ? 'auto' : 'hidden';
  $('.go', talkEl).disabled = !ta.value.trim();
  const c = $('.cnt', talkEl), left = L.TEXT_MAX - ta.value.length;
  c.hidden = left > 100;
  c.textContent = `あと ${left} 文字`;
  c.classList.toggle('over', left <= 0);
  sugs(ta.value);
  if (cur?.stick) toBottom();
}
/** 入力した言葉に合うスタンプを、持っている子のぶんだけ上に並べる（★ 2026-12-25 ご要望）。言葉は suggest.js */
function sugs(text) {
  const w = $('.sgw', talkEl);
  if (!w || !cur) return;
  const r = cur.st || L.pref().sug === false ? { ids: [] } : suggest(text), cs = r.ids.length ? L.chars() : [];
  let k = cur.ch; if (!k) try { k = localStorage.getItem('x2a.link.stamp') || ''; } catch { /* なし */ }
  const l = r.ids.flatMap((i) => [...cs].sort((a, b) => (b.id === k) - (a.id === k)).map((c) => `${c.id}:${i}`)), sig = l.join();
  cur.only = r.only;
  if (w.dataset.s === sig) return;
  w.dataset.s = sig;
  w.hidden = !l.length;
  w.innerHTML = l.map((t) => `<button type="button" data-a="sgSend" data-t="${esc(t)}" aria-label="${esc(L.char(t.split(':')[0]).name)}「${STAMPS[+t.split(':')[1]]}」のスタンプを送る">${stamp(t)}</button>`).join('');
  w.scrollLeft = 0;
}
function saveDraft() {
  const ta = $('.cp textarea', talkEl);
  if (!ta || !cur) return;
  try { if (ta.value.trim()) localStorage.setItem(draftKey(cur.peer), ta.value); else localStorage.removeItem(draftKey(cur.peer)); } catch { /* なし */ }
}
X.onLeave(saveDraft);
addEventListener('pagehide', saveDraft);
const toBottom = () => { const b = $('.tk-ms', talkEl); if (b) b.scrollTop = b.scrollHeight; };
function send(k = 't', t) {
  if (!cur) return;
  const ta = $('.cp textarea', talkEl);
  const text = k === 't' ? ta.value.replace(/\s+$/, '') : t;
  const r = L.send(cur.peer, { k, t: text, reply: k === 'c' ? null : cur.reply });
  if (r.error) { if (r.error !== 'empty') L.toast(r.error === 'follow' ? 'フォローした相手にだけ送れます' : ERR.net); return; }
  if (k === 't') { ta.value = ''; saveDraft(); grow(); if (!FINE.matches) ta.focus(); }
  setReply(null);
  cur.stick = true;
  toBottom();
}
const brief = (m) => (m.i ? '画像' : m.k === 's' ? 'スタンプ' : m.k === 'c' ? 'ID カード' : String(m.t || '').replace(/\s+/g, ' ').slice(0, 80));
function setReply(m) {
  cur.reply = m ? { mid: m.mid, f: m.f, t: brief(m) } : null;
  const w = $('.rpw', talkEl);
  if (!w) return;
  w.innerHTML = m ? `<div class="rp"><div><b>${m.f === cur.peer ? esc(L.person(cur.peer).name) : 'あなた'} に返信</b><span>${esc(brief(m))}</span></div><button type="button" class="rb" data-a="noReply" aria-label="返信をやめる">${ic('close')}</button></div>` : '';
  if (m) $('.cp textarea', talkEl)?.focus();
}
// ---- 画像（★ 2026-12-24 ご要望）。小さくする・しまう・読むのは core/link-img.js ----
const PIC = /^(?:-|\d{1,2})\.(\d{1,4})\.(\d{1,4})\.([0-9a-f]{48})$/;
const PIC_MAX = 5, IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const pics = new Map();   // mid → { src, blob } か { error } か { load }
const hazes = new Map();
/** 届くまでのあいだ出す、4×4 のぼかし */
function haze(c) {
  if (!hazes.has(c)) {
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.width = cv.height = 4;
    for (let i = 0; i < 16; i++) { g.fillStyle = '#' + c.slice(i * 3, i * 3 + 3); g.fillRect(i % 4, i >> 2, 1, 1); }
    hazes.set(c, cv.toDataURL());
  }
  return hazes.get(c);
}
function picHTML(m, x) {
  const p = pics.get(m.mid) || {}, r = Math.min(2.4, Math.max(0.5, x[1] / x[2])), w = Math.round(r >= 1 ? 250 : Math.max(140, 300 * r));
  if (p.error === 'gone') return `<div class="bb pc no" data-m="${m.mid}" tabindex="0">${ic('photo')}この画像は、もう見られません</div>`;
  return `<button type="button" class="bb pc" data-a="pic" data-m="${m.mid}" aria-label="${p.error ? 'もう一度読みこむ' : '画像を大きく見る'}" style="width:${w}px;aspect-ratio:${r.toFixed(3)};background-image:url(${haze(x[3])})">${p.src ? `<img src="${esc(p.src)}" alt="" draggable="false">` : p.error ? '<span>もう一度読みこむ</span>' : '<i class="spin"></i>'}</button>`;
}
async function loadPic(mid) {
  const p = pics.get(mid);
  if (p && p.error !== 'net') return;
  pics.set(mid, { load: true });
  if (p) again();
  const r = await L.pic(mid);
  pics.set(mid, r);
  again();
}
const again = () => { if (cur?.view) show(cur.view); };
const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { seen.unobserve(e.target); loadPic(e.target.dataset.m); } }, { rootMargin: '400px 0px' });
addEventListener('online', () => { for (const [k, p] of pics) if (p.error === 'net') pics.delete(k); again(); });
/** えらんだ画像を見せて、たしかめてから送る */
function pickPic() {
  if (!L.person(cur.peer).fan) { L.toast(ERR.both, 3200); return; }
  const i = document.createElement('input');
  i.type = 'file'; i.accept = 'image/*'; i.multiple = true; i.className = 'pick';
  document.body.append(i);   // iPhone は、画面に入っていないと change が来ないことがある
  i.addEventListener('change', () => { const fs = [...i.files]; i.remove(); if (fs.length) picSheet(fs); });
  i.addEventListener('cancel', () => i.remove());
  i.click();
}
function picSheet(files) {
  if (!cur) return;
  const peer = cur.peer, p = L.person(peer), list = new Map();
  if (!p.fan) { L.toast(ERR.both, 3200); return; }
  if (files.length > PIC_MAX) L.toast(`1回に送れるのは${PIC_MAX}枚までです`);
  files = files.slice(0, PIC_MAX);
  const s = sheet('画像を送る', `<div class="pvs n${files.length}">${files.map((_, i) => `<div class="pv" data-i="${i}"><i class="spin"></i></div>`).join('')}</div><p class="lead">小さくしてから送ります（撮った場所などの情報は取りのぞきます）。30日たつと見られなくなります。</p><button type="button" class="bt p w" data-k="go" disabled>${ic('send')}<span>送る</span></button>`);
  const go = $('[data-k="go"]', s.body);
  let left = files.length;
  const look = () => { go.disabled = left > 0 || !list.size; $('span', go).textContent = list.size > 1 ? `${list.size}枚を送る` : '送る'; };
  files.forEach(async (f, i) => {
    const b = $(`[data-i="${i}"]`, s.body);
    try {
      const x = await L.shrink(f);
      list.set(i, x);
      b.innerHTML = `<img src="${esc(x.d)}" alt="えらんだ画像">${files.length > 1 ? `<button type="button" class="rb" data-k="cut" aria-label="この画像をやめる">${ic('close')}</button>` : ''}`;
    } catch (e) { console.warn('link pic', e); b.innerHTML = '<span>この画像は<br>読めませんでした</span>'; }
    left--;
    look();
  });
  s.body.addEventListener('click', async (e) => {
    const k = e.target.closest('[data-k]');
    if (!k) return;
    if (k.dataset.k === 'cut') { const b = k.closest('.pv'); list.delete(+b.dataset.i); b.remove(); look(); if (!s.body.querySelector('.pv')) s.close(); return; }
    go.disabled = true;
    const r = await L.sendPics(peer, [...list].sort((a, b) => a[0] - b[0]).map(([, x]) => x));
    if (r.error) { L.toast(r.error === 'many' ? `画像は1日に30枚まで送れます。${r.left ? `いま送れるのは、あと${r.left}枚です。` : 'しばらくしてから送ってください。'}` : ERR[r.error] || ERR.net, 3600); go.disabled = false; return; }
    s.close();
    if (cur && cur.peer === peer) { cur.stick = true; toBottom(); }
  });
}
/** 大きく見る（押すと拡大） */
function picView(mid) {
  const m = cur?.view?.list.find((x) => x.mid === mid), p = pics.get(mid);
  if (!m || !p?.src) return;
  const me = m.f !== cur.peer, el = document.createElement('div');
  el.className = 'vw';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '画像');
  el.innerHTML = `<div class="vw-h"><button type="button" class="rb" data-v="x" aria-label="とじる">${ic('close')}</button><span><b>${esc(me ? 'あなた' : L.person(cur.peer).name)}</b><small>${esc(dayName(m.at))} ${hm(new Date(m.at))}</small></span></div>
    <div class="vw-b scr"><img src="${esc(p.src)}" alt="画像"></div>${L.person(cur.peer).fol && !m.wait ? rxBar(m) : ''}
    <div class="vw-f"><button type="button" data-v="save">${ic('down')}保存</button>${L.person(cur.peer).fol && !m.wait ? `<button type="button" data-v="reply">${ic('reply')}返信</button>` : ''}${me && !m.wait ? `<button type="button" data-v="undo">${ic('undo')}取り消す</button>` : ''}</div>`;
  document.body.append(el);
  void el.offsetWidth;
  el.classList.add('on');
  let open = true;
  const gone = () => { if (!open) return; open = false; el.classList.remove('on'); setTimeout(() => el.remove(), 220); };
  const lay = layer(gone), close = () => { shut(lay); gone(); }, b = $('.vw-b', el), im = $('img', b);
  el.addEventListener('click', (e) => {
    const rx = e.target.closest('[data-rx]');
    if (rx) { doRx(cur.view.list.find((x) => x.mid === mid) || m, +rx.dataset.rx); close(); return; }
    const k = e.target.closest('[data-v]')?.dataset.v;
    if (k === 'x') close();
    else if (k === 'save') savePic(p.blob, m);
    else if (k === 'reply') { close(); setReply(m); } else if (k === 'undo') undo(m, close);
    else if (e.target === im) {
      const r = im.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, z = b.classList.toggle('z');
      if (z) { const q = b.getBoundingClientRect(); b.scrollLeft = im.offsetWidth * x - q.width / 2; b.scrollTop = im.offsetHeight * y - q.height / 2; }
    } else if (e.target === b) close();
  });
}
async function savePic(blob, m) {
  const d = new Date(m.at), name = `MagiLink_${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`;
  if (IOS) {   // iPhone・iPad は、共有の板の「画像を保存」から写真に入れる
    const f = new File([blob], name, { type: blob.type });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (e?.name !== 'AbortError') L.toast('保存できませんでした。画像を長押ししても保存できます。', 3200); } return; }
  }
  const a = document.createElement('a');
  a.href = pics.get(m.mid).src; a.download = name;
  document.body.append(a); a.click(); a.remove();
  L.toast('画像を保存しました');
}
async function undo(m, done) {
  if (!(await L.ask({ title: '送信を取り消しますか？', text: '相手の画面からも消えます。もう見られていることもあります。', ok: '取り消す', cancel: 'やめる', danger: true }))) return;
  if (say(await L.unsend(m.mid))) { pics.delete(m.mid); done?.(); }
}
// ---- メッセージ ----
const URLS = /https?:\/\/[^\s<>"'「」『』（）、。]+/g;
function textHTML(t) {
  let out = '', i = 0;
  for (const m of t.matchAll(URLS)) { out += esc(t.slice(i, m.index)) + `<a href="${esc(m[0])}" target="_blank" rel="noopener noreferrer nofollow">${esc(m[0])}</a>`; i = m.index + m[0].length; }
  return out + esc(t.slice(i));
}
const EMO = /^(?:\p{Extended_Pictographic}|[\u200d\ufe0f\u{1F3FB}-\u{1F3FF}\u{1F1E6}-\u{1F1FF}])+$/u;
const isBig = (t) => t.length <= 16 && EMO.test(t) && /\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]/u.test(t);
/** gone＝取り消したメッセージの番号（引用の中にも、もう文を出さない） */
function msgHTML(m, me, p, readAt, gone) {
  const q2 = m.rm ? `<span class="q">${gone.has(m.rm) ? '取り消したメッセージ' : `${m.rf === cur.peer ? esc(p.name) : 'あなた'}：${esc(m.rt || '')}`}</span>` : '';
  let b;
  const px = m.k === 't' && m.i && PIC.exec(m.i);
  if (px) b = picHTML(m, px);
  else if (m.k === 'x') b = '<div class="bb x">メッセージを取り消しました</div>';
  else if (m.k === 's') b = `<div class="bb st" data-m="${m.mid}" tabindex="0">${stamp(m.t)}</div>`;
  else if (m.k === 'c') { const w = me ? L.me() : p; b = `<button type="button" class="bb cd" data-a="${me ? 'myCard' : 'card'}" data-u="${cur.peer}"><span class="cdb">${av(w)}<span><b>${esc(w.name)}</b><small>ID カードを見る</small></span></span></button>`; } else b = `<div class="bb${!q2 && isBig(m.t) ? ' big' : ''}" data-m="${m.mid}" tabindex="0">${q2}${textHTML(String(m.t || ''))}</div>`;
  const t = m.wait && m.wait !== 'wait' ? `<button type="button" class="err" data-a="failed" data-m="${m.mid}">送れませんでした</button>` : `${me && !m.wait && m.k !== 'x' && readAt >= m.at ? '<u>既読</u>' : ''}<span>${m.wait ? '送信中…' : hm(new Date(m.at))}</span>`;
  return `${me ? '' : av(p)}${b}<span class="mt">${t}</span>${rxHTML(m)}`;
}
const rxOf = (m) => (m.k === 'x' || !m.r ? [] : Object.entries(m.r).filter(([, i]) => RX[i]).map(([u, i]) => [i, (u === L.me()?.uid ? L.me() : L.person(u)).rx || '']));
/** 付いているリアクション（同じものは1つにまとめて数を出す） */
function rxHTML(m) {
  const l = rxOf(m);
  const g = [...new Map(l.map((x) => [x.join(), x])).values()];
  return l.length ? `<button type="button" class="rx${g.some((x) => x[1]) ? ' im' : ''}" data-a="rxMenu" data-m="${m.mid}" aria-label="リアクション：${g.map((x) => RXN[x[0]]).join('、')}">${g.map(([i, u]) => (u ? rxi(u, i) : `<i>${RX[i]}</i>`)).join('')}${l.length > 1 && g.length === 1 ? `<b>${l.length}</b>` : ''}</button>` : '';
}
function show(v) {
  if (!cur || v.peer !== cur.peer) return;
  const box = $('.tk-ms', talkEl), p = L.person(cur.peer), meU = L.me()?.uid;
  const was = cur.view, h0 = box.scrollHeight, y0 = box.scrollTop;
  cur.view = v;
  const rows = [];
  if (v.more) rows.push(['more', '', '<button type="button" class="bt s m" data-a="older">前のメッセージを読む</button>', 'more']);
  if (!v.list.length) rows.push(['nil', '', `<p>${esc(p.name)} とのトークです。<br>${p.fol ? 'さいしょのメッセージを送ってみましょう。' : ''}</p>`, 'nil']);
  let last = null;
  if (v.first) cur.mark ||= v.first;
  const gone = new Set(v.list.filter((m) => m.k === 'x').map((m) => m.mid));
  for (const m of v.list) {
    const me = m.f === meU, day = dayOf(new Date(m.at));
    if (!last || dayOf(new Date(last.at)) !== day) { rows.push(['d' + day, 'dy', esc(dayName(m.at)), 'dy']); last = null; }
    if (cur.mark === m.mid) { rows.push(['new', 'nw', 'ここから未読', 'nw']); last = null; }
    const j = last && last.f === m.f && m.at - last.at < 180000;
    rows.push([m.mid, '', msgHTML(m, me, p, v.readAt, gone), `ms${me ? ' me' : ''}${j ? ' j' : ''}${rxOf(m).length ? ' hr' : ''}`]);
    last = m;
  }
  let prev = null;
  const keep = new Set();
  const lastId = was?.list.at(-1)?.mid || '';
  for (const [k, , html, cls] of rows) {
    keep.add(k);
    let e = cur.els.get(k);
    if (!e) {
      e = document.createElement('div');
      cur.els.set(k, e);
      if (was && k > lastId && cls.startsWith('ms')) { e._in = true; setTimeout(() => { e._in = false; e.classList.remove('in'); }, 400); }
    }
    const c = cls + (e._in ? ' in' : '');
    if (e.className !== c) e.className = c;
    if (e._h !== html) { e.innerHTML = html; e._h = html; }
    const want = prev ? prev.nextSibling : box.firstChild;
    if (want !== e) box.insertBefore(e, want);
    prev = e;
  }
  for (const [k, e] of cur.els) if (!keep.has(k)) { e.remove(); cur.els.delete(k); }
  for (const e of box.querySelectorAll('button.pc')) if (!pics.has(e.dataset.m)) seen.observe(e);
  const end = v.list.at(-1);
  const fresh = was && end && end.mid !== lastId && end.mid > lastId;
  if (cur.first && (v.list.length || !v.more)) {
    const nw = cur.els.get('new');
    if (nw && v.first) { box.scrollTop = Math.max(0, nw.offsetTop - 60); cur.stick = box.scrollHeight - box.scrollTop - box.clientHeight < 60; } else toBottom();
    if (v.first || cur.settled) cur.first = false;
    cur.settled = true;
    setTimeout(() => { if (cur && cur.peer === v.peer) cur.first = false; }, 700);
  } else if (cur.stick || (fresh && end.f === meU)) toBottom();
  else if (cur.keepTop) box.scrollTop = y0 + (box.scrollHeight - h0);
  else if (fresh && end.f !== meU) down('新しいメッセージ');
  composer();
}
async function older() {
  if (!cur || cur.loading) return;
  cur.loading = cur.keepTop = true;
  const c = cur;
  await L.older();
  c.loading = false;
  setTimeout(() => { c.keepTop = false; }, 50);
}
function msgMenu(b) {
  const m = cur.view.list.find((x) => x.mid === b.dataset.m);
  if (!m || m.wait) return;
  const items = [];
  if (L.person(cur.peer).fol) items.push({ i: 'reply', t: '返信する', f: () => setReply(m) });
  if (m.i && pics.get(m.mid)?.src) items.push({ i: 'down', t: '保存', f: () => savePic(pics.get(m.mid).blob, m) });
  if (m.k === 't' && !m.i) items.push({ i: 'copy', t: 'コピー', f: () => copy(m.t) });
  if (m.f !== cur.peer) items.push({ i: 'undo', t: '送信を取り消す', bad: true, f: () => undo(m) });
  if (items.length) menu(b, items, m.k !== 'x' && L.person(cur.peer).fol ? rxBar(m) : '', (i) => doRx(m, i));
}
// 画像は、押すと大きく見る → メニューは長押し（iPhone は長押しの知らせ〔contextmenu〕が来ないので、時間ではかる）
let holdT = 0, held = false;
talkEl.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button.pc');
  held = false;
  clearTimeout(holdT);
  if (b && e.pointerType !== 'mouse') holdT = setTimeout(() => { held = true; msgMenu(b); }, 480);
});
for (const k of ['pointerup', 'pointercancel', 'pointermove']) talkEl.addEventListener(k, (e) => { if (k !== 'pointermove' || Math.hypot(e.movementX, e.movementY) > 6) clearTimeout(holdT); });
// ---- スタンプ ----
function stamps(on) {
  const w = $('.stw', talkEl);
  if (!cur || !w) return;
  cur.st = on;
  w.hidden = !on;
  $('[data-a="stamps"]', talkEl)?.classList.toggle('on', on);
  sugs($('.cp textarea', talkEl)?.value || '');
  if (!on) return;
  // ★ 2026-12-25 ご提案「持ってる分だけだと、それしかないように見える」：まだいない子も鍵つきで後ろに並べ、押すとその子のスタンプを見られる（送れない）
  const cs = L.chars(), lk = L.charsLeft(), all = [...cs, ...lk];
  if (!all.some((c) => c.id === cur.ch)) { let k = ''; try { k = localStorage.getItem('x2a.link.stamp') || ''; } catch { /* なし */ } cur.ch = cs.some((c) => c.id === k) ? k : (cs.find((c) => c.src === L.me()?.src) || all[0] || {}).id || ''; }
  const now = all.find((c) => c.id === cur.ch), no = !!now?.lk;
  w.innerHTML = `<div class="cw"><div class="cs scr">${all.map((c) => `<button type="button" class="${c.id === cur.ch ? 'on' : ''}${c.lk ? ' lk' : ''}" data-a="stChar" data-id="${c.id}" aria-label="${esc(c.name)}${c.lk ? '（まだ持っていません）' : ''}"><img src="${esc(c.src)}" alt="" loading="lazy">${c.lk ? LOCK : ''}</button>`).join('')}</div>${cs.length > 1 ? `<button type="button" class="rb" data-a="stOrder" aria-label="キャラを並べ替える">${ic('swap')}</button>` : ''}</div>
    ${lk.length ? `<p class="stn${no ? ' no' : ''}">${no ? `${LOCK}<span><b>${esc(now.name)}</b> を入手すると、この${STAMPS.length}種類が使えます</span>` : `<span>キャラを入手すると、その子のスタンプが増えます</span><em>${cs.length}/${all.length}人</em>`}</p>` : ''}
    <div class="gr scr${no ? ' lk' : ''}">${STAMPS.map((s, i) => no ? `<div>${stamp(cur.ch + ':' + i)}</div>` : `<button type="button" data-a="stSend" data-t="${esc(cur.ch)}:${i}" aria-label="${s}">${stamp(cur.ch + ':' + i)}</button>`).join('')}</div>`;
  if (cur.stick) toBottom();
}

const LOCK = '<svg class="lki" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 11V8a4 4 0 0 1 8 0v3"/><rect x="5.5" y="11" width="13" height="9" rx="2.6"/></svg>';

/** スタンプのキャラの並べ替え（★ 2026-12-24 ご要望）。長押し（マウスはそのまま）でつかんで動かす・押すとえらんで、下のボタンでも動かせる */
function orderSheet() {
  let ids = L.chars().map((c) => c.id), pick = '', drag = null, t = 0;
  const s = sheet('キャラを並べ替える', `<p class="lead od-l">${FINE.matches ? 'つかんで動かす' : '長押ししてから動かす'}と、好きな順にできます。1つえらんで、下のボタンでも動かせます。</p><div class="od"></div><div class="od-b"><button type="button" class="bt s" data-k="top">先頭へ</button><button type="button" class="bt s" data-k="up">前へ</button><button type="button" class="bt s" data-k="dn">後ろへ</button></div><button type="button" class="bt w od-r" data-k="reset">はじめの順にもどす</button>`, { onClose: () => { drop(); if (cur?.st) stamps(true); } });
  const g = $('.od', s.body), byId = new Map(L.chars().map((c) => [c.id, c]));
  const mark = () => {
    for (const b of g.children) { const on = b.dataset.id === pick; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
    const i = ids.indexOf(pick);
    for (const [k, off] of [['top', i <= 0], ['up', i <= 0], ['dn', i < 0 || i === ids.length - 1]]) $(`[data-k="${k}"]`, s.body).disabled = off;
  };
  const draw = () => { g.innerHTML = ids.map((id) => { const c = byId.get(id); return `<button type="button" data-id="${id}" aria-label="${esc(c.name)}"><img src="${esc(c.src)}" alt="" draggable="false"><small>${esc(c.name)}</small></button>`; }).join(''); mark(); };
  const save = () => { ids = [...g.children].map((b) => b.dataset.id); L.setPref({ so: ids }); mark(); };
  const lift = (b, x, y) => {
    const r = b.getBoundingClientRect(), f = b.cloneNode(true);
    f.className = 'od-f'; f.style.width = r.width + 'px';
    document.body.append(f);
    drag = { b, f, dx: x - r.left, dy: y - r.top, x, y };
    b.classList.add('gh');
    navigator.vibrate?.(12);
    move(x, y);
    const roll = () => {   // 板の上や下の端に近づいたら、送る
      if (!drag) return;
      const v = s.body.getBoundingClientRect(), d = drag.y < v.top + 46 ? -7 : drag.y > v.bottom - 46 ? 7 : 0;
      if (d) { s.body.scrollTop += d; move(drag.x, drag.y); }
      requestAnimationFrame(roll);
    };
    roll();
  };
  const move = (x, y) => {
    Object.assign(drag, { x, y });
    drag.f.style.transform = `translate(${x - drag.dx}px, ${y - drag.dy}px) scale(1.1)`;
    const to = document.elementsFromPoint(x, y).find((e) => e.parentElement === g && e !== drag.b);
    if (!to) return;
    const l = [...g.children];
    if (l.indexOf(to) > l.indexOf(drag.b)) to.after(drag.b); else to.before(drag.b);
  };
  function drop() { clearTimeout(t); if (!drag) return; drag.f.remove(); drag.b.classList.remove('gh'); pick = drag.b.dataset.id; drag = null; save(); }
  let from = null, moved = false;
  g.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-id]');
    if (!b || e.button > 0 || drag) return;
    from = { b, x: e.clientX, y: e.clientY, id: e.pointerId, m: e.pointerType === 'mouse' };
    moved = false;
    if (!from.m) t = setTimeout(() => { if (from) { moved = true; lift(from.b, from.x, from.y); } }, 220);
  });
  const mv = (e) => {
    if (!s.open) { off(); return; }
    if (!from || e.pointerId !== from.id) return;
    if (drag) move(e.clientX, e.clientY);
    else if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 7) { if (from.m) { moved = true; lift(from.b, from.x, from.y); move(e.clientX, e.clientY); } else { clearTimeout(t); from = null; } }
  };
  const up = (e) => { if (!s.open) { off(); return; } if (from && e.pointerId === from.id) { from = null; drop(); } };
  const off = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  g.addEventListener('touchmove', (e) => { if (drag) e.preventDefault(); }, { passive: false });   // つかんでいるあいだは、板を送らない
  g.addEventListener('contextmenu', (e) => e.preventDefault());
  s.body.addEventListener('click', (e) => {
    const b = e.target.closest('.od [data-id]'), k = e.target.closest('[data-k]')?.dataset.k;
    if (b) { if (moved) { moved = false; return; } pick = pick === b.dataset.id ? '' : b.dataset.id; mark(); return; }
    if (!k) return;
    if (k === 'reset') { L.setPref({ so: null }); ids = L.chars().map((c) => c.id); pick = ''; draw(); L.toast('はじめの順にもどしました'); return; }
    const c = [...g.children].find((x) => x.dataset.id === pick);
    if (!c) return;
    if (k === 'top') g.prepend(c); else if (k === 'up') c.previousElementSibling?.before(c); else c.nextElementSibling?.after(c);
    c.scrollIntoView({ block: 'nearest' });
    save();
  });
  draw();
}

// ==== 友だちを足す（ID・読みとる・自分の QR）====
function qrSVG(text) {
  const g = qrMake(text), n = g.length;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (g[r][c]) { let w = 1; while (c + w < n && g[r][c + w]) w++; d += `M${c + 2} ${r + 2}h${w}v1h-${w}z`; c += w; }
  return `<svg class="qr" viewBox="0 0 ${n + 4} ${n + 4}" shape-rendering="crispEdges" role="img" aria-label="自分の QR コード"><path d="${d}"/></svg>`;
}
const idFrom = (s) => { const m = /#\/app\/link\/add\/([a-z0-9_]{3,16})(?:$|[^a-z0-9_])/.exec(s + ' ') || /^@?([a-z0-9_]{3,16})$/.exec(String(s).trim().toLowerCase()); return m ? m[1] : ''; };
function addSheet(mode = 'id', id = '') {
  let stop = null, seq = 0;
  const s = sheet('友だちを追加', `<div class="sg" role="tablist"><button type="button" role="tab" data-m="id">ID・名前</button><button type="button" role="tab" data-m="scan">QR を読みとる</button><button type="button" role="tab" data-m="mine">自分の QR</button></div><div class="ab"></div>`, { onClose: () => { seq++; stop?.(); } });
  const b = $('.ab', s.body);
  const go = (m) => {
    seq++;
    stop?.(); stop = null;
    for (const x of s.body.querySelectorAll('[data-m]')) { x.classList.toggle('on', x.dataset.m === m); x.setAttribute('aria-selected', x.dataset.m === m); }
    if (m === 'mine') {
      const me = L.me();
      if (!me) return;
      b.innerHTML = `<div class="qrc">${qrSVG(L.url(me.id))}<b>${esc(me.name)}</b><small>ID ${esc(me.id)}</small></div><p class="lead" style="margin:14px 2px 0">友だちに、MagiLink の「QR を読みとる」で読んでもらってください。スマホのカメラで読むと、ブラウザで XEVARION II がひらきます。</p>
        <div class="two"><button type="button" class="bt s" data-a="copyId">${ic('copy')}ID をコピー</button><button type="button" class="bt p" data-a="shareMe">${ic('share')}リンクで送る</button></div>`;
    } else if (m === 'scan') camera();
    else {
      b.innerHTML = `<p class="lead">友だちの ID か名前を、2文字以上入れると候補が出ます。ID は、ホームの名前の下に出ています。</p><form class="idf"><label class="find">${ic('search')}<input name="id" maxlength="24" enterkeyhint="search" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" placeholder="ID か名前" aria-label="相手の ID か名前"></label><button class="bt p">さがす</button></form><div class="res"></div>`;
      const f = $('form', b);
      let typeT = 0;
      f.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(typeT); f.id.blur(); look(f.id.value); });
      // 入れているあいだに候補を出す（かな入力の、まだ決めていない文字でも）
      f.id.addEventListener('input', () => {
        clearTimeout(typeT);
        const v = f.id.value;
        if ([...v.trim()].length < 2) { seq++; $('.res', b).innerHTML = ''; return; }
        typeT = setTimeout(() => { if (f.isConnected) look(v, 'type'); }, 380);
      });
      if (id) { f.id.value = id; const t = id; id = ''; look(t, 'exact'); } else setTimeout(() => { if (FINE.matches && f.isConnected) f.id.focus(); }, 280);
    }
  };
  /** 探して出す。how：'exact'＝QR やリンクの ID（ぴったりの人だけ）・'type'＝入れているとちゅう（見つからなくても、だまっている）・なし＝「さがす」を押した */
  async function look(v, how) {
    const res = $('.res', b), my = ++seq;
    if (how !== 'type') res.innerHTML = '<div class="cardw" style="min-height:110px"><div class="spin"></div></div>';
    const got = how === 'exact' ? await L.find(v).then((x) => (x.error ? x : { list: [x] })) : await L.search(v);
    if (my !== seq || !s.open) return;
    if (got.error) { res.innerHTML = how === 'type' ? '' : `<p class="msg">${ERR[got.error] || ERR.net}</p>`; return; }
    if (how !== 'exact' && (got.list.length > 1 || !got.hit)) {
      res.innerHTML = `<div class="fnd many"><p>名前と ID をたしかめて、えらんでください。</p>${got.list.map((p) => `<div class="row">${av(p)}<span class="tx"><b><span>${esc(p.name)}</span></b><small>ID ${esc(p.id)}</small>${p.fan || p.msg ? `<small>${esc([p.fan ? 'あなたをフォロー中' : '', p.msg].filter(Boolean).join('・'))}</small>` : ''}</span>${p.block ? '<i class="tag wait">ブロック中</i>' : p.fol ? `<button type="button" class="bt s m" data-a="goTalk" data-u="${p.uid}">トーク</button>` : `<button type="button" class="bt p m" data-a="followFound" data-u="${p.uid}">フォロー</button>`}</div>`).join('')}${got.more ? '<p>ほかにもいます。つづきを入れると、しぼりこめます。</p>' : ''}</div>`;
      return;
    }
    const r = got.list[0];
    res.innerHTML = `<div class="fnd"><div class="row">${av(r)}<span class="tx"><b><span>${esc(r.name)}</span>${r.fan ? '<i class="tag" style="font-style:normal">あなたをフォロー中</i>' : ''}</b><small>ID ${esc(r.id)}${r.msg ? '・' + esc(r.msg) : ''}</small></span></div>
      ${r.fol ? `<button type="button" class="bt p w" data-a="goTalk" data-u="${r.uid}">${ic('talk')}メッセージを送る</button>` : `<button type="button" class="bt p w" data-a="followFound" data-u="${r.uid}">${ic('plus')}フォローする</button>`}</div>`;
  }
  async function camera() {
    const my = seq;
    b.innerHTML = `<div class="cam"><video playsinline muted></video><p>カメラの準備をしています…</p></div><label class="bt s w" style="margin-top:14px">${ic('photo')}写真から読みとる<input type="file" accept="image/*" hidden></label><p class="msg" hidden></p>`;
    const v = $('video', b), note = $('.cam p', b), msg = $('.msg', b);
    const S = await import('./scan.js');
    const done = (t) => {
      const got = idFrom(t);
      if (!got) { msg.hidden = false; msg.textContent = 'MagiLink の QR ではないようです。友だちの「自分の QR」を読みとってください。'; return false; }
      navigator.vibrate?.(40);
      id = got;
      go('id');
      return true;
    };
    $('input', b).addEventListener('change', async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      msg.hidden = true;
      try {
        const im = await createImageBitmap(f);
        const t = await S.scan(im, im.width, im.height, 1280);
        im.close();
        if (my !== seq) return;
        if (!t) { msg.hidden = false; msg.textContent = '写真の中に QR コードが見つかりませんでした。'; } else done(t);
      } catch { msg.hidden = false; msg.textContent = 'この写真は読めませんでした。'; }
      e.target.value = '';
    });
    let st = null, timer = 0;
    stop = () => { clearTimeout(timer); st?.getTracks().forEach((x) => x.stop()); st = null; };
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('none');
      st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false });
      if (my !== seq) { st.getTracks().forEach((x) => x.stop()); return; }
      v.srcObject = st;
      await v.play();
      note.textContent = '';
      const tick = async () => {
        if (my !== seq || !st) return;
        if (!document.hidden && v.videoWidth) { const t = await S.scan(v, v.videoWidth, v.videoHeight, 640).catch(() => null); if (my !== seq) return; if (t && done(t)) return; }
        timer = setTimeout(tick, 180);
      };
      tick();
    } catch (e) {
      if (my !== seq) return;
      note.textContent = e && e.name === 'NotAllowedError' ? 'カメラを使えませんでした。端末の設定でカメラを許可するか、下の「写真から読みとる」を使ってください。' : 'この端末ではカメラを使えません。下の「写真から読みとる」を使ってください。';
    }
  }
  s.body.addEventListener('click', async (e) => {
    const m = e.target.closest('[data-m]');
    if (m) { go(m.dataset.m); return; }
    const f = e.target.closest('[data-a="followFound"]');
    if (f) {
      f.disabled = true;
      const r = await L.follow(f.dataset.u);
      if (!say(r, 'フォローしました')) { f.disabled = false; return; }
      if (s.open) { s.close(); openTalk(f.dataset.u); }
    }
    const g = e.target.closest('[data-a="goTalk"]');
    if (g) { s.close(); openTalk(g.dataset.u); }
  });
  go(mode);
  return s;
}

// ==== 人の板・ID カード ====
let who = null;
function whoSheet(uid) {
  who?.s.close();
  const s = sheet('プロフィール', '<div class="wb"></div>', { onClose: () => { if (who && who.s === s) who = null; } });
  who = { s, uid, paint() {
    const p = L.person(uid);
    $('.wb', s.body).innerHTML = `<div class="pr">${av(p)}<h3>${esc(p.name)}</h3>${p.nick && p.real ? `<small style="color:var(--ink2)">${esc(p.real)}</small>` : ''}<button type="button" class="id" data-a="copyThat" data-s="${esc(p.id)}">ID ${esc(p.id)}${ic('copy')}</button>${p.ttl ? `<span class="ttl ${p.ttr}">${esc(p.ttl)}</span>` : ''}${p.msg ? `<p>${esc(p.msg)}</p>` : ''}${p.fan && !p.block ? `<i class="tag" style="font-style:normal;margin-top:6px">${p.fol ? 'おたがいにフォロー' : 'あなたをフォロー中'}</i>` : ''}</div>
      <div class="big3">${p.block ? `<button type="button" class="bt s" data-w="unblock">${ic('block')}ブロックを外す</button>` : p.fol ? `<button type="button" class="bt p" data-w="talk">${ic('talk')}トーク</button>` : `<button type="button" class="bt p" data-w="follow">${ic('plus')}フォロー</button>`}<button type="button" class="bt s" data-a="card" data-u="${uid}">${ic('card')}ID カード</button></div>
      <div class="ls"><button type="button" data-w="nick">${ic('pen')}<span>ニックネーム<small>自分の画面だけの呼び名です</small></span><em>${esc(p.nick || 'なし')}</em></button>
        <button type="button" role="switch" aria-checked="${p.pin}" data-w="pin">${ic('pin')}<span>トークを上に固定</span><i class="sw"></i></button>
        <button type="button" role="switch" aria-checked="${p.mute}" data-w="mute">${ic('mute')}<span>ミュート<small>届いても知らせません（未読の数にも入れません）</small></span><i class="sw"></i></button>
        ${p.fol ? `<button type="button" class="bad" data-w="unfollow">${ic('out')}<span>フォローを外す</span></button>` : ''}${p.block ? '' : `<button type="button" class="bad" data-w="block">${ic('block')}<span>ブロックする</span></button>`}</div>`;
  } };
  who.paint();
  s.body.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-w]');
    if (!b) return;
    const p = L.person(uid), k = b.dataset.w;
    if (k === 'talk') { s.close(); openTalk(uid); }
    if (k === 'follow') { b.disabled = true; if (!say(await L.follow(uid), 'フォローしました')) b.disabled = false; }
    if (k === 'pin' || k === 'mute') { L.toggle(k, uid, !p[k]); who?.paint(); }
    if (k === 'nick') { const v = await L.prompt({ title: 'ニックネーム', value: p.nick || '', max: 16, hint: 'からにすると、もとの名前にもどります' }); if (v !== null) { L.setNick(uid, v); who?.paint(); } }
    if (k === 'unfollow') doUnfollow(uid);
    if (k === 'block') doBlock(uid);
    if (k === 'unblock') say(await L.block(uid, false), 'ブロックを外しました');
  });
}
async function doUnfollow(uid) {
  if (await L.ask({ title: 'フォローを外しますか？', text: `${esc(L.person(uid).name)} にメッセージを送れなくなります。トークは残ります。`, ok: '外す', danger: true })) say(await L.unfollow(uid), 'フォローを外しました');
}
async function doBlock(uid) {
  if (!(await L.ask({ title: 'ブロックしますか？', text: `${esc(L.person(uid).name)} からのメッセージとフォローを受け取らなくなります。相手には知らせません。`, ok: 'ブロックする', danger: true }))) return;
  if (!say(await L.block(uid, true), 'ブロックしました')) return;
  who?.s.close();
  if (cur && cur.peer === uid) leaveTalk();
}
async function cardSheet(uid) {
  const mine = !uid, p = mine ? null : L.person(uid);
  const s = sheet(mine ? '自分の ID カード' : `${p.name} の ID カード`, '<div class="cardw"><div class="spin"></div></div>');
  const r = mine ? { src: await L.myCard().catch(() => '') } : await L.card(uid).catch(() => ({ error: 'net' }));
  if (!s.open) return;
  if (r.src) s.body.innerHTML = `<img class="card" src="${esc(r.src)}" alt="ID カード">${mine ? `<p class="lead" style="text-align:center">称号や絵は、II のプロフィールで変えられます。</p><button type="button" class="bt s w" data-k="pf">プロフィールをひらく</button>` : ''}`;
  else s.body.innerHTML = `<div class="cardw">${r.error === 'private' ? 'この人の ID カードは、いま見られません。<br>相手があなたをフォローすると、見られるようになります。' : ERR.net}</div>`;
  $('[data-k="pf"]', s.body)?.addEventListener('click', () => X.go('profile'));
}
function choose(title, items, now, f) {
  const s = sheet(title, `<div class="ls">${items.map(([k, t, d]) => `<button type="button" data-k="${k}"><span>${t}<small>${d}</small></span>${k === now ? ic('check') : ''}</button>`).join('')}</div>`);
  s.body.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) { s.close(); f(b.dataset.k); } });
}

// ==== 押したとき ====
const ACT = {
  exit, tab: (b) => setTab(b.dataset.t), add: () => addSheet('id'), scan: () => addSheet('scan'), myqr: () => addSheet('mine'),
  talk: (b) => openTalk(b.dataset.u), who: (b) => whoSheet(b.dataset.u), card: (b) => cardSheet(b.dataset.u), myCard: () => cardSheet(''),
  follow: async (b) => { b.disabled = true; if (!say(await L.follow(b.dataset.u), 'フォローしました')) b.disabled = false; },
  followHere: async (b) => { b.disabled = true; if (!say(await L.follow(cur.peer), 'フォローしました')) b.disabled = false; },
  block: () => doBlock(cur.peer), unblock: async () => { say(await L.block(cur.peer, false), 'ブロックを外しました'); },
  backTalk: () => leaveTalk(), bottom: () => { cur.stick = true; toBottom(); $('.dn', talkEl).hidden = true; $('.dn span', talkEl).textContent = ''; }, older, send: () => send(),
  stamps: () => { const on = !cur.st; if (on && !L.chars().some((c) => c.id === cur.ch)) cur.ch = ''; if (on) $('.cp textarea', talkEl)?.blur(); stamps(on); }, stChar: (b) => { cur.ch = b.dataset.id; if (!b.classList.contains('lk')) try { localStorage.setItem('x2a.link.stamp', cur.ch); } catch { /* なし */ } const x = $('.stw .cs', talkEl).scrollLeft; stamps(true); $('.stw .cs', talkEl).scrollLeft = x; },
  stOrder: orderSheet, stSend: (b) => { send('s', b.dataset.t); if (!FINE.matches) stamps(false); }, noReply: () => setReply(null),
  // あいさつだけの文なら、かわりに送ったので空にする。ほかの話も書いてあるときは、文を残す
  sgSend: (b) => { const only = cur.only; send('s', b.dataset.t); if (only) { $('.cp textarea', talkEl).value = ''; saveDraft(); grow(); } },
  sug: () => { L.setPref({ sug: L.pref().sug === false }); paint(); },
  rxMenu: (b) => { const m = cur.els.get(b.dataset.m)?.querySelector('.bb'); if (m) msgMenu(m); },
  photo: pickPic, pic: (b) => { if (held) { held = false; return; } if (pics.get(b.dataset.m)?.src) picView(b.dataset.m); else loadPic(b.dataset.m); },
  failed: (b) => { const m = b.dataset.m; menu(b, [{ i: 'send', t: 'もう一度送る', f: () => L.retry(m) }, { i: 'trash', t: '消す', bad: true, f: () => L.drop(m) }]); },
  talkMenu: (b) => {
    const u = cur.peer, p = L.person(u);
    menu(b, [{ i: 'card', t: 'プロフィール', f: () => whoSheet(u) }, ...(p.fol ? [{ i: 'card', t: '自分の ID カードを送る', f: () => send('c', '') }] : []), { i: 'pin', t: p.pin ? '固定を外す' : '上に固定', f: () => L.toggle('pin', u, !p.pin) }, { i: 'mute', t: p.mute ? 'ミュートを外す' : 'ミュート', f: () => L.toggle('mute', u, !p.mute) },
      { i: 'trash', t: '一覧から消す', bad: true, f: async () => { if (await L.ask({ title: '一覧から消しますか？', text: 'メッセージは残ります。友だちの一覧からトークをひらくと、また読めます。', ok: '消す' })) { leaveTalk(); say(await L.hide(u)); } } }]);
  },
  copyId: () => copy(L.me().id, 'ID をコピーしました'), copyThat: (b) => copy(b.dataset.s, 'ID をコピーしました'),
  shareMe: async () => {
    const m = L.me(), url = L.url(m.id), text = `MagiLink で友だちになろう！ ID：${m.id}`;
    if (navigator.share && !FINE.matches) { try { await navigator.share({ title: 'MagiLink', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    copy(`${text}\n${url}`, 'リンクをコピーしました');
  },
  msg: async () => { const v = await L.prompt({ title: 'ひとこと', value: L.me().msg, max: 40, hint: 'プロフィールに出ます（40文字まで）' }); if (v !== null) { L.setPref({ msg: v }); paint(); } },
  notify: () => { try { localStorage.setItem('x2a.link.noteAsk', '1'); } catch { /* なし */ } L.notify(() => { paneHTML = ''; paint(); }); }, noteNo: () => { try { localStorage.setItem('x2a.link.noteAsk', '1'); } catch { /* なし */ } paint(); },
  byName: () => { L.setPref({ find: L.pref().find === false }); paint(); },
  read: () => { L.setPref({ read: L.pref().read === false }); paint(); }, enter: () => { L.setPref({ enter: L.pref().enter === false }); paint(); },
  cardWho: () => choose('ID カードを見せる相手', [['fol', '自分がフォローした人', 'はじめの設定です'], ['all', 'だれでも', 'あなたの ID を知っている人が見られます'], ['no', '見せない', 'だれにも見せません']], L.pref().card || 'fol', async (k) => { await L.setCard(k); paint(); }),
  blocks: () => {
    const s = sheet('ブロックした人', '<div class="bl"></div>');
    const f = () => { const u = L.blocks(); $('.bl', s.body).innerHTML = u.length ? u.map((x) => { const p = L.person(x); return `<div class="row">${av(p)}<span class="tx"><b><span>${esc(p.name)}</span></b><small>ID ${esc(p.id)}</small></span><button type="button" class="bt s m" data-k="${x}">外す</button></div>`; }).join('') : '<div class="nil"><p>ブロックした人はいません</p></div>'; };
    f();
    s.body.addEventListener('click', async (e) => { const b = e.target.closest('[data-k]'); if (b) { b.disabled = true; say(await L.block(b.dataset.k, false), 'ブロックを外しました'); setTimeout(f, 200); } });
  },
};
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-tab]');
  if (t) { setTab(t.dataset.tab); return; }
  const a = e.target.closest('[data-a]');
  if (a && ACT[a.dataset.a]) { ACT[a.dataset.a](a); return; }
  const b = e.target.closest('.bb[data-m]');
  if (b && !e.target.closest('a') && !String(getSelection())) msgMenu(b);
});
document.addEventListener('contextmenu', (e) => { const b = e.target.closest('.bb[data-m]'); if (b && !e.target.closest('a') && !String(getSelection())) { e.preventDefault(); msgMenu(b); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches?.('div.bb[data-m]')) msgMenu(e.target); });
pane.addEventListener('input', (e) => { if (e.target.matches('[data-q]')) { q = e.target.value; paint(); } });

// ==== はじめる ====
let pT = 0;
L.onChange((what) => {
  clearTimeout(pT);
  pT = setTimeout(() => { paint(); who?.paint(); if (cur) { headTalk(L.person(cur.peer)); composer(); if (what === 'people' && cur.view) show(cur.view); } }, 30);
});
addEventListener('online', () => { paneHTML = ''; paint(); });
addEventListener('offline', () => { paneHTML = ''; paint(); });
WIDE.addEventListener('change', () => { if (!cur) { if (WIDE.matches) blank(); else talkEl.innerHTML = ''; } else if (WIDE.matches && cur.lay) { shut(cur.lay); cur.lay = null; } else if (!WIDE.matches && !cur.lay) cur.lay = layer(() => leaveTalk()); });
L.onView((v) => {
  const s = document.documentElement.style, was = !!s.getPropertyValue('--vh');
  const set = v.kb ? { '--vt': v.top, '--vh': v.height, '--vb': Math.max(0, innerHeight - v.top - v.height), '--sbk': 0 } : { '--vt': null, '--vh': null, '--vb': null, '--sbk': null };
  for (const k in set) { if (set[k] === null) s.removeProperty(k); else s.setProperty(k, set[k] + 'px'); }
  if (cur?.stick && (v.kb || was)) requestAnimationFrame(toBottom);
});
L.onGo((uid) => { while (layers.length) layers.pop().close(); if (uid) openTalk(uid); else setTab('people'); }, () => tab === 'talk' && !layers.length && (WIDE.matches || !cur));
if (WIDE.matches) blank();
paint();
const [p0, p1] = L.param;
if (p0 === 'add') addSheet('id', idFrom(p1 || '')); else if (p0) openTalk(p0);
(document.fonts?.ready || Promise.resolve()).then(() => X.ready());
setTimeout(() => X.ready(), 1200);

// XEVARION II — なかよし度・誕生日の見せ方（★ 2026-11-30 段階3・第8回のご回答「案のまま」。数え方と決まりは core/bond.js）
// ・ハート10個（いまの Lv まで塗る・Lv.10 は金のハート）
// ・Lv が上がったときの知らせ（上に小さく）・Lv.10 は手紙をひらく（アプリで遊んでいるあいだは知らせだけ＝図鑑で読める）
// ・アプリで応援：メインの子が上に小さくひとこと（2.5秒・押せない＝じゃまにならない）
// ・図鑑の FRIENDSHIP・PROFILE・あなたの誕生日の板（メニュー）
import * as bond from '../core/bond.js';
import * as chara from '../core/chara.js';
import * as router from '../core/router.js';
import { esc, loadCSS } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { openSheet } from '../ui/sheet.js';
import { sayHTML } from '../ui/say.js';   // セリフの吹き出し（<x-say>）

export const CSS = 'portal/bond.css';   // 応援・手紙・誕生日・図鑑の FRIENDSHIP の見た目（開くときに読む）

/** ハート10個（Lv まで塗る・Lv.10 は金） */
export function heartsHTML(id, { small = false } = {}) {
  const lv = bond.level(id), gold = lv >= bond.MAX_LV;
  return `<span class="bd-hearts${small ? ' sm' : ''}${gold ? ' gold' : ''}" role="img" aria-label="なかよし度 Lv.${lv}">${Array.from({ length: bond.MAX_LV }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span>`;
}

let inited = false;
/** 起動のあとに1回（core/boot.js）：Lv が上がったら知らせる */
export function init() {
  if (inited) return;
  inited = true;
  bond.onLevel((id, lv) => {
    const c = chara.byId(id);
    if (!c) return;
    if (lv >= bond.MAX_LV && router.currentName() !== 'app') { setTimeout(() => openLetter(id, { fresh: true }), 500); return; }
    toast(`♥ ${c.name}のなかよし度が Lv.${lv} に！ ${bond.unlockText(id, lv)}`, 3800);
  });
}

/** Lv.10 の手紙 */
export async function openLetter(id, { fresh = false } = {}) {
  const L = bond.letter(id), c = chara.byId(bond.baseId(id));
  if (!L || !c) return null;
  await loadCSS(CSS);
  bond.markLetter(id);
  return openSheet({
    title: fresh ? `${c.name}から手紙が届きました` : `${c.name}からの手紙`,
    body: `<div class="bd-letter ${c.el}">
        <img class="bd-lf" src="${chara.art(c.id, 'face-256')}" alt="">
        <div class="bd-lt">${L.map((p, i) => `<p class="${i === 0 ? 'to' : i === L.length - 1 ? 'from' : ''}">${esc(p)}</p>`).join('')}</div>
        ${fresh ? `<div class="bd-title">${heartsHTML(id, { small: true })}<span>称号「${esc(bond.titleOf(id))}」を手に入れました</span></div>` : ''}
      </div>`,
    actions: [{ label: 'とじる', kind: 'primary', value: true }],
  });
}

// ── アプリで応援 ──
let cheerEl = null;
let cheerT = 0;
/** メインの子のひとこと（kind：'open'・'done'）。2.5秒で消える */
export async function cheer(kind, appId) {
  const L = bond.cheerLine(kind, appId);
  if (!L) return;
  await loadCSS(CSS);
  // ★ 2026-12-18 上に出る知らせ（ボトル・経験値など）と同じ場所なので、出ているあいだは待つ（長くても8秒）
  for (let i = 0; i < 32 && document.querySelector('.x-toast.show'); i++) await new Promise((r) => setTimeout(r, 250));
  if (!cheerEl) {
    cheerEl = document.createElement('div');
    cheerEl.className = 'bd-cheer';
    cheerEl.setAttribute('role', 'status');
    document.body.appendChild(cheerEl);
  }
  const c = chara.byId(L.id);
  cheerEl.className = 'bd-cheer ' + (c ? c.el : '');
  cheerEl.innerHTML = `<img src="${chara.art(L.id, 'face-96')}" alt="${esc(c?.base ? chara.byId(c.base)?.name || L.name : L.name)}"><x-say tail="left" at=".5">${sayHTML(L.text)}</x-say>`;   // ★ 2026-12-28 新しい吹き出し
  cheerEl.classList.remove('on');
  void cheerEl.offsetWidth;   // もう一度アニメーションさせる
  cheerEl.classList.add('on');
  clearTimeout(cheerT);
  cheerT = setTimeout(() => cheerEl.classList.remove('on'), 2500);
}

/** 話したときに、ハートと「＋n」が小さく浮かぶ（host の中・x, y は host の中の位置 %） */
export function gainFx(host, gain, { x = 50, y = 38 } = {}) {
  if (!host || !gain) return;
  const el = document.createElement('i');
  el.className = 'bd-gain' + (gain >= 10 ? ' big' : '');
  el.style.left = x + '%';
  el.style.top = y + '%';
  el.textContent = '＋' + gain;
  host.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}
/** ロビーの特別な動き（Lv.7）といっしょに出る印：照れる＝ハート・手をふる＝手 */
export function emote(host, kind) {
  if (!host) return;
  const el = document.createElement('i');
  el.className = 'bd-emote ' + kind;
  el.textContent = kind === 'shy' ? '💗' : '👋';
  host.appendChild(el);
  setTimeout(() => el.remove(), 1700);
}

// ── 図鑑 ──
/** FRIENDSHIP（持っている子）と PROFILE */
export function sectionHTML(id) {
  const b = bond.baseId(id), c = chara.byId(b);
  if (!c) return '';
  const own = bond.ownsAny(id);
  const P = bond.progress(id), pf = bond.profile(id), bd = bond.birthdayOf(id), title = bond.titleOf(id), L = bond.letter(id);
  const steps = [[3, `呼び方が変わる${P.lv >= 3 ? `（${bond.nickname(id)}）` : ''}`], [5, 'プロフィール（好きなもの・苦手なもの）'], [7, 'ロビーで特別な動き'], [10, `手紙・称号「${c.name}の親友」・金のハート`]];
  const pct = P.to ? Math.round(((P.pts - P.from) / (P.to - P.from)) * 100) : 100;
  const friend = own ? `<div class="ch-h">FRIENDSHIP</div>
    <div class="bd-card">
      <div class="bd-top">${heartsHTML(id)}<b>Lv.${P.lv}</b></div>
      <div class="bd-bar"><i style="width:${pct}%"></i></div>
      <small class="bd-next">${P.to ? `次の Lv まで あと ${P.to - P.pts}` : 'なかよし度 MAX！'}</small>
      <ul class="bd-un">${steps.map(([lv, txt]) => `<li class="${P.lv >= lv ? 'on' : ''}"><em>Lv.${lv}</em><span>${esc(txt)}</span></li>`).join('')}</ul>
      <p class="bd-how">話す ＋1（1日10回まで）・その日のメインでログイン ＋2・メインの子とアプリで遊ぶ ＋3（1日3回まで）・誕生日に話す ＋10</p>
      ${title ? `<div class="bd-title"><span>称号「${esc(title)}」</span></div>` : ''}
      ${L ? `<button type="button" class="x-btn primary small bd-lbtn" data-act="letter">💌 ${esc(c.name)}からの手紙を読む</button>` : ''}
    </div>` : '';
  return `${friend}
    <div class="ch-h">PROFILE</div>
    <div class="bd-prof">
      <div><em>誕生日</em><b>${bd ? `${bd[0]}月${bd[1]}日` : '—'}${bond.isBirthday(id) ? ' 🎂 今日！' : ''}</b></div>
      ${own ? `<div><em>好きなもの</em><b>${pf ? esc(pf.like) : '？？？'}</b></div>
      <div><em>苦手なもの</em><b>${pf ? esc(pf.dislike) : '？？？'}</b></div>
      ${pf ? '' : '<small>好きなもの・苦手なものは、なかよし度 Lv.5 で見られます</small>'}` : ''}
    </div>`;
}

// ── あなたの誕生日（メニュー） ──
export const birthdayText = () => { const b = bond.playerBirthday(); return b ? `${b.m}月${b.d}日` : ''; };
/** 月と日を入れる板（年は聞かない・入れなくてもよい） */
export async function openBirthday() {
  await loadCSS(CSS);
  const cur = bond.playerBirthday() || { m: 0, d: 0 };
  const opt = (n, v, sel) => Array.from({ length: n }, (_, i) => i + 1).map((i) => `<option value="${i}"${i === sel ? ' selected' : ''}>${i}${v}</option>`).join('');
  return openSheet({
    title: 'あなたの誕生日',
    body: `<p class="bd-bdlead">月と日だけ入れておくと（年は聞きません）、その日にメインの子がお祝いしてくれて、メールで 🎫5 のプレゼントが届きます（1年に1回）。入れなくても遊べます。</p>
      <div class="bd-bdsel"><select data-bd="m" aria-label="月"><option value="0">月</option>${opt(12, '月', cur.m)}</select>
        <select data-bd="d" aria-label="日"><option value="0">日</option>${opt(31, '日', cur.d)}</select></div>
      <p class="bd-bderr" hidden></p>`,
    actions: [
      ...(bond.playerBirthday() ? [{ label: '消す', kind: 'secondary', value: 'clear' }] : []),
      { label: '入れる', kind: 'primary', value: 'save' },
    ],
    onAction(a, api) {
      if (a.value === 'clear') { bond.setPlayerBirthday(null); toast('誕生日を消しました'); api.close(true); return; }
      const m = Number(api.el.querySelector('[data-bd="m"]').value), d = Number(api.el.querySelector('[data-bd="d"]').value);
      if (!bond.setPlayerBirthday(m, d)) {
        const e = api.el.querySelector('.bd-bderr');
        e.hidden = false;
        e.textContent = m && d ? `${m}月${d}日 はありません` : '月と日をえらんでください';
        return;
      }
      toast(`誕生日を ${m}月${d}日 にしました`);
      api.close(true);
    },
  });
}

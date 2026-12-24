// XEVARION II — ホームの大きなレースの飾り（★ 2026-12-24 ご指定「有馬記念が近いので豪華な感じでホームに表示」）
// ・のぼり旗：画面の左に、金のふちの幕。縦書きのレース名・レースの日までの残り・当日は発走の時刻・終わったら勝ち馬。押すと MagiDerby のそのレース
// ・告知：馬券を買えるようになってはじめてホームをひらいたとき、MagiDerby のレース名の演出（apps/derby/js/md-intro.js）を1回だけ
// ・出すのは GP の表にあるレースだけ。レースの前の水曜 0:00 から、次の日の終わりまで（次の大きなレースがあれば、レースの日の次の日からそちら）
import * as store from '../core/store.js';
import * as chara from '../core/chara.js';
import { serverNow } from '../core/clock.js';
import { esc, loadCSS } from '../ui/dom.js';
import { onSign, index, allRaces } from './derby-sign.js';

store.define('gpSeen', { user: false, def: [] });   // 告知を見たレース（この端末）

const GP = {   // c＝幕の色3つ・en＝英語・no＝2026年の回
  有馬記念: { c: ['#a3122f', '#6b0619', '#2c020b'], en: 'THE GRAND PRIX', no: 71 },
  東京大賞典: { c: ['#1f3a9a', '#101f63', '#050a2b'], en: 'TOKYO DAISHOTEN', no: 72 },
};
const JST = 9 * 36e5, DAY = 864e5;
const day0 = (date) => { const d = String(date).split('-').map(Number); return Date.UTC(d[0], d[1] - 1, d[2]) - JST; };
const wdOf = (date) => new Date(day0(date) + JST).getUTCDay();
const postAt = (r) => { const p = String(r.post || '15:40').split(':').map(Number); return day0(r.date) + (p[0] * 60 + p[1]) * 6e4; };

/** いま出すレース → { r, st:'soon'|'sale'|'today'|'run'|'done', left } か null */
export function pick(idx, t) {
  const L = allRaces(idx).filter((r) => r && GP[r.nm] && r.date).sort((a, b) => (a.date < b.date ? -1 : 1));
  const open = (r) => { const wd = wdOf(r.date); return day0(r.date) - (((wd - 3 + 7) % 7) || 7) * DAY; };
  const r = L.find((x) => t >= open(x) && t < day0(x.date) + DAY) || L.filter((x) => t >= day0(x.date) + DAY && t < day0(x.date) + 2 * DAY).pop();
  if (!r) return null;
  const left = Math.round((day0(r.date) - Math.floor((t + JST) / DAY) * DAY + JST) / DAY);
  const can = r.rid && (r.st === 'entry' || r.st === 'draw');
  const st = r.st === 'result' && r.win ? 'done' : t >= postAt(r) ? 'run' : t >= postAt(r) - 12e4 ? 'close' : !can ? 'soon' : left <= 0 ? 'today' : 'sale';
  return { r, st, left, close: postAt(r) - 12e4 };
}

function font() {   // 縦書きの金の字（明朝）。使う字だけ読む。読めないときは端末の明朝
  if (document.getElementById('gp-font')) return;
  const l = document.createElement('link');
  l.id = 'gp-font'; l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Shippori+Mincho+B1:wght@800&display=swap&text=' + encodeURIComponent([...new Set(Object.keys(GP).join('') + '第回0123456789GI')].join(''));
  document.head.appendChild(l);
}

export function mountGp(hud, { go }) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'gp';
  el.hidden = true;
  hud.appendChild(el);
  let sig = '', now = null, dead = false;
  // 大きさ：名前（PC は下のアプリの列）までの空いた高さに入れる。入りきらない小さな画面は、横書きの小さな札（.mini）
  // ★ 2026-12-24 ご指摘「開いたばかりのとき、たまに名前にかかったまま」：「LIVE β」の札は、動く絵が読めてから出る（1〜3秒あと）→ 名前が上に伸びるのに、
  //   旗は先に決めた大きさのままだった → 名前の高さが変わるたびに決めなおす。札が出る子は、はじめからその分をあけておく（あとで旗が縮んで見えないように）
  const nm = hud.querySelector('.hm-nm'), con = hud.querySelector('.hm-con');
  const nameTop = () => {
    const lb = nm.querySelector('.lvb[hidden]'), p = lb && chara.partner();
    if (!p || !chara.liveBetaOk(p.id)) return nm.getBoundingClientRect().top;
    lb.hidden = false;
    const y = nm.getBoundingClientRect().top;
    lb.hidden = true;
    return y;
  };
  const fit = () => {
    if (dead || el.hidden) return;
    el.classList.remove('mini');
    const zb = parseFloat(getComputedStyle(el).getPropertyValue('--zb')) || 1, pc = matchMedia('(min-width:1024px) and (orientation:landscape), (min-width:1200px)').matches;
    const room = (pc ? con.getBoundingClientRect().top : nameTop()) - hud.getBoundingClientRect().top - el.offsetTop - 10;
    const z = Math.min(zb, room / el.offsetHeight);
    const mini = z < zb * .7;
    el.classList.toggle('mini', mini);
    el.style.setProperty('--z', mini ? Math.min(1, room / el.offsetHeight).toFixed(3) : z.toFixed(3));
    const w = el.querySelector('.w');   // 勝ち馬の長い名前は、幕の幅に入るまで小さく
    if (w) {
      w.style.fontSize = '';
      const k = (el.querySelector('.gp-in').clientWidth - (mini ? 34 : 6)) / Math.max(1, w.scrollWidth);
      if (k < 1) w.style.fontSize = (parseFloat(getComputedStyle(w).fontSize) * k).toFixed(1) + 'px';
    }
  };
  const show = (on) => { el.hidden = !on; hud.classList.toggle('gp-on', on); if (on) fit(); };
  const ro = 'ResizeObserver' in window ? new ResizeObserver(() => requestAnimationFrame(fit)) : null;
  for (const x of [hud, nm, con]) ro?.observe(x);
  const paint = () => {
    const p = now = pick(index(), serverNow());
    if (!p) { show(false); sig = ''; return; }
    const { r, st, left } = p, g = GP[r.nm], d = r.date.split('-').map(Number);
    const s = [r.nm, st, left, r.win && r.win.nm, r.post].join();
    if (s === sig) return;
    sig = s;
    font();
    loadCSS('portal/gp.css').then(() => { if (!dead && now) show(true); });
    ['--g1', '--g2', '--g3'].forEach((k, i) => el.style.setProperty(k, g.c[i]));
    el.style.setProperty('--n', [...r.nm].length);
    const day = `${d[1]}/${d[2]}<i>${'日月火水木金土'[wdOf(r.date)]}</i>`;
    const foot = st === 'done' ? `<small>優勝</small><b class="w">${esc(r.win.nm)}</b>`
      : st === 'run' ? '<small>発走</small><b>結果待ち</b>'
      : st === 'close' ? '<small>締切</small><b>まもなく</b>'
      : left <= 0 ? `<small>本日</small><b>${esc(r.post || '')}</b>`
      : `<small>${left === 1 ? 'いよいよ' : 'あと'}</small><b>${left === 1 ? '明日' : left + '日'}</b>`;
    // ★ 2026-12-24 ご指摘「旗の下の『馬券 発売中』はなくてもわかる・MY PARTNER にもかぶる」→ 札はやめて、読み上げの説明だけに
    const tag = st === 'done' ? '結果を見る' : st === 'soon' ? 'もうすぐ発売' : st === 'run' || st === 'close' ? 'くわしく' : '馬券 発売中';
    el.classList.toggle('done', st === 'done');
    el.setAttribute('aria-label', `${r.nm} ${d[1]}月${d[2]}日 ${tag}。MagiDerby をひらく`);
    el.innerHTML = `<span class="gp-rod"></span><span class="gp-cl"><span class="gp-in">
        <span class="gp-em"><svg viewBox="0 0 64 44" aria-hidden="true"><defs><linearGradient id="gpG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe6"/><stop offset=".35" stop-color="#ffd86b"/><stop offset=".6" stop-color="#b87d0c"/><stop offset="1" stop-color="#ffe9a8"/></linearGradient></defs>
          <path d="M14 15 21 6l6 8 5-12 5 12 6-8 7 9-3 11H17Z" fill="url(#gpG)"/><circle cx="32" cy="2.6" r="2.4" fill="#fff6cf"/><circle cx="21" cy="6" r="2" fill="#fff6cf"/><circle cx="43" cy="6" r="2" fill="#fff6cf"/>
          <path d="M9 18c-5 8-2 18 8 23M55 18c5 8 2 18-8 23" fill="none" stroke="url(#gpG)" stroke-width="2"/><path d="M8 21c-5 0-6-4-6-6 4 0 6 2 6 6ZM7 28c-5 1-7-2-7-4 4-1 6 1 7 4ZM10 35c-5 2-8 0-9-2 4-2 7-1 9 2ZM56 21c5 0 6-4 6-6-4 0-6 2-6 6ZM57 28c5 1 7-2 7-4-4-1-6 1-7 4ZM54 35c5 2 8 0 9-2-4-2-7-1-9 2Z" fill="url(#gpG)"/>
          <text x="32" y="41" text-anchor="middle" fill="url(#gpG)" font-size="15" font-weight="800">GI</text></svg></span>
        <small class="gp-no">第${g.no + d[0] - 2026}回</small>
        <b class="gp-nm">${[...r.nm].map((c, i) => `<i style="--i:${i}">${esc(c)}</i>`).join('')}</b>
        <small class="gp-en">${g.en}</small>
        <span class="gp-dt">${day}</span><span class="gp-ft">${foot}</span></span></span>
      <span class="gp-sp">${'<i></i>'.repeat(7)}</span>`;
    fit();
  };
  const open = () => { if (now) go('app/derby' + (now.r.rid ? '/' + now.r.rid : '')); };
  el.addEventListener('click', open);
  const offs = [onSign(paint)];
  const T = setInterval(paint, 3e4);
  paint();
  return {
    off() { dead = true; clearInterval(T); ro?.disconnect(); offs.forEach((f) => f()); if (window.MD_INTRO?.isOpen?.()) window.MD_INTRO.close(); },
    /** 馬券を買えるようになってはじめてホームをひらいたとき（1つのレースに1回）。閉じるまで待つ */
    async announce() {
      for (let i = 0; i < 12 && !dead && !index(); i++) await new Promise((r) => setTimeout(r, 250));   // 一覧が届くまで（3秒まで）
      const p = pick(index(), serverNow());
      if (dead || !p || (p.st !== 'sale' && p.st !== 'today')) return;
      const key = p.r.nm + p.r.date.slice(0, 4), seen = store.get('gpSeen') || [];
      if (seen.includes(key) || document.querySelector('.x-sheet, dialog[open]')) return;
      font();
      if (!window.MD_INTRO) {
        await new Promise((ok, ng) => { const s = document.createElement('script'); s.src = 'apps/derby/js/md-intro.js?v=5'; s.onload = ok; s.onerror = ng; document.head.appendChild(s); }).catch(() => {});
      }
      if (dead || !window.MD_INTRO) return;
      await Promise.race([window.MD_INTRO.warm(), new Promise((r) => setTimeout(r, 6000))]);   // 3D の用意（できなければ、いままでの演出になる）
      if (dead) return;
      store.set('gpSeen', [...seen.slice(-9), key]);
      await window.MD_INTRO.play(p.r, null, { sale: { close: p.close }, onGo: open });
      setTimeout(() => { if (!window.MD_INTRO.isOpen()) window.MD_INTRO.drop(); }, 2500);   // もう使わないので手ばなす
    },
  };
}

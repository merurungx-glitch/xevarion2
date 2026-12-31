// XEVARION II — ホームの大きなレースの飾り（★ 2026-12-24 ご指定「有馬記念が近いので豪華な感じでホームに表示」）
// ・のぼり旗：画面の左に、金のふちの幕。縦書きのレース名・レースの日までの残り・当日は発走の時刻・終わったら勝ち馬。押すと MagiDerby のそのレース
// ・告知：馬券を買えるようになってはじめてホームをひらいたとき、MagiDerby のレース名の演出（apps/derby/js/md-intro.js）を1回だけ
// ・★ 2026-12-28 ご指定「GⅠ の旗と、はじめに流れる演出を、現在のまま今後も継続」→ 一覧にある GⅠ すべてで出す（前は有馬記念と東京大賞典だけだった）
//   レースの前の水曜 0:00 から、次の日の終わりまで。重なるときは、きょうのレース → 大きいほう（big）→ 日の近いほう
// ・★ 2026-12-30 ご依頼「今後 GⅡ の発売も」→ GⅡ の旗（銀のふち）。表は apps/derby/js/md-g2.js（GⅡ を出すときだけ読む）。GⅠ があるときは GⅠ が先・告知は GⅠ と GⅡ をそれぞれ週に1回まで
import * as store from '../core/store.js';
import * as chara from '../core/chara.js';
import { serverNow } from '../core/clock.js';
import { esc, loadCSS } from '../ui/dom.js';
import { onSign, index, SHORT } from './derby-sign.js';

store.define('gpSeen', { user: false, def: [] });   // 告知を見たレース（この端末）

const GP = {   // [幕の色（1つなら、下の2つの色は作る）, 英語, 2026年の回（md-intro.js の ED と同じ・天皇賞は1年に2回進む）]
  フェブラリーステークス: ['#2a62ae', 'FEBRUARY STAKES', 43], 高松宮記念: ['#7431a8', 'TAKAMATSUNOMIYA', 56], 大阪杯: ['#b8471c', 'OSAKA HAI', 70],
  桜花賞: ['#cf437c', 'OKA SHO', 86], 皐月賞: ['#2d8a42', 'SATSUKI SHO', 86], '天皇賞（春）': ['#5c2ca0', 'TENNO SHO SPRING', 173], NHKマイルカップ: ['#1b7da6', 'NHK MILE CUP', 31],
  ヴィクトリアマイル: ['#b43a70', 'VICTORIA MILE', 21], 優駿牝馬: ['#238a70', 'JAPANESE OAKS', 87], 東京優駿: ['#0f7040', 'JAPANESE DERBY', 93, 1], 安田記念: ['#23688a', 'YASUDA KINEN', 76],
  宝塚記念: ['#b3661c', 'TAKARAZUKA KINEN', 67], スプリンターズステークス: ['#c03a2c', 'SPRINTERS STAKES', 60], 秋華賞: ['#b24d1e', 'SHUKA SHO', 31], 菊花賞: ['#a2751a', 'KIKUKA SHO', 87],
  '天皇賞（秋）': ['#5c2ca0', 'TENNO SHO AUTUMN', 174], エリザベス女王杯: ['#8c2c8a', 'QUEEN ELIZABETH II', 51], マイルチャンピオンシップ: ['#a63f2c', 'MILE CHAMPIONSHIP', 43],
  ジャパンカップ: ['#1d419e', 'JAPAN CUP', 46, 1], チャンピオンズカップ: ['#8c5e1e', 'CHAMPIONS CUP', 27], 阪神ジュベナイルフィリーズ: ['#c44a7e', 'HANSHIN JUVENILE', 78],
  朝日杯フューチュリティステークス: ['#2a5db4', 'ASAHI HAI FUTURITY', 78], ホープフルステークス: ['#1c7d9e', 'HOPEFUL STAKES', 43],
  有馬記念: [['#a3122f', '#6b0619', '#2c020b'], 'THE GRAND PRIX', 71, 1], 東京大賞典: [['#1f3a9a', '#101f63', '#050a2b'], 'TOKYO DAISHOTEN', 72],
};
const G2 = (r) => (r.gr === 'G2' ? globalThis.MD_G2?.[r.nm] : null);
/** GⅡ の表を読む（GⅡ のときだけ・1回） */
const table = (r) => (r?.gr === 'G2' && !globalThis.MD_G2 ? import('../apps/derby/js/md-g2.js').catch(() => {}) : null);
/** そのレースの飾り → { c（幕の色3つ）, en, no（第◯回・わからなければ 0）, big, cell（たて書きのマス。英字は1マスに） }。表に無いレースは MagiDerby の緑で、回と英語は出さない */
function look(r) {
  const g = G2(r), [c, en, no, big] = g ? [g[3], g[1], g[2]] : GP[r.nm] || ['#0f6b45', '', 0], dark = (k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  return { c: Array.isArray(c) ? c : [c, dark(.62), dark(.26)], en, big: big || 0, cell: (r.sn || SHORT[r.nm] || r.nm).match(/[A-Z]+|./gu).slice(0, 9), no: no ? no + (r.date.slice(0, 4) - 2026) * (/^天皇賞/.test(r.nm) ? 2 : 1) : 0 };
}
const JST = 9 * 36e5, DAY = 864e5;
const day0 = (date) => { const d = String(date).split('-').map(Number); return Date.UTC(d[0], d[1] - 1, d[2]) - JST; };
const wdOf = (date) => new Date(day0(date) + JST).getUTCDay();
const postAt = (r) => { const p = String(r.post || '15:40').split(':').map(Number); return day0(r.date) + (p[0] * 60 + p[1]) * 6e4; };

/** いま出すレース → { r, st:'soon'|'sale'|'today'|'run'|'done', left } か null */
export function pick(idx, t) {
  const now = onSale(idx, t);
  // きょうの GⅠ → きょうの GⅡ（結果が出るまで）→ これからのレース（GⅠ → 大きいほう → 日の近いほう）→ 結果の出たきょうの GⅡ → きのうのレース（GⅠ が先）
  const rank = (x) => { const g = x.gr ? 1 : 0; return t >= day0(x.date) ? (!g ? 0 : x.st === 'result' ? 9 : 1) : 2 + g * 2 + (look(x).big ? 0 : 1); };
  const r = now.sort((a, b) => rank(a) - rank(b))[0] || graded(idx).filter((x) => t >= day0(x.date) + DAY && t < day0(x.date) + 2 * DAY).sort((a, b) => (b.gr ? 1 : 0) - (a.gr ? 1 : 0)).pop();
  return r ? stateOf(r, t) : null;
}
/** GⅠ と GⅡ を日付の順に（注目馬の新馬戦などは入れない） */
const graded = (idx) => ['races', 'g2', 'old'].flatMap((k) => (idx && idx[k]) || []).filter((r) => r && r.nm && r.date && (!r.gr || r.gr === 'G2')).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
/** レースの前の水曜 0:00 から、レースの日の終わりまでのレース */
const onSale = (idx, t) => graded(idx).filter((r) => { const wd = wdOf(r.date); return t >= day0(r.date) - (((wd - 3 + 7) % 7) || 7) * DAY && t < day0(r.date) + DAY; });
function stateOf(r, t) {
  const left = Math.round((day0(r.date) - Math.floor((t + JST) / DAY) * DAY + JST) / DAY);
  const can = r.rid && (r.st === 'entry' || r.st === 'draw');
  const st = r.st === 'result' && r.win ? 'done' : t >= postAt(r) ? 'run' : t >= postAt(r) - 12e4 ? 'close' : !can ? 'soon' : left <= 0 ? 'today' : 'sale';
  return { r, st, left, close: postAt(r) - 12e4 };
}

function font(r) {   // 縦書きの金の字（明朝）。使う字だけ読む。読めないときは端末の明朝
  const g2 = r.gr === 'G2', id = g2 ? 'gp-font2' : 'gp-font';
  if (document.getElementById(id)) return;
  const l = document.createElement('link'), names = g2 ? Object.entries(globalThis.MD_G2 || { [r.nm]: [] }).map(([k, v]) => k + (v[0] || '')) : Object.keys(GP).map((k) => SHORT[k] || k);
  l.id = id; l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Shippori+Mincho+B1:wght@800&display=swap&text=' + encodeURIComponent([...new Set(names.join('') + '第回0123456789GI')].join(''));
  document.head.appendChild(l);
}

export function mountGp(hud, { go }) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'gp';
  el.hidden = true;
  hud.appendChild(el);
  let sig = '', now = null, dead = false, tab = 0;   // tab＝GⅡ の表：0 まだ・1 読んでいる・2 読みおわった（読めなくても）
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
    if (p.r.gr === 'G2' && !globalThis.MD_G2 && tab < 2) { if (!tab) { tab = 1; table(p.r).then(() => { tab = 2; if (!dead) paint(); }); } return; }   // 表が読めなくても、旗は出す（色と回だけ、ふつうのもの）
    const { r, st, left } = p, g = look(r), d = r.date.split('-').map(Number), g2 = r.gr === 'G2';
    const s = [r.nm, st, left, r.win && r.win.nm, r.post].join();
    if (s === sig) return;
    sig = s;
    font(r);
    el.classList.toggle('g2', g2);
    loadCSS('portal/gp.css').then(() => { if (!dead && now) show(true); });
    ['--g1', '--g2', '--g3'].forEach((k, i) => el.style.setProperty(k, g.c[i]));
    el.style.setProperty('--n', Math.max(3, g.cell.length));
    el.style.setProperty('--m', Math.max(3, g.cell.reduce((s, c) => s + (/[A-Z]/.test(c) ? c.length * .8 : 1), 0)));   // 小さな画面の横書き（英字は1マスに2字入る）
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
        <span class="gp-em"><svg viewBox="0 0 64 44" aria-hidden="true"><defs><linearGradient id="gpG" x1="0" y1="0" x2="1" y2="1">${(g2 ? ['#fff', '#d3dcee', '#76829d', '#eef2fb'] : ['#fffbe6', '#ffd86b', '#b87d0c', '#ffe9a8']).map((x, i) => `<stop offset="${[0, .35, .6, 1][i]}" stop-color="${x}"/>`).join('')}</linearGradient></defs>
          <path d="M14 15 21 6l6 8 5-12 5 12 6-8 7 9-3 11H17Z" fill="url(#gpG)"/><circle cx="32" cy="2.6" r="2.4" fill="#fff6cf"/><circle cx="21" cy="6" r="2" fill="#fff6cf"/><circle cx="43" cy="6" r="2" fill="#fff6cf"/>
          <path d="M9 18c-5 8-2 18 8 23M55 18c5 8 2 18-8 23" fill="none" stroke="url(#gpG)" stroke-width="2"/><path d="M8 21c-5 0-6-4-6-6 4 0 6 2 6 6ZM7 28c-5 1-7-2-7-4 4-1 6 1 7 4ZM10 35c-5 2-8 0-9-2 4-2 7-1 9 2ZM56 21c5 0 6-4 6-6-4 0-6 2-6 6ZM57 28c5 1 7-2 7-4-4-1-6 1-7 4ZM54 35c5 2 8 0 9-2-4-2-7-1-9 2Z" fill="url(#gpG)"/>
          <text x="32" y="41" text-anchor="middle" fill="url(#gpG)" font-size="15" font-weight="800">${g2 ? 'GII' : 'GI'}</text></svg></span>
        ${g.no > 0 ? `<small class="gp-no">第${g.no}回</small>` : ''}
        <b class="gp-nm">${g.cell.map((c, i) => `<i${/[A-Z]/.test(c) ? ` class="az" style="--l:${c.length};` : /[ァ-ヶー・]/.test(c) ? ' class="kn" style="' : ' style="'}--i:${i}">${esc(c)}</i>`).join('')}</b>
        ${g.en ? `<small class="gp-en"${g.en.length > 14 ? ' style="letter-spacing:.01em"' : ''}>${g.en}</small>` : ''}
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
      // まだ見せていないレース（GⅠ が先）。★ 2026-12-30 GⅡ は、同じ週のものは1つだけ見せて、ほかも見たことにする（つづけて何回も出さない）
      const T0 = serverNow(), keyOf = (r) => r.nm + r.date.slice(0, 4), seen = store.get('gpSeen') || [];
      const list = onSale(index(), T0).map((r) => stateOf(r, T0)).filter((p) => (p.st === 'sale' || p.st === 'today') && !seen.includes(keyOf(p.r))).sort((a, b) => (a.r.gr ? 1 : 0) - (b.r.gr ? 1 : 0));
      const p = list[0];
      if (dead || !p || document.querySelector('.x-sheet, dialog[open]')) return;
      await table(p.r);
      font(p.r);
      if (!window.MD_INTRO) {
        await new Promise((ok, ng) => { const s = document.createElement('script'); s.src = 'apps/derby/js/md-intro.js?v=7'; s.onload = ok; s.onerror = ng; document.head.appendChild(s); }).catch(() => {});
      }
      if (dead || !window.MD_INTRO) return;
      await Promise.race([window.MD_INTRO.warm(p.r), new Promise((r) => setTimeout(r, 6000))]);   // 3D の用意（できなければ、いままでの演出になる）
      if (dead) return;
      store.set('gpSeen', [...seen.slice(-12), ...(p.r.gr ? list.filter((x) => x.r.gr) : [p]).map((x) => keyOf(x.r))]);
      await window.MD_INTRO.play(p.r, null, { sale: { close: p.close }, onGo: () => go('app/derby/' + p.r.rid) });
      setTimeout(() => { if (!window.MD_INTRO.isOpen()) window.MD_INTRO.drop(); }, 2500);   // もう使わないので手ばなす
    },
  };
}

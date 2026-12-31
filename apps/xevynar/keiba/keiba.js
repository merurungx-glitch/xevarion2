// XEVYNAR — 競馬予想の画面（★ 2026-12-31）
// ・左（スマホでは1枚目）＝レースの一覧と「これまでの成績」・右（スマホでは上に重ねる）＝そのレースの予想
// ・計算は engine.js・理由の文は why.js・買い目は bets.js。レースのデータは MagiDerby と同じ読みかた（../derby/js/md-data.js・md-net.js）＝控えもいっしょに使う
import { X, $, $$, esc, num, pct, pctT, ic, WIDE, still, page, toast, ask } from '../js/ui.js';
import * as E from './engine.js';
import { reasons, GROUP_JA, styleNm } from './why.js';
import { plans, toDerby, hasDraft } from './bets.js';

const D = window.MD_DATA, N = window.MD_NET, now = () => X.now();
let M = null, idx = null, booting = null;
const boot = () => (booting ||= Promise.all([E.loadModel(), N.index().catch(() => N.peekIndex())]).then(([m, i]) => { M = m; idx = i; if (!i) throw new Error('index'); }).catch((e) => { booting = null; throw e; }));

// ══ 言葉と小さな部品 ══
const short = (r) => D.shortName(r.nm), gradeOf = (r) => N.grade(r);
const grade = (r) => `<i class="gr ${/^G[123]$/.test(gradeOf(r)) ? gradeOf(r).toLowerCase() : ''}">${esc(N.gradeJa(r))}</i>`;
const course = (r) => `${r.place} ${r.surf === 'ダ' ? 'ダート' : r.surf}${r.dist}m`;
const GOING = ['良', '稍重', '重', '不良'], GI = { 良: 0, 稍: 1, 重: 2, 不: 3 };
const ST = { sched: '出走馬の発表まち', entry: '枠順の発表まち', pre: '発売前', gap: '発売前', sale: '発売中', closed: '締切', run: 'いま走っています', wait: '結果まち', final: '確定' };
const chip = (x) => (x.no ? `<i class="no w${x.e.waku || 0}">${x.no}</i>` : '');   // 枠順の発表前は、番号が無い
const MK = { '◎': '<circle cx="12" cy="12" r="9.200"/><circle cx="12" cy="12" r="3.900"/>', '○': '<circle cx="12" cy="12" r="8.600"/>', '▲': '<path class="f" d="M12 4 20.800 19.500H3.200z"/>', '△': '<path d="M12 4.500 20.500 19.200h-17z"/>', '☆': '<path d="m12 3.300 2.700 5.600 6.100.8-4.500 4.200 1.200 6.100-5.500-3-5.500 3 1.200-6.100-4.500-4.200 6.100-.8z"/>' };
const mark = (m) => (m ? `<i class="mk m${'◎○▲△☆'.indexOf(m)}" role="img" aria-label="${m}"><svg viewBox="0 0 24 24" aria-hidden="true">${MK[m]}</svg></i>` : '<i class="mk"></i>');

// ══ レースを読んで、予想する ══
const memo = new Map();
async function read(row, force) {
  const race = await N.race(row.rid, row.st === 'result', force), od = race.odds && race.odds.kind !== 'yoso' && race.odds.win;
  const ex = od ? await N.odds(row.rid, force).catch(() => null) : null;
  const d = { row, race, ex }; memo.set(row.rid, d); return d;
}
/** blind＝オッズを見ない・going＝馬場を変えて見る */
const think = (d, o = {}) => E.predict(M, o.blind ? { ...d.race, odds: null } : d.race, { cls: E.classOf(d.row), odds: o.blind ? null : d.ex, going: o.going });
const posOf = (race) => Object.fromEntries(((race.result && race.result.rows) || []).map((r) => [r.hid, N.posNum(r.pos)]));

// ══ 答え合わせの控え（一覧の「◎は1着」）：同じ計算をくり返さないように、この端末に残す ══
const RK = 'x2a.xevynar.rec';
const recs = () => { try { const o = JSON.parse(localStorage.getItem(RK) || '{}'); return o.v === M.at + '/' + M.v ? o.r : {}; } catch { return {}; } };
function recPut(rid, v) { const r = recs(); r[rid] = v; const k = Object.keys(r).slice(-80); try { localStorage.setItem(RK, JSON.stringify({ v: M.at + '/' + M.v, r: Object.fromEntries(k.map((a) => [a, r[a]])) })); } catch {} }
async function answer(row) {
  const c = recs()[row.rid];
  if (c) return c;
  const d = memo.get(row.rid) || await read(row), o = think(d), pos = posOf(d.race);
  if (!o || !d.race.result || N.partial(d.race)) return null;
  const v = [o.list[0].nm, pos[o.list[0].hid] || 99, o.list.filter((x) => x.mark && pos[x.hid] <= 3).length];
  recPut(row.rid, v);
  return v;
}

// ══ 一覧 ══
const rows = () => N.allRaces(idx).filter((r) => r && r.nm && r.date);
function groups() {
  const t = now(), L = rows().sort((a, b) => N.postAt(a) - N.postAt(b)), st = (r) => N.status(r, t);
  return {
    soon: L.filter((r) => r.rid && !['final', 'sched'].includes(st(r)) && t - N.postAt(r) < 3 * 864e5),
    wait: L.filter((r) => st(r) === 'sched' && N.postAt(r) > t),
    done: L.filter((r) => r.rid && st(r) === 'final').reverse(),
  };
}
const when = (r) => `${N.dateStr(r.date)}${r.post ? ' ' + r.post : ''}`;
const top3 = (o) => o.list.slice(0, 3).map((x) => `<span class="t3">${mark(x.mark)}${chip(x)}<b>${esc(x.nm)}</b><em>${pct(x.p)}</em></span>`).join('');
const SKEL = '<span class="t3 sk"></span><span class="t3 sk"></span><span class="t3 sk"></span>';
const raceCard = (r, on) => {
  const s = N.status(r, now());
  return `<button type="button" class="rc${on ? ' on' : ''}" data-rid="${r.rid}"><span class="rc-h">${grade(r)}<b>${esc(short(r))}</b><em class="st ${s}">${ST[s]}</em></span><span class="rc-m">${when(r)}　${esc(course(r))}${r.n ? `　${r.n}頭` : ''}</span><span class="rc-p" data-p="${r.rid}">${SKEL}</span></button>`;
};
/** 札の中の「◎○▲」を、読めたものから入れる */
function fill(root, L) {
  for (const r of L) (memo.has(r.rid) ? Promise.resolve(memo.get(r.rid)) : read(r)).then((d) => think(d)).then((o) => { for (const e of $$(`[data-p="${r.rid}"]`, root)) e.innerHTML = o ? top3(o) : '<span class="no">出走馬がそろうと、予想が出ます</span>'; }).catch(() => { for (const e of $$(`[data-p="${r.rid}"]`, root)) e.innerHTML = '<span class="no">いまは読めません</span>'; });
}

/** 入口の札（main.js の .fc-b） */
export async function card(el) {
  await boot();
  const { soon, wait, done } = groups(), L = soon.slice(0, 2), w = wait[0];
  el.innerHTML = (L.length ? L.map((r) => raceCard(r)).join('') : `<p class="fc-n">${w ? `つぎは ${N.dateStr(w.date)} の<b>${esc(short(w))}</b>。出走馬が決まると、予想が出ます。` : 'つぎのレースの日程が決まると、ここに出ます。'}</p>${done[0] ? doneRow(done[0]) : ''}`) + '<button type="button" class="bt on wide" data-all>競馬予想をひらく</button>';
  el.onclick = (e) => { const b = e.target.closest('[data-rid], [data-all]'); if (b) open(b.dataset.rid ? [b.dataset.rid] : []); };
  fill(el, L);
  if (!L.length && done[0]) fillDone(el, [done[0]]);
}

const doneRow = (r, on) => `<button type="button" class="dn-r${on ? ' on' : ''}" data-rid="${r.rid}"><span>${N.dateStr(r.date, false)}</span><span>${grade(r)}<b>${esc(short(r))}</b></span><span data-a="${r.rid}"></span></button>`;
const ansT = (v) => (!v ? '' : `<em class="${v[1] === 1 ? 'hit' : v[1] <= 3 ? 'near' : ''}">◎${v[1] > 90 ? '着外' : v[1] + '着'}${v[1] === 1 ? ic('check') : ''}</em>`);
async function fillDone(root, L) { for (const r of L) { const v = await answer(r).catch(() => null); for (const e of $$(`[data-a="${r.rid}"]`, root)) e.innerHTML = ansT(v); } }

// ══ 画面 ══
let P = null;   // いまひらいている画面 { pg, el, side, main, rid, S, from }
export async function open(param = []) {
  await boot();
  if (P) return;
  const rid = /^\d{12}$/.test(param[0] || '') ? param[0] : param[0] === 'rec' ? 'rec' : '', from = param[1] === 'derby' ? 'derby' : '';
  const pg = page('kb', (el) => {
    el.innerHTML = `<div class="kb-s"><header class="tp"><button type="button" class="rb" data-a="back" aria-label="もどる">${ic('back')}</button><h1>競馬予想</h1></header><div class="scr"><div class="kb-l"></div></div></div><div class="kb-m" hidden></div>`;
  }, () => { clearInterval(P.t); WIDE.removeEventListener('change', P.fit); removeEventListener('resize', P.size); P = null; if (from) X.go('app/derby/' + rid + '/ai'); });   // MagiDerby の「予想」から来たときは、そこへもどる
  const el = pg.el;
  P = { pg, el, side: $('.kb-l', el), main: $('.kb-m', el), rid: '', S: null, from, sub: null, more: 6 };
  P.fit = () => { if (WIDE.matches && !P.rid) first(); };
  P.size = () => { if (P.rid === 'rec') calib(); };
  WIDE.addEventListener('change', P.fit); addEventListener('resize', P.size);
  el.addEventListener('click', onClick);
  list();
  if (rid) show(rid); else if (WIDE.matches) first();
  P.t = setInterval(tick, 60000);
}
const first = () => { const { soon, done } = groups(), r = soon[0] || done[0]; show(r ? r.rid : 'rec'); };

function list() {
  const { soon, wait, done } = groups(), on = (r) => r.rid && r.rid === P.rid;
  const w = wait.slice(0, 5), d = done.slice(0, P.more);
  P.side.innerHTML = (soon.length ? `<h2>これからのレース</h2>${soon.map((r) => raceCard(r, on(r))).join('')}` : '')
    + (w.length ? `<h2>出走馬の発表まち</h2><div class="wt">${w.map((r) => `<div><span>${N.dateStr(r.date)}</span><span>${grade(r)}<b>${esc(short(r))}</b></span><small>${esc(course(r))}</small></div>`).join('')}</div><p class="sm">出走馬が決まると、予想が出ます。</p>` : '')
    + (d.length ? `<h2>答え合わせ</h2><div class="dns">${d.map((r) => doneRow(r, on(r))).join('')}</div>${done.length > d.length ? '<button type="button" class="bt wide" data-a="more">もっと見る</button>' : ''}${d.some(seen) ? `<p class="sm">${ymd(M.at)}までのレースは、学習にも使った記録です。はじめて見るレースでの成績は「どのくらい当たる？」にあります。</p>` : ''}` : '')
    + `<button type="button" class="rcd${P.rid === 'rec' ? ' on' : ''}" data-a="rec">${ic('chart')}<span><b>どのくらい当たる？</b><small>${num(M.bench.fin.all.ai.n)}レースで試した成績</small></span>${ic('go')}</button>`;
  fill(P.side, soon); fillDone(P.side, d);
}

const seen = (r) => r.date <= M.at, ymd = (s) => s.split('-').map(Number).join('/');   // 学習に使った日まで（答え合わせは参考）
const rowOf = (rid) => rows().find((r) => r.rid === rid);
/** レース（または 'rec'＝成績）を右に出す。スマホでは、上に重ねる */
async function show(rid) {
  if (rid === P.rid) return;
  P.rid = rid;
  $$('[data-rid]', P.side).forEach((b) => b.classList.toggle('on', b.dataset.rid === rid));
  $('.rcd', P.side)?.classList.toggle('on', rid === 'rec');
  const row = rid === 'rec' ? null : rowOf(rid);
  P.main.hidden = false;
  if (!WIDE.matches && !P.sub) {
    void P.main.offsetWidth;
    P.main.classList.add('on');
    const back = P.from;
    const { layer } = await import('../js/ui.js');
    P.sub = layer(() => { P.sub = null; if (back) { X.go('app/derby/' + rid + '/ai'); return; } if (!P) return; P.main.classList.remove('on'); P.rid = ''; $$('.on[data-rid], .rcd.on', P.side).forEach((b) => b.classList.remove('on')); setTimeout(() => { if (P && !P.rid) P.main.hidden = true; }, still() ? 0 : 300); });
  }
  const title = rid === 'rec' ? 'どのくらい当たる？' : row ? short(row) : '';
  P.main.innerHTML = `<header class="tp"><button type="button" class="rb" data-a="sub" aria-label="もどる">${ic('back')}</button><h1>${esc(title)}</h1></header><div class="scr"><div class="kb-r"><i class="wait"></i></div></div>`;
  const box = $('.kb-r', P.main);
  if (rid === 'rec') { box.innerHTML = recHTML(); calib(); return; }
  if (!row) { box.innerHTML = '<p class="no">このレースは、まだ予想できません。</p>'; return; }
  P.S = { rid, row, tab: 'list', blind: false, going: null, open: new Set(), sort: 'p', sim: null, d: null };
  try { P.S.d = await read(row); } catch (e) { if (P && P.rid === rid) box.innerHTML = '<p class="no">レースの記録を読めませんでした。電波のよいところで、もう一度ためしてください。</p><button type="button" class="bt" data-a="again">もう一度読む</button>'; return; }
  if (!P || P.rid !== rid) return;
  const o = think(P.S.d);
  if (o && WIDE.matches) P.S.open.add(o.list[0].hid);
  race();
}

/** 1分ごと：一覧と、ひらいているレースを読みなおす（変わったときだけ描く） */
async function tick() {
  if (document.hidden || !P) return;
  const a = await N.index(true).catch(() => null), s0 = N.sig(idx);
  if (!P) return;
  if (a) idx = a;
  if (N.sig(idx) !== s0) { memo.clear(); list(); }
  const S = P.S;
  if (P.rid === 'rec' || !S || !S.d || S.rid !== P.rid || S.row.st === 'result') return;
  const upd = S.d.race.upd, at = S.d.race.odds && S.d.race.odds.at, row = rowOf(S.rid) || S.row;
  const d = await read(row, true).catch(() => null);
  if (!d || !P || P.S !== S || (d.race.upd === upd && (d.race.odds && d.race.odds.at) === at)) return;
  S.row = row; S.d = d; S.sim = null; race(); fill(P.side, [row]);
}

// ══ レースの画面 ══
const TABS = [['list', '予想'], ['cmp', 'くらべる'], ['flow', '展開'], ['bet', '買い目']];
function race() {
  const S = P.S, { race: R, row } = S.d, s = N.status(row, now()), box = $('.kb-r', P.main), O = think(S.d);
  S.O = O;
  if (!O) { box.innerHTML = hero(row, R, s) + '<p class="no">出走馬がそろうと、予想が出ます。</p>'; return; }
  box.innerHTML = hero(row, R, s) + (R.result ? answerHTML(O, R, seen(row)) : '')
    + `<div class="tabs" role="tablist">${TABS.map(([k, t]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${S.tab === k}">${t}</button>`).join('')}</div><div class="tb"></div>
    <button type="button" class="bt wide" data-a="derby">MagiDerby でこのレースを見る${ic('go')}</button>
    <p class="note">XEVA で遊ぶための予想です。かならず当たるものではありません。本物の馬券を買うときの根拠にはしないでください。</p>`;
  tab();
}
const hero = (row, R, s) => `<div class="hero"><p>${grade(row)}<em class="st ${s}">${ST[s]}</em></p><h2>${esc(row.nm)}</h2><p class="hero-m">${when(row)} 発走<br>${esc(course(row))}・${(R.entries || []).filter((e) => !e.cx).length}頭${R.going ? `・馬場 ${esc(N.going(R.going))}` : ''}</p></div>`;

function answerHTML(O, R, known) {
  const L = R.result.rows.filter((r) => N.posNum(r.pos) <= 3), by = Object.fromEntries(O.list.map((x) => [x.hid, x])), a = N.posNum((R.result.rows.find((r) => r.hid === O.list[0].hid) || {}).pos), k = L.filter((r) => by[r.hid] && by[r.hid].mark).length;
  return `<section class="ans"><h3>${a === 1 ? '◎が勝ちました' : a <= 3 ? `◎は${a}着でした` : a > 90 ? '◎は完走できませんでした' : `◎は${a}着でした`}</h3><ol>${L.map((r) => { const x = by[r.hid]; return `<li><em>${N.posNum(r.pos)}着</em>${x ? mark(x.mark || '') + chip(x) : '<i></i><i></i>'}<span><b>${esc(r.nm)}</b><small>${r.pop}番人気${x ? `・勝つ割合の予想 ${pctT(x.p)}` : ''}</small></span></li>`; }).join('')}</ol><p>3着までの${L.length}頭のうち、印をつけていた馬は${k}頭でした。${known ? '（このレースの記録は、学習にも使っています）' : ''}</p></section>`;
}

function tab() {
  const S = P.S, el = $('.tb', P.main);
  $$('.tabs [data-tab]', P.main).forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === S.tab));
  el.innerHTML = { list: listTab, cmp: cmpTab, flow: flowTab, bet: betTab }[S.tab]();
}

// ── 予想 ──
function kindT(O, R) {
  const at = /(\d+:\d+)(:\d+)?$/.exec((R.odds && R.odds.at) || '');
  return { none: 'まだオッズが出ていないので、成績の記録だけで予想しています。', yoso: 'いまは予想オッズなので、みんなの予想は半分だけ入れています。', win: 0, all: 0 }[O.kind] || (R.result || R.odds.kind === 'result' || /^(closed|run|wait|final)$/.test(N.status(P.S.row, now())) ? '締切のときの売れ方と、成績の記録を合わせた予想です。' : `いまの売れ方${at ? `（${at[1]}）` : ''}と、成績の記録を合わせた予想です。`);
}
function listTab() {
  const S = P.S, R = S.d.race, has = S.O.kind !== 'none', blind = S.blind || !has, base = think(S.d, { blind }), O = S.going != null && blind ? think(S.d, { blind, going: S.going }) : base;
  S.V = O;
  const mx = Math.max(...O.list.map((x) => x.p)), g0 = base.race.g, was = Object.fromEntries(base.list.map((x) => [x.hid, x.p])), L = S.sort === 'no' ? [...O.list].sort((a, b) => (a.no || 99) - (b.no || 99)) : O.list;
  return `${has ? `<div class="seg"><button type="button" data-blind="" aria-pressed="${!S.blind}">みんなの予想も入れる</button><button type="button" data-blind="1" aria-pressed="${S.blind}">記録だけで見る</button></div>` : ''}
    <p class="lead">${blind ? (has ? 'オッズを見ないで、成績の記録だけで予想しています。' : kindT(S.O, R)) : kindT(S.O, R)}</p>
    ${blind ? `<div class="gsel"><span>馬場を変えてみる</span><div>${GOING.map((t, i) => `<button type="button" data-going="${i}" aria-pressed="${(S.going ?? g0) === i}">${t}${i === g0 && R.going ? '<small>発表</small>' : ''}</button>`).join('')}</div></div>` : ''}
    <div class="hl-h"><span>馬を押すと、理由が見られます</span><button type="button" data-a="sort">${S.sort === 'no' ? '馬番の順' : '予想の順'}${ic('down')}</button></div>
    <div class="hl">${L.map((x) => horse(x, mx, S.going != null && S.going !== g0 && blind ? x.p - was[x.hid] : 0)).join('')}</div>
    <p class="lgd"><span>${mark('◎')}いちばん勝ちそう</span><span>${mark('○')}2番手</span><span>${mark('▲')}3番手</span><span>${mark('△')}4・5番手</span>${blind ? '' : `<span>${mark('☆')}人気のわりに記録が良い馬（当たりやすい印ではありません）</span>`}</p>`;
}
const horse = (x, mx, df) => {
  const S = P.S, on = S.open.has(x.hid), q = x.r.P[0], d = Math.round(df * 100);
  return `<div class="hr${x.no ? '' : ' nn'}${on ? ' on' : ''}${x.rk === 1 ? ' top' : ''}" data-h="${x.hid}"><button type="button" class="hr-b" data-a="horse" aria-expanded="${on}">${mark(x.mark)}${chip(x)}<span class="hr-n"><b>${esc(x.nm)}</b><i class="br"><u style="width:${Math.max(1.5, x.p / mx * 100).toFixed(1)}%"></u></i><small>${[x.pop ? `${x.pop}番人気 ${x.odds}倍` : '', q ? `前走${q.pos}着` : ''].filter(Boolean).join('・')}${x.e.j ? `<span class="jk">・${esc(x.e.j)}</span>` : ''}</small></span><span class="hr-p"><b>${pct(x.p)}</b><small>${d ? `<em class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</em>` : `3着まで ${pctT(x.p3)}`}</small></span></button>${on ? detail(x) : ''}</div>`;
};
/** 1頭の理由：文・合わせかた・どこで差がついたか */
function detail(x) {
  const R = P.S.V.race, w = reasons(x, R), li = (L, c) => L.map((t) => `<li class="${c}">${esc(t)}</li>`).join(''), G = Object.keys(GROUP_JA).filter((k) => k !== 'wet' || R.g), mx = Math.max(0.6, ...P.S.V.list.flatMap((y) => G.map((k) => Math.abs(y.parts[k] || 0))));
  return `<div class="hr-d"><div><ul class="why">${li(w.up, 'up')}${li(w.down, 'dn')}</ul>
    ${x.mk != null ? `<div class="mix"><span>記録だけ<b>${pct(x.ab)}</b></span><span>みんなの予想<b>${pct(x.mk)}</b></span><span>合わせて<b>${pct(x.p)}</b></span></div>` : ''}</div>
    <div><h4>どこで差がついたか</h4><div class="gb">${G.map((k) => { const v = x.parts[k] || 0, a = Math.min(100, Math.abs(v) / mx * 100); return `<span>${GROUP_JA[k]}</span><i><u class="${v < 0 ? 'dn' : 'up'}" style="width:${(a / 2).toFixed(1)}%"></u></i><em>${v >= 0 ? '+' : '−'}${Math.abs(v * 10).toFixed(1)}</em>`; }).join('')}</div><p class="sm">まん中がこのレースの平均です。右にのびるほど、勝つ割合を上げています。</p></div></div>`;
}

// ── くらべる ──
function cmpTab() {
  const O = P.S.O, L = O.list.filter((x) => x.mk != null);
  if (!L.length) return '<p class="no">オッズが出ると、みんなの予想とくらべられます。</p>';
  const mx = Math.ceil(Math.max(...L.map((x) => Math.max(x.mk, x.ab))) * 20) / 20, at = (p) => (p / mx * 100).toFixed(1) + '%', st = mx > 0.3 ? 0.1 : 0.05, tk = []; for (let t = 0; t <= mx + 1e-9; t += st) tk.push(t);
  const df = [...L].filter((x) => Math.max(x.ab, x.mk) >= 0.04).sort((a, b) => (b.ab - b.mk) - (a.ab - a.mk)), hi = df.filter((x) => x.ab - x.mk >= 0.02).slice(0, 2), lo = df.filter((x) => x.mk - x.ab >= 0.02).slice(-2).reverse();
  const say = (A, t) => (A.length ? `<li><small>${t}</small>${A.map((x) => `<span>${chip(x)}<b>${esc(x.nm)}</b>みんな ${pctT(x.mk)}・記録だけ ${pctT(x.ab)}</span>`).join('')}</li>` : '');
  return `<p class="lead">勝つ割合を、みんなの予想（馬券の売れ方）と、XEVYNAR が記録だけで出したもので、くらべています。</p>
    <div class="lg"><span><i class="d or"></i>みんなの予想</span><span><i class="d vi"></i>記録だけ</span></div>
    <div class="db"><div class="db-r db-a"><span class="db-v">みんな ／ 記録だけ</span><span class="db-t">${tk.map((t) => `<em style="left:${at(t)}">${Math.round(t * 100)}%</em>`).join('')}</span></div>
    ${[...L].sort((a, b) => b.mk - a.mk).map((x) => { const a = Math.min(x.mk, x.ab), b = Math.max(x.mk, x.ab); return `<div class="db-r"><span class="db-n">${chip(x)}<b>${esc(x.nm)}</b></span><span class="db-t">${tk.map((t) => `<s style="left:${at(t)}"></s>`).join('')}<i class="ln" style="left:${at(a)};width:${at(b - a)}"></i><i class="d or" style="left:${at(x.mk)}"></i><i class="d vi" style="left:${at(x.ab)}"></i></span><span class="db-v">${pct(x.mk)}<s>／</s>${pct(x.ab)}</span></div>`; }).join('')}</div>
    <ul class="cmp">${say(hi, '記録のほうが高い馬')}${say(lo, 'みんなのほうが高い馬')}</ul>
    <p class="sm">過去${num(M.bench.fin.all.ai.n)}レースで調べると、当たりやすさは「みんなの予想」のほうが上でした。差が大きい馬が、とくによく勝つわけではありません。</p>`;
}

// ── 展開 ──
function flowTab() {
  const O = P.S.O, L = [...O.list].sort((a, b) => a.st - b.st), lo = Math.min(...L.map((x) => x.st), 0.1), hi = Math.max(...L.map((x) => x.st), 0.75), lane = [], nf = O.nf;
  const W = Math.min(($('.kb-r', P.main).clientWidth || 360) - 36, 860), wd = L[0].no ? 34 : 66, step = wd / W * 100, ed = step / 2 + 1, put = L.map((x) => { const p = ed + (x.st - lo) / (hi - lo) * (100 - ed * 2); let k = 0; while (lane[k] != null && p - lane[k] < step) k++; lane[k] = p; return [x, p, k]; });
  const T = nf >= 4 ? ['ペースは速くなりそうです', '前に行きたい馬が多いので、前の馬は苦しくなりやすく、うしろの馬に少し向きます。'] : nf <= 1 ? ['ペースはゆっくりになりそうです', '前に行きたい馬が少ないので、前にいる馬がそのまま残りやすくなります。'] : ['ペースはふつうになりそうです', '前に行く馬も、うしろから行く馬も、大きな有利や不利はなさそうです。'];
  return `<p class="lead">いつもの位置どりから、レースのとちゅうの並びを予想しました。</p>
    <div class="fl${O.race.s ? ' dirt' : ''}"><div class="fl-d"><span>${ic('back')}進む向き</span></div><div class="fl-l" style="height:${lane.length * 32 + 6}px">${put.map(([x, p, k]) => `<span style="left:${p.toFixed(1)}%;top:${k * 32 + 3}px" title="${esc(x.nm)}">${chip(x) || `<i class="no w0 nt">${esc(x.nm.slice(0, 4))}</i>`}${x.mark ? mark(x.mark) : ''}</span>`).join('')}</div><div class="fl-x"><span>先頭</span><span>まん中</span><span>うしろ</span></div></div>
    <h3>${T[0]}</h3><p class="tx">${T[1]}${nf ? `前に行きたい馬は${nf}頭です（${L.slice(0, nf).map((x) => esc(x.nm)).join('・')}）。` : 'いつも先頭に立つような馬は、いません。'}</p>
    <h3>もし1万回走ったら</h3><p class="tx">この予想の割合で、仮のレースを1万回走らせて、着順を数えます。</p>
    <div class="sim">${P.S.sim ? simHTML(P.S.sim, 1) : `<button type="button" class="bt on wide" data-a="sim">${ic('dice')}1万回走らせる</button>`}</div>`;
}
const simHTML = (s, k) => {
  const L = P.S.O.list.map((x, i) => [x, s.cnt[i]]).sort((a, b) => b[1][0] - a[1][0]).slice(0, 8), mx = Math.max(1, ...L.map(([, c]) => c[0]));
  return `<div class="sm-l"><div class="sm-h"><span></span><span>1着になった回数</span><span>3着まで</span></div>${L.map(([x, c]) => `<div class="sm-r"><span>${chip(x)}<b>${esc(x.nm)}</b></span><i class="br"><u style="width:${(c[0] / mx * 100 * k).toFixed(1)}%"></u></i><b>${num(c[0] * k)}</b><small>${num((c[0] + c[1] + c[2]) * k)}</small></div>`).join('')}</div>
    <div class="sm-c"${k < 1 ? ' style="visibility:hidden"' : ''}><small>いちばん多かった 1〜3着の組</small>${s.tri.slice(0, 3).map((t) => `<p>${t.who.map((x) => `${chip(x)}<b>${esc(x.nm)}</b>`).join('')}<em>${num(t.p * s.n)}回</em></p>`).join('')}</div>`;
};
function runSim() {
  const S = P.S; S.sim = E.simulate(S.O.list, M.lam);
  const el = $('.sim', P.main), t0 = performance.now(), T = still() ? 1 : 1500;
  const step = () => { if (!P || P.S !== S || S.tab !== 'flow' || !el.isConnected) return; const k = Math.min(1, (performance.now() - t0) / T); el.innerHTML = simHTML(S.sim, 1 - (1 - k) ** 3); if (k < 1) requestAnimationFrame(step); };
  step();
}

// ── 買い目 ──
const WHAT = { place: '◎が3着までに入れば当たり', win: '◎が勝てば当たり', wide: '◎と相手の1頭が、どちらも3着までなら当たり', quin: '◎と相手の1頭が、1着と2着なら当たり', trio: '◎と相手の2頭が、3着までに入れば当たり', tri: '◎が勝って、2着と3着も相手の馬なら当たり' };
function betTab() {
  const S = P.S, { race: R, ex, row } = S.d, s = N.status(row, now()), L = S.L = plans(R, ex, S.O, M.lam), can = s === 'sale';
  const noOdd = R.odds && R.odds.kind !== 'yoso' && R.odds.win && !ex ? '倍率は、いま読みこめません' : '倍率は、オッズが出てから';   // オッズは出ているのに、組み合わせの控えが無い（圏外など）
  if (!L.length) return '<p class="no">出走馬がそろうと、買い目のヒントが出ます。</p>';
  return `<p class="lead">予想の印から作った買い方です。当たりやすい順にならべています。${can ? '' : ['closed', 'run', 'wait', 'final'].includes(s) ? 'このレースの発売は終わりました。' : `発売は ${N.dtStr(N.saleAt(row))} からです。`}</p>
    <div class="pl">${L.map((p, i) => `<article><header><i class="tk" style="--tc:${D.TC[p.type]}">${p.nm}</i><span>${p.pts}点</span><small>当たる割合</small><b>${pct(p.p)}</b></header><p class="pl-w">${WHAT[p.type]}</p><p class="pl-c">${p.C.slice(0, 2).map((c) => c.map((x) => `<span>${mark(x.mark === '☆' ? '△' : x.mark)}${x.no ? chip(x) : `<small>${esc(x.nm)}</small>`}</span>`).join('')).join(p.type === 'tri' ? '<s>→</s>' : '<s>−</s>')}${p.type === 'tri' ? '<small>（2着と3着）</small>' : ''}</p><p class="pl-o">${p.lo ? `当たると <b>${odd(p.lo)}${p.hi > p.lo ? '〜' + odd(p.hi) : ''}</b>倍` : noOdd}</p>${can ? `<button type="button" class="bt" data-a="bet" data-i="${i}">MagiDerby の買う画面へ</button>` : ''}</article>`).join('')}</div>
    <p class="sm">馬券は、買った分の 7〜8割がもどるように作られています。長く買いつづけると、予想を使っても XEVA は減っていきます。</p>`;
}
const odd = (o) => (o >= 1000 ? num(o) : Number(o).toFixed(1));
async function bet(p) {
  const S = P.S, R = S.d.race;
  if (hasDraft(R) && !(await ask('作りかけの買い目があります', 'MagiDerby でえらびかけの馬を、この買い目に入れかえますか？（かごに入れたものは残ります）', '入れかえる'))) return;
  if (!toDerby(R, p)) { toast('うまく渡せませんでした。もう一度ためしてください。'); return; }
  X.go('app/derby/' + S.rid + '/buy');
}

// ══ これまでの成績 ══
function recHTML() {
  const f = M.bench.fin, n = M.bench.none, a = f.all.ai, v = f.all.fav, w = n.all.ai, tr = (t, x, c = '') => `<tr class="${c}"><th scope="row">${t}</th><td>${x.win.toFixed(1)}%</td><td>${x.top3.toFixed(1)}%</td><td>${x.ret}%</td></tr>`;
  const ys = Object.keys(f).filter((k) => /^\d{4}$/.test(k)), mk = f.marks;
  return `<div class="rec"><section><h3>いまの実力は、1番人気と同じくらいです</h3>
    <p class="tx">${ys[0]}〜${ys[ys.length - 1]}年の重賞 ${num(a.n)}レースを、その前の年までの記録だけで予想させて、答え合わせをしました。</p>
    <table class="tbl"><thead><tr><th></th><th>勝った</th><th>3着まで</th><th>もどり</th></tr></thead><tbody>${tr('XEVYNAR の◎', a, 'me')}${tr('◎（記録だけ）', w)}${tr('1番人気の馬', v)}</tbody></table>
    <p class="sm">もどり＝単勝を毎回同じだけ買ったとき、もどってくる割合。100% より小さいので、買いつづけると減ります。</p></section>
    <section><h3>「何%」は、だいたいそのとおりになります</h3><p class="tx">横が XEVYNAR の言った割合、たてが本当に勝った割合です。線の上にあるほど正確です。</p><div class="cal"></div></section>
    <section><h3>印ごとの成績</h3><table class="tbl"><thead><tr><th></th><th>頭数</th><th>勝った</th><th>3着まで</th></tr></thead><tbody>${['◎', '○', '▲', '△', '☆'].filter((k) => mk[k]).map((k) => `<tr><th scope="row">${mark(k)}</th><td>${num(mk[k][0])}</td><td>${mk[k][1].toFixed(1)}%</td><td>${mk[k][2].toFixed(1)}%</td></tr>`).join('')}</tbody></table></section>
    <section><h3>年ごとの◎</h3><table class="tbl"><thead><tr><th></th><th>レース</th><th>◎が勝った</th><th>1番人気が勝った</th></tr></thead><tbody>${ys.map((y) => `<tr><th scope="row">${y}年</th><td>${f[y].ai.n}</td><td>${f[y].ai.win.toFixed(1)}%</td><td>${f[y].fav.win.toFixed(1)}%</td></tr>`).join('')}</tbody></table></section>
    <section><h3>どうやって予想しているの？</h3><ol class="how"><li><b>記録から、馬の力を計算します</b>近走の着順と着差、相手の強さ、タイム、競馬場や距離との相性、間かく、騎手、枠、斤量など、${E.FEATS.length}のことを見ます。どれをどれだけ大事にするかは、${M.n.from}〜${M.n.to}年の重賞 ${num(M.n.races)}レース・${num(M.n.horses)}頭・${num(M.n.runs)}走の記録から学びました。</li><li><b>みんなの予想を合わせます</b>馬券の売れ方には、たくさんの人の予想がつまっています。過去の答え合わせで、いちばん当たる割合で混ぜています。いまは、ほとんどが「みんなの予想」です。</li><li><b>着順の割合に直します</b>勝つ割合だけでなく、3着までに入る割合も出します。</li></ol>
    <p class="sm">地方競馬や海外のレースは、答え合わせをしていないので、当たりやすさは分かりません。レースの記録は、MagiDerby と同じものを使っています。</p></section></div>`;
}
/** 言った割合と、本当に勝った割合の図（点を押すと数字） */
function calib() {
  const el = $('.cal', P.main); if (!el) return;
  const L = M.bench.fin.cal, W = Math.min(el.clientWidth || 320, 520), H = Math.round(W * 0.66), l = 40, r = 14, t = 12, b = 34, mx = 50, x = (v) => l + v / mx * (W - l - r), y = (v) => H - b - v / mx * (H - t - b), tk = [0, 10, 20, 30, 40, 50];
  el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="言った割合と、本当に勝った割合">${tk.map((v) => `<line class="g" x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}"/><text class="a" x="${l - 8}" y="${y(v) + 4}" text-anchor="end">${v}%</text><text class="a" x="${x(v)}" y="${H - b + 18}" text-anchor="middle">${v}%</text>`).join('')}<line class="rf" x1="${x(0)}" y1="${y(0)}" x2="${x(mx)}" y2="${y(mx)}"/><polyline class="ln" points="${L.map((c) => `${x(c[0]).toFixed(1)},${y(c[1]).toFixed(1)}`).join(' ')}"/>${L.map((c, i) => `<circle class="pt" cx="${x(c[0]).toFixed(1)}" cy="${y(c[1]).toFixed(1)}" r="5"/><circle class="hit" data-c="${i}" cx="${x(c[0]).toFixed(1)}" cy="${y(c[1]).toFixed(1)}" r="18" tabindex="0" role="button" aria-label="${c[0]}%と言った${c[2]}頭のうち、勝ったのは${c[1]}%"/>`).join('')}</svg><p class="cal-t">点を押すと、数字が出ます。</p>`;
  const say = (e) => { const c = L[e.target.dataset?.c]; if (c) $('.cal-t', el).innerHTML = `<b>${c[0]}%</b>くらいと言った ${num(c[2])}頭のうち、本当に勝ったのは <b>${c[1]}%</b>`; };
  for (const k of ['pointerover', 'click', 'focusin']) el.firstChild.addEventListener(k, say);
}

// ══ 押したとき ══
function onClick(e) {
  const b = e.target.closest('button, [data-rid]');
  if (!b || !P) return;
  const S = P.S, a = b.dataset.a;
  if (b.dataset.rid) { show(b.dataset.rid); return; }
  if (a === 'back') P.pg.close();
  else if (a === 'sub') back();
  else if (a === 'more') { P.more += 12; list(); }
  else if (a === 'rec') show('rec');
  else if (a === 'again') { const r = P.rid; P.rid = ''; show(r); }
  else if (a === 'derby') X.go('app/derby/' + S.rid);
  else if (b.dataset.tab) {
    S.tab = b.dataset.tab; tab();
    const over = $('.tb', P.main).getBoundingClientRect().top - $('.tabs', P.main).getBoundingClientRect().bottom - 14;   // 下まで見てからタブを変えたときは、そのタブのはじめから見せる（14＝タブの下のすきま）
    if (over < 0) $('.scr', P.main).scrollTop += over;
  }
  else if (b.dataset.blind != null) { S.blind = !!b.dataset.blind; S.going = null; tab(); }
  else if (b.dataset.going) { const g = Number(b.dataset.going); S.going = g === (GI[String(S.d.race.going || '良')[0]] || 0) ? null : g; tab(); }
  else if (a === 'sort') { S.sort = S.sort === 'no' ? 'p' : 'no'; tab(); }
  else if (a === 'horse') { const h = b.closest('[data-h]').dataset.h; if (S.open.has(h)) S.open.delete(h); else S.open.add(h); const y = b.getBoundingClientRect().top; tab(); const nb = $(`[data-h="${h}"] .hr-b`, P.main), sc = $('.scr', P.main); if (nb) { sc.scrollTop += nb.getBoundingClientRect().top - y; nb.focus({ preventScroll: true }); } }
  else if (a === 'sim') runSim();
  else if (a === 'bet') bet(S.L[+b.dataset.i]);
}
const back = () => { if (P.sub) import('../js/ui.js').then((u) => u.backTop()); };

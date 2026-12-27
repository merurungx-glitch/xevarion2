// MagiMusic — はじまり・ライブラリ・プレイリスト（★ 2026-12-24）
import { X, M, S, P, $, $$, esc, ic, img, WIDE, FINE, mss, long, layer, shut, backTop, exit, sheet, pick, menu, sortable, oops } from './ui.js';
import * as now from './now.js';
import * as add from './add.js';
import { songSheet, listPicSheet } from './info.js';
import { beamSheet } from './beam.js';
import { lyricSheet } from './lyric.js';
import * as snd from './sound.js';

const pane = $('#pane'), root = $('#root');
export let tab = 'lib';
let part = 'song', q = '', view = null, vlay = null, sel = null, sellay = null, html = '', ord = new Map();
const POWER = () => document.documentElement.dataset.power !== 'saver';

// ---------- 並べ方 ----------
const SORT = { new: '入れた順（新しいものが上）', old: '入れた順（古いものが上）', title: '曲名', artist: 'アーティスト', album: 'アルバム', n: 'よく聴く順', dur: '長さ' };
const ja = (a, b) => a.localeCompare(b, 'ja', { numeric: true });
const nm = (s) => s.kana || s.title;
const by = { new: (a, b) => b.at - a.at, old: (a, b) => a.at - b.at, title: (a, b) => ja(nm(a), nm(b)), artist: (a, b) => ja(a.artist || '\uffff', b.artist || '\uffff') || ja(nm(a), nm(b)), album: (a, b) => ja(a.album || '\uffff', b.album || '\uffff') || a.at - b.at, n: (a, b) => (b.n || 0) - (a.n || 0) || b.at - a.at, dur: (a, b) => a.dur - b.dur };
/** ひらがな・カタカナ・全角の英字のちがいを気にしないで探す */
const fold = (s) => String(s || '').normalize('NFKC').toLowerCase().replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
const hit = (s) => { const k = fold(q).split(/\s+/).filter(Boolean), t = fold([s.title, s.kana, s.artist, s.album, s.genre, s.year, s.memo].join(' ')); return k.every((x) => t.includes(x)); };
const NONE = { artist: 'アーティストなし', album: 'アルバムなし', genre: 'ジャンルなし' };
/** いまの画面に出ている曲（流すときも、この順） */
function shown() {
  if (view?.type === 'list') return (M.list(view.key)?.songs || []).map(M.song).filter(Boolean);
  if (view) return M.all().filter((s) => (s[view.type] || '') === view.key).sort(view.type === 'album' ? (a, b) => a.at - b.at : by.album);
  return M.all().filter(hit).sort(by[S.set.sort] || by.new);
}
const from = () => (view ? (view.type === 'list' ? M.list(view.key)?.name : view.key || NONE[view.type]) : q ? `「${q}」` : 'ライブラリ');

// ---------- 部品 ----------
/** えらんだ順の番号（まだなら空の丸） */
const num = (n) => `<i class="ck${n > 99 ? ' m' : ''}">${n || ''}</i>`;
/** プレイリストの絵：付けた絵 → はじめの曲の絵 */
const lart = (x, s, c = '', big = false) => { const u = M.listArt(x, big); return u ? `<img class="art ${c}" src="${esc(u)}" alt="" decoding="async">` : s ? img(s, c, big) : `<i class="art no ${c}">${ic('note')}</i>`; };
const wave = (on) => `<i class="pl${on ? ' on' : ''}" aria-hidden="true"><u></u><u></u><u></u></i>`;
function row(s, i, grip) {
  const cur = M.now()?.id === s.id, on = sel?.has(s.id);
  return `<div class="row${cur ? ' cur' : ''}${on ? ' sel' : ''}" data-row data-id="${s.id}"><button type="button" class="hit" data-a="song" data-i="${i}" ${sel ? `aria-pressed="${!!on}"` : ''}>${sel ? num(ord.get(s.id)) : ''}<span class="aw">${img(s)}${cur ? wave(P.on) : ''}</span><span class="tx"><b>${esc(s.title)}</b><small>${s.fav ? ic('heartOn', 'mk') : ''}${esc([s.artist, s.album].filter(Boolean).join(' ・ ') || '情報なし')}</small></span><em>${mss(s.dur)}</em></button>${sel ? '' : grip ? `<button type="button" class="rb gr" aria-label="${esc(s.title)} を動かす（上下キーでも）">${ic('grip')}</button>` : ''}${sel ? '' : `<button type="button" class="rb mo" data-a="menu" data-i="${i}" aria-label="${esc(s.title)} のメニュー">${ic('more')}</button>`}</div>`;
}
const sum = (l) => `${l.length}曲・${long(l.reduce((a, s) => a + s.dur, 0))}`;
const bars = (l) => (l.length ? `<div class="go2"><button type="button" class="bt p" data-a="playAll">${ic('play')}流す</button><button type="button" class="bt s" data-a="shufAll">${ic('shuf')}シャッフル</button></div>` : '');
const LOGO = '<img class="lg" src="../../assets/apps/music-192.webp" alt="">';
const empty = () => `<div class="nil">${LOGO}<h2>動画の音を、自分の曲に</h2><p>スマホの動画や音楽ファイルをえらぶと、<br>音だけを取り出してここに並びます。</p><button type="button" class="bt p" data-a="toAdd">${ic('plus')}取りこむ</button></div>`;

function libHTML() {
  const all = M.all();
  if (!all.length) return empty();
  const l = shown(), uniq = (k) => new Set(all.map((s) => s[k] || '')).size;
  const head = `<div class="fx"><label class="find">${ic('find')}<input type="search" data-q placeholder="曲名・アーティストでさがす" value="${esc(q)}" autocomplete="off" aria-label="曲をさがす"></label>${part === 'song' ? `<button type="button" class="rb wh" data-a="sort" aria-label="並べ方：${SORT[S.set.sort]}">${ic('sort')}</button>` : ''}</div>
    <div class="chips scr" role="tablist">${[['song', `曲 ${all.length}`], ['album', `アルバム ${uniq('album')}`], ['artist', `アーティスト ${uniq('artist')}`], ['genre', `ジャンル ${uniq('genre')}`]].map(([k, t]) => `<button type="button" role="tab" aria-selected="${part === k}" data-a="part" data-k="${k}">${t}</button>`).join('')}</div>`;
  if (part === 'song' || q) return `${head}${l.length ? bars(l) + `<div class="rows">${l.map((s, i) => row(s, i)).join('')}</div>` : '<div class="nil"><p>見つかりませんでした</p></div>'}`;
  const g = new Map();
  for (const s of all) { const k = s[part] || ''; if (!g.has(k)) g.set(k, []); g.get(k).push(s); }
  const ks = [...g.keys()].sort((a, b) => (!a) - (!b) || ja(a, b));
  if (part === 'album') return `${head}<div class="albs">${ks.map((k) => { const x = g.get(k); return `<button type="button" data-a="into" data-t="album" data-k="${esc(k)}">${img(x[0], '', true)}<b>${esc(k || NONE.album)}</b><small>${esc([...new Set(x.map((s) => s.artist).filter(Boolean))].slice(0, 2).join('・') || '　')}</small></button>`; }).join('')}</div>`;
  return `${head}<div class="rows">${ks.map((k) => { const x = g.get(k); return `<div class="row"><button type="button" class="hit" data-a="into" data-t="${part}" data-k="${esc(k)}"><span class="aw">${img(x[0], 'rd')}</span><span class="tx"><b>${esc(k || NONE[part])}</b><small>${sum(x)}</small></span></button></div>`; }).join('')}</div>`;
}
function plHTML() {
  const ls = M.lists(), it = (x) => { const l = x.songs.map(M.song).filter(Boolean); return `<div class="row big"><button type="button" class="hit" data-a="into" data-t="list" data-k="${x.id}"><span class="aw">${lart(x, l[0])}</span><span class="tx"><b>${esc(x.name)}</b><small>${x.auto ? '自動・' : ''}${l.length ? sum(l) : '0曲'}${x.sleep ? `・タイマー ${x.sleep}分` : ''}</small></span></button>${l.length ? `<button type="button" class="rb pb" data-a="playList" data-k="${x.id}" aria-label="${esc(x.name)} を流す">${ic('play')}</button>` : ''}</div>`; };
  return `<div class="hd"><h2>プレイリスト</h2><button type="button" class="bt s m" data-a="listNew">${ic('plus')}つくる</button></div><div class="rows">${ls.filter((x) => !x.auto).map(it).join('') || '<p class="tip">「つくる」から、好きな曲を集めたプレイリストを作れます。</p>'}</div><div class="hd"><h3>自動でできるもの</h3></div><div class="rows">${ls.filter((x) => x.auto).map(it).join('')}</div>`;
}
function viewHTML() {
  const l = shown(), li = view.type === 'list' ? M.list(view.key) : null, name = from();
  if (view.type === 'list' && !li) return '';
  const own = li && !li.auto;
  return `<div class="vw"><button type="button" class="rb wh" data-a="up" aria-label="もどる">${ic('back')}</button>${own ? `<button type="button" class="hb" data-a="listPic" aria-label="プレイリストの絵を変える">${lart(li, l[0], 'hero', true)}<i>${ic('photo')}</i></button>` : lart(li, l[0], 'hero', true)}<div class="vt"><h2>${esc(name)}</h2><p>${l.length ? sum(l) : 'まだ曲がありません'}${li?.sleep ? `<br>${ic('moon')}流すとタイマー ${li.sleep}分` : ''}</p></div>${own ? `<button type="button" class="rb wh" data-a="listMenu" aria-label="プレイリストのメニュー">${ic('more')}</button>` : ''}</div>
    ${bars(l)}${own ? `<button type="button" class="bt s w" data-a="listFill">${ic('plus')}曲を足す</button>` : ''}<div class="rows" ${own ? 'data-sort' : ''}>${l.map((s, i) => row(s, i, own)).join('')}</div>${li?.auto && !l.length ? `<p class="tip">${{ 'a:fav': '曲のハートを押すと、ここに集まります。', 'a:most': '聴いた回数の多い曲が、ここに集まります。', 'a:last': '聴いた曲が、ここに並びます。', 'a:new': '取りこんだ曲が、ここに並びます。' }[li.id]}</p>` : ''}`;
}
/** 描き直す（変わったときだけ・入力のとちゅうの場所を守る） */
export function paint(force) {
  if (view?.type === 'list' && !M.list(view.key)) { closeView(); return; }
  if (sel) for (const id of [...sel]) if (!M.song(id)) sel.delete(id);
  ord = new Map([...(sel || [])].map((id, i) => [id, i + 1]));
  const h = view ? viewHTML() : tab === 'lib' ? libHTML() : tab === 'pl' ? plHTML() : tab === 'add' ? add.tabHTML() : null;
  if (h === null) snd.paint(pane, force || html !== 'snd');
  else if (force || h !== html) {
    const a = document.activeElement, inQ = a?.matches?.('[data-q]'), pos = inQ ? a.selectionStart : 0, y = pane.scrollTop, cx = $('.chips', pane)?.scrollLeft || 0;
    pane.innerHTML = h;
    pane.scrollTop = y;
    const c = $('.chips', pane);
    if (c) c.scrollLeft = cx;
    if (inQ) { const i = $('[data-q]', pane); if (i) { i.focus(); i.setSelectionRange(pos, pos); } }
    const so = $('[data-sort]', pane);
    if (so) sortable(so, (a1, b1) => { const x = M.list(view.key), l = x.songs.slice(), [m] = l.splice(a1, 1); l.splice(b1, 0, m); M.listEdit(x.id, { songs: l }).catch(oops); });
  }
  html = h === null ? 'snd' : h;
  for (const b of $$('#nav [data-tab]')) { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'); }
  selBar();
  now.mini();
}
export function setTab(t) {
  if (view) closeView(true);
  endSel();
  if (t === tab && pane.scrollTop > 0) pane.scrollTo({ top: 0, behavior: POWER() ? 'smooth' : 'auto' });
  if (t !== tab) { tab = t; html = ''; pane.innerHTML = ''; pane.scrollTop = 0; }
  paint();
}
const ys = [];
function into(type, key) { endSel(); if (view) closeView(true); ys.push(pane.scrollTop); view = { type, key }; vlay = layer(() => closeView()); pane.scrollTop = 0; paint(true); pane.scrollTop = 0; }
function closeView(quiet) { if (!view) return; endSel(); shut(vlay); view = vlay = null; const y = ys.pop() || 0; if (!quiet) { paint(true); pane.scrollTop = y; } }
export const openList = (id) => { if (tab !== 'pl') setTab('pl'); into('list', id); };

// ---------- 何曲かまとめて ----------
// ★ 2026-12-28 ご指定「追加したい前後を押しても、それらを全部追加できるように」：「ここからここまで」＝はじめの曲と終わりの曲を押すと、あいだも全部えらぶ
//   （ライブラリの「まとめてえらぶ」と、プレイリストの「曲を足す」で同じ）。PC の Shift＋クリックと長押しは、さいごに押した曲からそこまで
const range = () => ({ on: false, a: null, last: null });   // on＝範囲でえらぶ最中・a＝はじめの曲・last＝さいごに押した曲
let rg = range();
/** a と b のあいだ（一覧の順・どちらを先に押してもよい）を全部えらぶ。番号は上から順 */
function span(set, ids, a, b) {
  let i = ids.indexOf(a), j = ids.indexOf(b);
  if (i < 0 || j < 0) { set.add(b); return; }
  if (i > j) [i, j] = [j, i];
  const l = ids.slice(i, j + 1);
  for (const x of l) set.delete(x);
  for (const x of l) set.add(x);
}
/** 曲を1つ押した。ids＝一覧に出ている曲（えらべるものだけ）・far＝Shift か長押し */
function tapSel(set, r, ids, id, far) {
  const a = r.on ? r.a : far && set.has(r.last) ? r.last : null;
  if (a && a !== id) { span(set, ids, a, id); r.on = false; r.a = null; r.last = id; navigator.vibrate?.(12); return; }
  if (r.on && !a) { set.add(id); r.a = r.last = id; return; }
  r.a = null;
  if (set.delete(id)) r.last = null; else { set.add(id); r.last = id; }
}
const rangeBtn = (r) => `<button type="button" class="hani${r.on ? ' on' : ''}" data-a="range" aria-pressed="${r.on}">${ic('span')}<span>${!r.on ? 'ここからここまで、まとめてえらぶ' : r.a ? '終わりの曲を押してください' : 'はじめの曲を押してください'}</span>${r.on ? ic('close') : ''}</button>`;
const flip = (r) => { r.on = !r.on; r.a = null; };
function startSel(id) { if (sel) return; rg = range(); rg.last = id || null; sel = new Set(id ? [id] : []); sellay = layer(() => endSel()); navigator.vibrate?.(12); paint(true); }
function endSel() { if (!sel) return; sel = null; if (sellay) shut(sellay); sellay = null; paint(true); }
function selBar() {
  const b = $('#selbar');
  b.hidden = !sel;
  root.classList.toggle('selm', !!sel);
  if (!sel) { b.innerHTML = ''; return; }
  const n = sel.size, dis = n ? '' : 'disabled';
  b.innerHTML = `${rangeBtn(rg)}<div class="sb1"><button type="button" class="bt s m" data-a="selEnd">やめる</button><b>${n}曲</b><button type="button" class="bt s m" data-a="selAll">${n && n === shown().length ? '全部はずす' : '全部えらぶ'}</button></div><div class="sb2">${[['selPlay', 'play', '流す'], ['selSoon', 'soon', 'つぎに'], ['selList', 'list', 'リストへ'], ['selEdit', 'pen', '直す'], ['selBeam', 'beam', '端末へ'], ['selDel', 'bin', '消す']].map(([a, i, t]) => `<button type="button" data-a="${a}" ${dis}>${ic(i)}${t}</button>`).join('')}</div>`;
}
/** えらんだ曲（★ 2026-12-25 押した順。前は一覧の順だった） */
const picked = () => [...sel].filter((i) => M.song(i));

/** プレイリストに入れる */
export async function toList(ids) {
  const ls = M.lists().filter((x) => !x.auto);
  let v = 'new';
  if (ls.length) { v = await pick('プレイリストに入れる', [{ t: '新しいプレイリスト', i: 'plus', v: 'new' }, ...ls.map((x) => ({ t: x.name, s: `${x.songs.length}曲`, i: 'list', v: x.id }))]); if (!v) return false; }
  if (v === 'new') { const n = await M.prompt({ title: '新しいプレイリスト', hint: '名前（あとで変えられます）', max: 60, ok: 'つくる' }); if (!n) return false; await M.listNew(n, ids); M.toast(`「${n}」に ${ids.length}曲入れました`); return true; }
  const n = await M.listAdd(v, ids);
  M.toast(n ? `「${M.list(v).name}」に ${n}曲入れました` : 'もう入っています');
  return true;
}
export async function del(ids) {
  const one = ids.length === 1 ? `「${esc(M.song(ids[0]).title)}」` : `${ids.length}曲`;
  if (!(await M.ask({ title: `${ids.length === 1 ? 'この曲' : ids.length + '曲'}を消しますか？`, text: `${one}を、この端末から消します。<b>もとにはもどせません。</b><br>残しておきたいときは、先に「…」→「控え」でファイルに書き出してください。`, ok: '消す', danger: true }))) return false;
  await M.remove(ids);
  M.toast(`${ids.length}曲を消しました`);
  return true;
}
/** 1曲をファイルに書き出す（iPhone は、押した直後でないと共有の板が出ない → 用意してから、もう一度押してもらう） */
export async function out(id) {
  const s = M.song(id), w = sheet('ファイルに書き出す', `<div class="outb">${img(s, 'hero', true)}<b>${esc(s.title)}</b><p>名前・絵${s.ly ? '・歌詞' : ''}の入った音楽ファイルを用意しています…</p><button type="button" class="bt p w" disabled>${ic('save')}保存する</button></div>`);
  try {
    const f = await M.file(id), b = $('.bt', w.body);
    $('p', w.body).textContent = `${f.name}（${(f.size / 1e6).toFixed(1)}MB）`;
    b.disabled = false;
    b.addEventListener('click', async () => { const r = await M.save(f); if (r !== 'cancel') { w.close(); if (r === 'saved') M.toast('ダウンロードしました'); } });
  } catch (e) { w.close(); oops(e); }
}
function songMenu(at, s, playing) {
  const li = view?.type === 'list' ? M.list(view.key) : null;
  menu(at, [
    playing && { t: '集中モード', i: 'big', f: () => now.focus() }, playing && { t: 'ライブモード', i: 'stage', f: now.live },
    { t: 'つぎに流す', i: 'soon', f: () => { M.queueAdd([s.id], true); M.toast('つぎに流します'); } }, { t: '最後に足す', i: 'last', f: () => { M.queueAdd([s.id]); M.toast('流す曲の最後に足しました'); } },
    { t: s.fav ? 'お気に入りから外す' : 'お気に入り', i: 'heart', f: () => M.edit([s.id], { fav: !s.fav }).catch(oops) }, { t: 'プレイリストに入れる', i: 'list', f: () => toList([s.id]).catch(oops) },
    li && !li.auto && { t: 'このリストから外す', i: 'close', f: () => M.listEdit(li.id, { songs: li.songs.filter((x) => x !== s.id) }).catch(oops) },
    { t: '曲の情報', i: 'pen', f: () => songSheet([s.id]) }, { t: s.ly ? '歌詞' : '歌詞を入れる', i: 'lyric', f: () => lyricSheet(s.id) }, { t: '切り抜きなおす', i: 'cut', f: () => add.recut(s.id) },
    { t: 'ほかの端末へ送る', i: 'beam', f: () => beamSheet({ ids: [s.id], name: `「${s.title}」` }) }, { t: 'ファイルに書き出す', i: 'save', f: () => out(s.id) }, { t: 'えらんでまとめて', i: 'check', f: () => startSel(s.id) }, { t: '消す', i: 'bin', bad: true, f: () => del([s.id]).catch(oops) },
  ]);
}
export { songMenu };
function playSongs(l, o) { M.playList(l.map((s) => s.id), { from: from(), ...o }); const li = view?.type === 'list' && M.list(view.key); if (li?.sleep) { M.sleep(li.sleep); M.toast(`スリープタイマー ${li.sleep}分`); } }

// ---------- 押したとき ----------
export const ACT = {
  exit, more: () => snd.moreSheet(), toAdd: () => setTab('add'), up: () => backTop(),
  part(b) { part = b.dataset.k; q = ''; paint(true); pane.scrollTop = 0; }, into: (b) => into(b.dataset.t, b.dataset.k),
  async sort() { const v = await pick('並べ方', Object.entries(SORT).map(([k, t]) => ({ t, v: k, on: S.set.sort === k }))); if (v) { M.set({ sort: v }); paint(true); } },
  range() { flip(rg); selBar(); },
  song(b, e) {
    const l = shown(), i = +b.dataset.i, s = l[i];
    if (!s) return;
    if (sel) { tapSel(sel, rg, l.map((y) => y.id), s.id, e?.shiftKey); paint(true); return; }
    if (e?.shiftKey) { startSel(s.id); return; }
    if (M.now()?.id === s.id && P.on) { now.open(); return; }
    playSongs(l, { at: i });
  },
  menu(b) { const s = shown()[+b.dataset.i]; if (s) songMenu(b, s); },
  playAll: () => playSongs(shown(), { at: 0, shuf: false }), shufAll: () => playSongs(shown(), { shuf: true }),
  playList(b) { const x = M.list(b.dataset.k); M.playList(x.songs, { from: x.name, shuf: false }); if (x.sleep) M.sleep(x.sleep); },
  async listNew() { const n = await M.prompt({ title: '新しいプレイリスト', hint: '名前（あとで変えられます）', max: 60, ok: 'つくる' }); if (n) { const x = await M.listNew(n); openList(x.id); } },
  listMenu(b) {
    const x = M.list(view.key);
    menu(b, [
      { t: '名前を変える', i: 'pen', f: async () => { const n = await M.prompt({ title: 'プレイリストの名前', value: x.name, max: 60 }); if (n) M.listEdit(x.id, { name: n }).catch(oops); } },
      { t: '絵を変える', i: 'photo', f: () => listPicSheet(x.id) },
      { t: 'ほかの端末へ送る', i: 'beam', f: () => beamSheet({ ids: x.songs, lists: [x.id], name: `「${x.name}」` }) },
      { t: 'スリープタイマー', i: 'moon', f: async () => { const v = await pick('流したら、タイマーも入れる', [0, 15, 30, 45, 60, 90].map((m) => ({ t: m ? `${m}分` : 'なし', v: m, on: (x.sleep || 0) === m }))); if (v !== undefined) M.listEdit(x.id, { sleep: v }).catch(oops); } },
      { t: 'プレイリストを消す', i: 'bin', bad: true, f: async () => { if (await M.ask({ title: 'プレイリストを消しますか？', text: `「${esc(x.name)}」を消します。中の曲は、ライブラリに残ります。`, ok: '消す', danger: true })) { closeView(); await M.listDel(x.id); } } },
    ]);
  },
  listPic: () => listPicSheet(view.key),
  selBeam() { const l = picked(); if (l.length) { endSel(); beamSheet({ ids: l, name: `えらんだ${l.length}曲` }); } },
  listFill() {
    const x = M.list(view.key), on = new Set(), r = range();
    let k = '', ids = [];
    const s = sheet('曲を足す', `<label class="find">${ic('find')}<input type="search" placeholder="さがす" autocomplete="off" aria-label="曲をさがす"></label><div class="hanis"></div><div class="rows"></div>`, { cls: 'tall foot' });
    s.el.insertAdjacentHTML('beforeend', '<div class="sh-f"><button type="button" class="bt p w" disabled>曲をえらんでください</button></div>');
    const f = () => { const no = new Map([...on].map((id, i) => [id, i + 1])), t = fold(k), l = M.all().filter((y) => fold([y.title, y.kana, y.artist, y.album].join(' ')).includes(t)).sort(by.new); ids = l.filter((y) => !x.songs.includes(y.id)).map((y) => y.id); const full = ids.length > 0 && ids.every((i) => on.has(i)); $('.hanis', s.body).innerHTML = ids.length > 1 ? `${rangeBtn(r).replace('data-a="range"', 'data-rg="1"')}<button type="button" class="bt s m" data-rg="all">${full ? '全部はずす' : '全部えらぶ'}</button>` : ''; $('.rows', s.body).innerHTML = l.map((y) => { const has = x.songs.includes(y.id); return `<div class="row${on.has(y.id) ? ' sel' : ''}"><button type="button" class="hit" data-k="${y.id}" ${has ? 'disabled' : ''} aria-pressed="${on.has(y.id)}">${num(no.get(y.id))}<span class="aw">${img(y)}</span><span class="tx"><b>${esc(y.title)}</b><small>${has ? '入っています' : esc(y.artist || '情報なし')}</small></span></button></div>`; }).join('') || '<p class="tip">見つかりませんでした</p>'; const b = $('.sh-f .bt', s.el); b.disabled = !on.size; b.textContent = on.size ? `${on.size}曲を足す${on.size > 1 ? '（番号の順）' : ''}` : '曲をえらんでください'; };
    f();
    $('input', s.body).addEventListener('input', (e) => { k = e.target.value; f(); });
    s.body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]'), g = e.target.closest('[data-rg]')?.dataset.rg;
      if (g === 'all') { const full = ids.every((i) => on.has(i)); for (const i of ids) if (full) on.delete(i); else on.add(i); r.on = false; r.a = null; } else if (g) flip(r); else if (b) tapSel(on, r, ids, b.dataset.k, e.shiftKey); else return;
      f();
    });
    onHold(s.body, '[data-k]', (b) => { tapSel(on, r, ids, b.dataset.k, true); f(); });
    $('.sh-f .bt', s.el).addEventListener('click', async () => { s.close(); try { await M.listAdd(x.id, [...on]); } catch (e) { oops(e); } });
  },
  selEnd: () => backTop(), selAll() { const l = shown(); if (sel.size === l.length) sel.clear(); else l.forEach((s) => sel.add(s.id)); paint(true); },
  selPlay() { const l = picked(); endSel(); M.playList(l, { from: 'えらんだ曲' }); }, selSoon() { const l = picked(); endSel(); M.queueAdd(l, true); M.toast(`${l.length}曲を、つぎに流します`); },
  selList: () => toList(picked()).then((ok) => { if (ok) endSel(); }).catch(oops), selEdit() { const l = picked(); endSel(); songSheet(l); }, selDel: () => del(picked()).then((ok) => { if (ok) endSel(); }).catch(oops),
};
Object.assign(ACT, now.ACT, add.ACT, snd.ACT);
document.addEventListener('click', (e) => {
  const t = e.target.closest('#nav [data-tab]');
  if (t) { setTab(t.dataset.tab); return; }
  const a = e.target.closest('[data-a]');
  if (a && !a.disabled && ACT[a.dataset.a]) ACT[a.dataset.a](a, e);
});
pane.addEventListener('input', (e) => { if (e.target.matches('[data-q]')) { q = e.target.value; paint(); } });
// 長押し・右クリックで、まとめてえらぶ／メニュー
let lp = 0, lx = 0, ly = 0;
function onHold(el, what, fn) {
  el.addEventListener('pointerdown', (e) => { const b = e.target.closest(what); if (!b || b.disabled || e.button) return; lx = e.clientX; ly = e.clientY; clearTimeout(lp); lp = setTimeout(() => { lp = -1; fn(b); }, 480); });
  el.addEventListener('pointermove', (e) => { if (lp > 0 && Math.hypot(e.clientX - lx, e.clientY - ly) > 10) { clearTimeout(lp); lp = 0; } });
}
onHold(pane, '.hit[data-a="song"]', (b) => {
  const l = shown(), id = l[+b.dataset.i]?.id;
  if (!sel) startSel(id); else if (id) { tapSel(sel, rg, l.map((s) => s.id), id, true); paint(true); }
});
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (lp > 0) clearTimeout(lp); if (lp > 0) lp = 0; });
addEventListener('click', (e) => { if (lp === -1) { lp = 0; e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('contextmenu', (e) => { const r = e.target.closest('.row[data-id]'); if (e.target.closest('input,textarea')) return; e.preventDefault(); if (r && FINE.matches && !sel) songMenu($('.mo', r) || r, M.song(r.dataset.id)); });
// キーボード（PC）
addEventListener('keydown', (e) => {
  if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,textarea,select,[role="slider"]')) return;
  if (e.key === ' ' && !e.target.closest('button,[role="switch"]')) { e.preventDefault(); if (!add.space()) M.toggle(); } else if (e.key.toLowerCase() === 'f' && !add.busy()) now.focus(); else if (e.key.toLowerCase() === 'v' && !e.ctrlKey && !e.metaKey && !add.busy()) now.live(); else if (e.key.toLowerCase() === 'l' && !e.ctrlKey && !e.metaKey && $('#root').classList.contains('fc')) now.ACT.lyric(); else if (e.key === 'ArrowRight' && e.shiftKey) M.next(); else if (e.key === 'ArrowLeft' && e.shiftKey) M.prev(); else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !add.busy()) M.seek(P.pos + (e.key === 'ArrowRight' ? 5 : -5));
});

// ---------- はじめる ----------
let pT = 0;
const later = () => { clearTimeout(pT); pT = setTimeout(() => { paint(); now.paint(); }, 40); };
M.on((what, x) => { if (what === 'set') { if (!('g' in x) || Object.keys(x).length > 1) later(); snd.changed(x); } else later(); });
/** 絵の上の3本線：音が進んだ知らせ（1秒に4回ほど）で高さを変える。
 *  ★ 2026-12-25 ご指摘「動かないことがある」：前は CSS のくり返しのアニメで、省電力のとき（電池が少ない・コマ落ちのあとの5分も）は止めていた */
function beat() {
  const w = $('.row.cur .pl', pane);
  if (!w || !P.on) return;
  w.classList.add('on');
  for (const u of w.children) u.style.transform = `scaleY(${(0.25 + Math.random() * 0.75).toFixed(2)})`;
}
M.onPlay((what) => { if (what === 'time') { now.time(); beat(); return; } if (what === 'bake') { snd.bake(); now.bake(); return; } if (what === 'loud') { snd.loud(); return; } if (what === 'say') return; if (what === 'track' || what === 'state') later(); if (what === 'queue') now.queue(); });
M.onView((v) => {
  const s = document.documentElement.style, set = v.kb ? { '--vt': v.top, '--vh': v.height, '--vb': Math.max(0, innerHeight - v.top - v.height), '--sbk': 0 } : { '--vt': null, '--vh': null, '--vb': null, '--sbk': null };
  for (const k in set) { if (set[k] === null) s.removeProperty(k); else s.setProperty(k, set[k] + 'px'); }
});
WIDE.addEventListener('change', () => { now.wide(); paint(true); });
add.drop();
if (!M.all().length) tab = 'add';
paint();
now.wide();
if (M.param[1]) { const e = $('.hd-back'); $('span', e).textContent = M.param[1]; e.classList.add('hop'); e.style.setProperty('--hop', `url("${new URL(`../../assets/apps/${M.param[2]}-96.webp`, document.baseURI).href}")`); e.setAttribute('aria-label', M.param[1] + ' へもどる'); }   // ほかのアプリから来た
if (M.param[0] === 'now' && M.now()) now.open();
(document.fonts?.ready || Promise.resolve()).then(() => X.ready());
setTimeout(() => X.ready(), 1200);

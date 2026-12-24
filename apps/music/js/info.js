// MagiMusic — 曲の情報：新しくしまうとき・1曲を直す・何曲かまとめて直す（★ 2026-12-24）
import { M, S, $, $$, esc, ic, img, mss, sheet, oops, sw } from './ui.js';
import { page, wait } from './add.js';
import { setTab } from './app.js';

const F = [['title', '曲名', 120], ['kana', 'ふりがな（並べ替え用）', 120], ['artist', 'アーティスト', 120], ['album', 'アルバム', 120], ['genre', 'ジャンル', 60], ['year', '年', 4]];
/** ファイルに入っている情報（スイッチがオフなら、ないものとして扱う） */
export const tagOf = (f) => (S.set.tags && f.tag) || {};
const HAS = [['title', '曲名'], ['artist', 'アーティスト'], ['album', 'アルバム'], ['genre', 'ジャンル'], ['year', '年'], ['art', '絵'], ['lyrics', '歌詞']];
/** 入っているものの名前（「曲名・アルバム・絵」）。なければ '' */
export const tagList = (f) => HAS.filter(([k]) => f.tag?.[k]).map((x) => x[1]).join('・');
/** 曲名の案：ファイルの情報 → ファイルの名前（カメラの番号だけの名前は使わない） */
export function titleOf(f, tag = tagOf(f)) {
  const n = String(f.name || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/_/g, ' ').trim();
  return tag.title || (!n || /^(img|vid|mvi|dsc|pxl|mov|trim|video|rpreplay|screen ?recording|image|full)?[\s\-.]*[\da-f\-.() ]*$/i.test(n) ? '新しい曲' : n.slice(0, 120));
}
/** 動画の t 秒の場面を絵にする（暗すぎる・うつせないときは null） */
export async function scene(v, t, keepDark = false) {
  let own = null;
  if (typeof v === 'string') { own = document.createElement('video'); own.muted = own.playsInline = true; own.preload = 'auto'; own.className = 'ghost'; own.src = v; document.body.appendChild(own); v = own; }
  const until = (ev, ok, ms = 3000) => new Promise((r) => { if (ok()) { r(true); return; } const c = () => { clearTimeout(k); v.removeEventListener(ev, c); r(ok()); }, k = setTimeout(c, ms); v.addEventListener(ev, c); });
  try {
    if (!(await until('loadeddata', () => v.readyState >= 2))) return null;
    v.currentTime = Math.min(t, Math.max(0, (v.duration || 0) - 0.1));
    await new Promise((r) => { const k = setTimeout(r, 2500); v.addEventListener('seeked', () => { clearTimeout(k); r(); }, { once: true }); });
    if (!v.videoWidth) return null;
    const p = await M.shrink(v);
    return p.dim && !keepDark ? null : p;
  } catch (e) { console.warn('music scene', e); return null; } finally { if (own) { own.removeAttribute('src'); own.load(); own.remove(); } }
}
const lists = () => ['artist', 'album', 'genre'].map((k) => `<datalist id="dl-${k}">${[...new Set(M.all().map((s) => s[k]).filter(Boolean))].slice(0, 60).map((v) => `<option value="${esc(v)}">`).join('')}</datalist>`).join('');
const dls = document.createElement('div');
document.body.appendChild(dls);
const fields = (v, skip = [], many = false) => F.filter(([k]) => !skip.includes(k)).map(([k, t, n]) => `<label class="fld ${k}"><small>${t}</small><input type="text" data-f="${k}" maxlength="${n}" value="${esc(v[k] || '')}" ${k === 'year' ? 'inputmode="numeric" pattern="[0-9]*"' : ''} ${many ? 'placeholder="そのまま"' : ''} autocomplete="off" enterkeyhint="next" ${['artist', 'album', 'genre'].includes(k) ? `list="dl-${k}"` : ''}></label>`).join('');
const memo = (v, many) => `<label class="fld"><small>メモ</small><textarea data-f="memo" rows="2" maxlength="1000" ${many ? 'placeholder="そのまま"' : ''}>${esc(v || '')}</textarea></label>`;
/** 絵をえらぶ所。st＝{ pic: { blob, col } | null, ak }・video＝場面をえらべる動画 */
function artBox(root, st, video, src) {
  const im = $('.abx img', root), show = () => { if (st.u) URL.revokeObjectURL(st.u); st.u = st.pic ? URL.createObjectURL(st.pic.blob) : ''; im.src = st.u || (st.ak ? M.artKey(st.ak, true) : st.s ? M.art(st.s, true) : src || M.artKey('0-0', true)); st.after?.(); };
  $('.abx', root).addEventListener('click', async (e) => {
    const k = e.target.closest('[data-p]')?.dataset.p;
    if (k === 'photo') { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = async () => { if (!i.files[0]) return; try { st.pic = await M.shrink(i.files[0]); st.ak = ''; st.s = null; st.own = true; show(); } catch { M.toast('この画像はひらけませんでした'); } }; i.click(); }
    if (k === 'film') filmSheet(video, (p) => { st.pic = p; st.ak = ''; st.own = true; show(); });
    if (k === 'dice') { const s = sheet('自動のデザイン', `<div class="arts">${M.ART_KEYS.map((a) => `<button type="button" data-k="${a}" aria-label="デザイン"><img src="${M.artKey(a)}" alt=""></button>`).join('')}</div>`, { cls: 'tall' }); s.body.addEventListener('click', (ev) => { const b = ev.target.closest('[data-k]'); if (b) { st.pic = null; st.ak = b.dataset.k; st.s = null; st.own = true; show(); s.close(); } }); }
    if (k === 'song') { const u = new Map(st.songs.map((y) => [M.art(y), y])), s = sheet('曲の絵から', `<div class="arts">${[...u].map(([a, y]) => `<button type="button" data-k="${y.id}" aria-label="${esc(y.title)}"><img src="${esc(a)}" alt="" loading="lazy"></button>`).join('')}</div>`, { cls: 'tall' }); s.body.addEventListener('click', (ev) => { const b = ev.target.closest('[data-k]'); if (b) { st.pic = null; st.ak = ''; st.s = M.song(b.dataset.k); st.own = true; show(); s.close(); } }); }
    if (k === 'first') { st.pic = null; st.ak = ''; st.s = null; st.own = true; src = st.first; show(); }
  });
  st.show = show;
  show();
}
const artHTML = (video) => `<div class="abx"><img alt="曲の絵"><div>${video ? `<button type="button" class="bt s m" data-p="film">${ic('film')}動画の場面から</button>` : ''}<button type="button" class="bt s m" data-p="photo">${ic('photo')}写真から</button><button type="button" class="bt s m" data-p="dice">${ic('dice')}自動のデザイン</button></div></div>`;
/** 動画の場面をえらぶ */
function filmSheet(med, done) {
  const s = sheet('動画の場面から', `<div class="film"><canvas width="640" height="640"></canvas></div><input type="range" class="rg" min="0" max="1000" value="0" aria-label="場面の時刻"><p class="tip c">0:00.0</p><button type="button" class="bt p w">この場面にする</button>`), c = $('canvas', s.body), g = c.getContext('2d'), r = $('.rg', s.body), t0 = med.currentTime;
  med.pause();
  const d = med.duration || 1, draw = () => { const W = med.videoWidth, H = med.videoHeight, n = Math.min(W, H); if (n) g.drawImage(med, (W - n) / 2, (H - n) / 2, n, n, 0, 0, 640, 640); };
  r.value = (t0 / d) * 1000;
  const f = () => { med.currentTime = Math.min(d - 0.05, (r.value / 1000) * d); $('.tip', s.body).textContent = mss(med.currentTime, 1); };
  r.addEventListener('input', f);
  med.addEventListener('seeked', draw);
  f(); draw();
  $('.bt', s.body).addEventListener('click', async () => { draw(); try { const p = await M.shrink(c); med.removeEventListener('seeked', draw); s.close(); done(p); } catch (e) { oops(e); } });
}
const read = (root) => Object.fromEntries($$('[data-f]', root).map((i) => [i.dataset.f, i.value.trim()]));

/** 切り抜きのあと：情報を入れてしまう */
export function newPage(f, set, med, done) {
  dls.innerHTML = lists();
  const n = set.rg.length, video = f.video && med.videoWidth > 0, inside = tagList(f);
  let busy = false, tag = tagOf(f), base = titleOf(f);
  const pg = page(n > 1 ? `${n}曲の情報` : '曲の情報', f.name, `<div class="ed">${inside ? `<div class="ls">${sw(S.set.tags, '', 'ファイルの情報を自動で入れる', `このファイルには、${inside}が入っています`, 'note', 'data-tags')}</div>` : ''}${artHTML(video)}
      ${n > 1 ? `<p class="tip">上でえらぶと、みんな同じ絵になります。曲ごとに変えるときは、下の小さな絵を押してください。${video ? '<span class="scn">えらばなければ、その曲の場面が絵になります。</span>' : ''}</p>` : ''}
      ${n > 1 ? `<div class="mt5">${set.rg.map((r, i) => `<div class="mt1"><button type="button" class="th" data-th="${i}" aria-label="${i + 1}曲目の絵を変える"><img alt=""><i>${ic('photo')}</i></button><label class="fld"><small>${i + 1}曲目（${mss(r.b - r.a)}）</small><input type="text" data-tt="${i}" maxlength="120" value="${esc(`${base} ${i + 1}`)}" autocomplete="off"></label></div>`).join('')}</div><div class="hd"><h3>みんな同じ情報</h3></div>` : ''}
      <div class="fs">${fields({ ...tag, title: base }, n > 1 ? ['title', 'kana'] : [])}</div>${memo(tag.memo)}
      ${n > 1 ? '' : `<label class="fld"><small>歌詞（貼り付け・あとでも入れられます）</small><textarea data-ly rows="3">${esc(tag.lyrics || '')}</textarea></label>`}
      <p class="tip">ここで入れた曲名・アーティスト・絵が、ロック画面にも出ます。</p></div>`,
  `<button type="button" class="bt p w" data-go>${n > 1 ? `${n}曲をしまう` : 'この曲をしまう'}</button>`, { ok: async () => !busy });
  const st = { pic: null, ak: '', own: false }, auto = M.ART_KEYS[Math.floor(Math.random() * M.ART_KEYS.length)];
  const at = (r) => r.a + Math.min((r.b - r.a) * 0.15, 20);
  // 曲ごとの絵（★ 2026-12-25 ご要望）：曲だけの絵 ps[i] → 上でえらんだ、みんなの絵 → ファイルの絵 → その曲の場面 scn[i]
  const ps = [], scn = [], us = [], each = () => n > 1 && video && !tag.art;
  const picOf = (i) => ps[i] || (st.own || tag.art ? st : { pic: scn[i] || null, ak: '' });
  const thumbs = () => $$('[data-th]', pg.el).forEach((b, i) => { const c = picOf(i); if (us[i]) URL.revokeObjectURL(us[i]); us[i] = c.pic ? URL.createObjectURL(c.pic.blob) : ''; $('img', b).src = us[i] || M.artKey(c.ak || auto); });
  if (n > 1) st.after = thumbs;
  artBox(pg.el, st, med, M.artKey(auto, true));
  /** この曲だけの絵をえらぶ */
  function onePic(i) {
    const c = picOf(i), s2 = { pic: c.pic, ak: c.ak || (c.pic ? '' : auto), own: false };
    const w = sheet(`${i + 1}曲目の絵`, `<div class="ed">${artHTML(video)}${ps[i] ? `<button type="button" class="bt s w" data-back>${ic('undo')}この曲だけの絵をやめる</button>` : ''}<button type="button" class="bt p w" data-go>この絵にする</button></div>`);
    if (video) med.currentTime = at(set.rg[i]);
    artBox(w.body, s2, med, '');
    $('[data-go]', w.body).addEventListener('click', () => { if (s2.own) ps[i] = { pic: s2.pic, ak: s2.ak }; w.close(); thumbs(); });
    $('[data-back]', w.body)?.addEventListener('click', () => { ps[i] = null; w.close(); thumbs(); });
  }
  $('.mt5', pg.el)?.addEventListener('click', (e) => { const b = e.target.closest('[data-th]'); if (b) onePic(+b.dataset.th); });
  let my = 0, shot = false;
  /** はじめの絵：ファイルの絵 → 動画の場面 → 自動のデザイン */
  async function first() {
    const k = ++my, t = $('.scn', pg.el);
    if (t) t.hidden = !each();
    if (each() && !shot) { shot = true; (async () => { for (let i = 0; i < n && pg.open && !busy; i++) { const p = await scene(f.url, at(set.rg[i])); scn[i] ??= p; if (pg.open) thumbs(); } })(); }
    const p = tag.art ? await M.shrink(tag.art).catch(() => null) : video ? await scene(med, at(set.rg[0])) : null;
    if (k === my && pg.open && !st.own) { st.pic = p; st.show(); }
  }
  first();
  /** 自動で入れる・入れない：自分で書きかえた所は、そのままにする */
  $('[data-tags]', pg.el)?.addEventListener('click', (e) => {
    const v = (x) => String(x || '').replace(/\r\n?/g, '\n').trim(), a = { ...tag, title: base }, put = (i, x, y) => { if (i && v(i.value) === v(x)) i.value = y || ''; };
    M.set({ tags: !S.set.tags });
    e.currentTarget.setAttribute('aria-checked', S.set.tags);
    tag = tagOf(f); base = titleOf(f);
    const b = { ...tag, title: base };
    for (const i of $$('[data-f]', pg.el)) put(i, a[i.dataset.f], b[i.dataset.f]);
    put($('[data-ly]', pg.el), a.lyrics, b.lyrics);
    $$('[data-tt]', pg.el).forEach((i, k) => put(i, `${a.title} ${k + 1}`, `${base} ${k + 1}`));
    if (!st.own) first();
  });
  const ti = $('[data-f="title"]', pg.el);
  if (ti && base === '新しい曲') ti.addEventListener('focus', () => ti.select(), { once: true });
  $('[data-go]', pg.el).addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    const v = read(pg.el), w = wait('しまっています…'), ly = $('[data-ly]', pg.el)?.value;
    try {
      for (let i = 0; i < n; i++) {
        const r = set.rg[i], x = await M.take(f.id, { t0: r.a, t1: r.b, fi: set.fi, fo: set.fo, aac: set.aac }, (p) => w.set(`しまっています… ${Math.round(((i + p) / n) * 100)}%`));
        if (each() && !ps[i] && !st.own && scn[i] === undefined) scn[i] = await scene(f.url, at(r));   // 絵をえらんでいなければ、曲ごとの場面
        const { pic, ak } = n > 1 ? picOf(i) : st;
        await M.add(x, { ...v, ...(n > 1 ? { title: $(`[data-tt="${i}"]`, pg.el).value.trim() || `${base} ${i + 1}` } : {}), ak: ak || (pic ? '' : n > 1 ? '' : auto), ly: ly ? M.lyParse(ly) : null }, pic);
      }
      w.close(); busy = false;
      pg.close(); done();
      setTab('lib');
      M.toast(n > 1 ? `${n}曲をしまいました` : 'しまいました');
    } catch (e) { w.close(); busy = false; oops(e); }
  });
}
/** プレイリストの絵を決める（★ 2026-12-25 ご要望） */
export function listPicSheet(id) {
  const x = M.list(id), l = (x?.songs || []).map(M.song).filter(Boolean);
  if (!x || x.auto) return;
  const first = l[0] ? M.art(l[0], true) : '', all = l.length ? l : M.all();
  const w = sheet('プレイリストの絵', `<div class="ed"><div class="abx"><img alt="プレイリストの絵"><div><button type="button" class="bt s m" data-p="photo">${ic('photo')}写真から</button>${all.length ? `<button type="button" class="bt s m" data-p="song">${ic('note')}曲の絵から</button>` : ''}<button type="button" class="bt s m" data-p="dice">${ic('dice')}自動のデザイン</button>${l[0] ? `<button type="button" class="bt s m" data-p="first">${ic('undo')}はじめの曲の絵</button>` : ''}</div></div><p class="tip">「はじめの曲の絵」にすると、いちばん上の曲に合わせて変わります。</p>${l.length ? `<div class="ls">${sw(false, 'listAll', `中の${l.length}曲にも同じ絵を付ける`, 'オフなら、プレイリストの絵だけが変わります', 'note')}</div>` : ''}<button type="button" class="bt p w" data-go>この絵にする</button></div>`);
  const st = { pic: null, ak: '', own: false, songs: all, first };
  artBox(w.body, st, null, M.listArt(x, true) || first);
  let all2 = false;
  $('[role="switch"]', w.body)?.addEventListener('click', (e) => { all2 = !all2; e.currentTarget.setAttribute('aria-checked', all2); });
  $('[data-go]', w.body).addEventListener('click', async () => {
    if (!st.own && !all2) { w.close(); return; }
    if (all2 && !(await M.ask({ title: `${l.length}曲の絵も変えますか？`, text: 'いま曲に付いている絵は、この絵に入れかわります。', ok: '変える' }))) return;
    try { await M.listPic(id, { ...(!st.own ? { keep: true } : st.pic ? { pic: st.pic } : st.ak ? { ak: st.ak } : st.s ? { song: st.s.id } : {}), all: all2 }); w.close(); M.toast(all2 ? `プレイリストと${l.length}曲の絵を変えました` : 'プレイリストの絵を変えました'); } catch (e) { oops(e); }
  });
}
/** しまってある曲を直す（ids が2つ以上なら、入れたところだけ、まとめて直す） */
export function songSheet(ids) {
  ids = ids.filter((i) => M.song(i));
  if (!ids.length) return;
  dls.innerHTML = lists();
  const s = M.song(ids[0]), many = ids.length > 1, same = (k) => (ids.every((i) => (M.song(i)[k] || '') === (s[k] || '')) ? s[k] : ''), v = many ? {} : s;
  const w = sheet(many ? `${ids.length}曲をまとめて直す` : '曲の情報', `<div class="ed">${artHTML(false)}<div class="fs">${fields(many ? { artist: same('artist'), album: same('album'), genre: same('genre'), year: same('year') } : v, many ? ['title', 'kana'] : [], many)}</div>${many ? '' : memo(s.memo)}
    ${many ? '<p class="tip">入れたところだけを直します。空のところは、そのままです。</p>' : `<p class="tip">${mss(s.dur)}・${(s.size / 1e6).toFixed(1)}MB・${s.ext.toUpperCase()}・${new Date(s.at).toLocaleDateString('ja-JP')} に入れた曲・${s.n || 0}回聴きました</p>`}<button type="button" class="bt p w" data-go>しまう</button></div>`, { cls: 'tall' });
  const st = { pic: null, ak: '', own: false };
  artBox(w.body, st, null, M.art(s, true));
  $('[data-go]', w.body).addEventListener('click', async () => {
    const p = read(w.body);
    if (many) for (const k in p) if (!p[k]) delete p[k];
    if (st.ak) p.ak = st.ak;
    try { await M.edit(ids, p, st.pic); w.close(); M.toast('直しました'); } catch (e) { oops(e); }
  });
}

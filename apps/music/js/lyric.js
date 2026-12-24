// MagiMusic — 歌詞の登録（貼り付け）と、曲に合わせる（行ごとに押して時刻を付ける）（★ 2026-12-24 ご要望）
// ・歌詞はこの端末の中だけ。ネットから取ってくることはしない（著作権のあるものなので、手元の歌詞を自分で入れる）
import { M, P, $, esc, ic, img, mss, sheet, oops } from './ui.js';

export function lyricSheet(id) {
  const s = M.song(id);
  if (!s) return;
  const has = !!s.ly, timed = s.ly?.l.some((x) => x[0] !== null);
  const w = sheet('歌詞', `<div class="mh">${img(s)}<span><b>${esc(s.title)}</b><small>${esc(s.artist || '情報なし')}</small></span></div>
    <textarea class="lyt" placeholder="ここに歌詞を貼り付けてください。&#10;1行ずつに分かれて表示されます。" aria-label="歌詞" spellcheck="false"></textarea>
    <p class="tip">この端末の中だけにしまいます。時刻の入った歌詞（.lrc の形）は、そのまま曲に合わせて光ります。</p>
    <div class="b2"><button type="button" class="bt s" data-l="file">${ic('open')}ファイルから</button><button type="button" class="bt s" data-l="sync">${ic('tap')}${timed ? '時刻を付けなおす' : '曲に合わせる'}</button></div>
    ${timed ? `<button type="button" class="bt s w" data-l="untime">${ic('undo')}付けた時刻を消す</button>` : ''}<button type="button" class="bt p w" data-l="save">しまう</button>
    <input type="file" accept=".lrc,.txt,text/plain" hidden>`, { cls: 'tall', ok: async () => ta.value === first || M.ask({ title: '保存しないで閉じますか？', text: '書きかえた歌詞は、しまわれません。', ok: '閉じる', danger: true }) });
  const ta = $('textarea', w.body), first = M.lyText(s.ly, false), inp = $('input', w.body);
  ta.value = first;
  const store = async (l) => { await M.edit([id], { ly: l }); };
  const now = () => (ta.value === first && has ? M.song(id).ly : M.lyParse(ta.value, M.song(id).ly));
  inp.addEventListener('change', async () => { const f = inp.files[0]; if (!f || f.size > 400000) return; const b = await f.arrayBuffer(); let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { t = new TextDecoder('shift_jis').decode(b); } ta.value = t.replace(/^\ufeff/, ''); inp.value = ''; });
  w.body.addEventListener('click', async (e) => {
    const k = e.target.closest('[data-l]')?.dataset.l;
    try {
      if (k === 'file') inp.click();
      if (k === 'save') { const l = now(); await store(l); w.close(); M.toast(l ? '歌詞をしまいました' : '歌詞を消しました'); }
      if (k === 'untime') { await store({ l: M.song(id).ly.l.map((x) => [null, x[1]]) }); w.close(); M.toast('時刻を消しました'); }
      if (k === 'sync') { const l = now(); if (!l) { M.toast('先に歌詞を入れてください'); return; } await store(l); w.close(); setTimeout(() => syncSheet(id), 60); }
    } catch (x) { oops(x); }
  });
}

/** 曲を流しながら、行の頭で押していく */
function syncSheet(id) {
  const s = M.song(id), l = s.ly.l.map((x) => [x[0], x[1]]), idx = l.map((_, i) => i).filter((i) => l[i][1]);   // 空の行には付けない
  let k = 0, dirty = false, off = null;
  const w = sheet('曲に合わせる', `<div class="mh">${img(s)}<span><b>${esc(s.title)}</b><small class="now">0:00</small></span><button type="button" class="rb wh" data-y="play"></button></div><p class="tip">歌がはじまる瞬間に「この行！」を押していきます。まちがえたら「1つもどる」。</p><div class="syl scr"></div>
    <div class="b3"><button type="button" class="bt s" data-y="undo">${ic('undo')}1つもどる</button><button type="button" class="bt s" data-y="slow"></button><button type="button" class="bt s" data-y="top">はじめから</button></div><button type="button" class="bt p w tapb" data-y="tap"></button><button type="button" class="bt s w" data-y="done">ここまででしまう</button>`,
  { cls: 'tall sync', onClose: () => { off?.(); if (rate !== 1 || M.S.set.rate !== r0) M.set({ rate: r0 }); }, ok: async () => !dirty || M.ask({ title: 'とちゅうで閉じますか？', text: 'いま付けた時刻は、しまわれません。', ok: '閉じる', danger: true }) });
  const r0 = M.S.set.rate, box = $('.syl', w.body), q = (y) => $(`[data-y="${y}"]`, w.body);
  let rate = 1;
  box.innerHTML = l.map((x, i) => `<p data-i="${i}"><i></i><span>${esc(x[1]) || '&nbsp;'}</span></p>`).join('');
  const draw = () => {
    [...box.children].forEach((p, i) => { p.className = i === idx[k] ? 'cur' : idx.indexOf(i) >= 0 && idx.indexOf(i) < k ? 'ok' : ''; $('i', p).textContent = l[i][0] === null || !l[i][1] ? '' : mss(l[i][0], 1); });
    const c = box.children[idx[Math.min(k, idx.length - 1)]];
    box.scrollTo({ top: c.offsetTop - box.clientHeight * 0.4, behavior: 'smooth' });
    q('tap').innerHTML = k < idx.length ? `${ic('tap')}この行！` : '全部付けました';
    q('tap').disabled = k >= idx.length;
    q('done').textContent = k >= idx.length ? 'しまう' : 'ここまででしまう';
    q('undo').disabled = !k;
  };
  const st = () => { q('play').innerHTML = ic(P.on ? 'pause' : 'play'); q('play').setAttribute('aria-label', P.on ? '一時停止' : '再生'); q('slow').textContent = rate === 1 ? 'ゆっくり流す' : 'ふつうの速さ'; $('.now', w.body).textContent = `${mss(P.pos, 1)} / ${mss(P.dur)}`; };
  const start = () => { if (M.now()?.id !== id) M.playList([id], { from: s.album || 'ライブラリ', shuf: false }); else { M.seek(0); M.play(); } };
  off = M.onPlay(st);
  w.body.addEventListener('click', async (e) => {
    const y = e.target.closest('[data-y]')?.dataset.y;
    if (y === 'play') M.toggle();
    if (y === 'top') { k = 0; start(); draw(); }
    if (y === 'slow') { rate = rate === 1 ? 0.75 : 1; M.set({ rate }); st(); }
    if (y === 'undo' && k) { k--; const t = l[idx[k]][0]; l[idx[k]][0] = null; dirty = true; M.seek(Math.max(0, (t || 0) - 2.5)); if (!P.on) M.play(); draw(); }
    if (y === 'done') { try { for (let i = k; i < idx.length; i++) if (l[idx[i]][0] !== null && k && l[idx[i]][0] < (l[idx[k - 1]][0] || 0)) l[idx[i]][0] = null; let last = 0; for (const x of l) { if (x[1]) last = x[0] ?? last; else x[0] = null; } dirty = false; await M.edit([id], { ly: { l } }); w.close(); M.toast('歌詞の時刻をしまいました'); } catch (x) { oops(x); } }
  });
  // 押した瞬間の時刻を使う（指をはなすのを待たない）
  q('tap').addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); });
  q('tap').addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) tap(); } });
  function tap() { if (k >= idx.length) return; if (!P.on) { M.play(); return; } l[idx[k]][0] = Math.max(0, Math.round((M.at() - 0.12) * 100) / 100); dirty = true; k++; draw(); }
  if (l.every((x) => x[0] === null || !x[1])) start(); else { k = 0; start(); }
  draw(); st();
}

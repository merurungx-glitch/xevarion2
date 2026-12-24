// MagiMusic — 「端末へ送る・受けとる」の板（★ 2026-12-25 ご要望）。送るしくみは lib/beam.js
// 送る端末でも受けとる端末でも、同じ板をひらく。相手の端末が自動で出て、押すと送る。受けとる側は、そのまま待つだけ
import { M, $, esc, ic, mb, sheet, pick } from './ui.js';

const BAD = {
  auth: 'サインインすると使えます。', nortc: 'この端末では使えません。「控え」のファイルで移してください。', net: 'インターネットにつながりません。電波のよい所で、もう一度ためしてください。',
  nolink: '相手の端末とつながりませんでした。2台とも同じ Wi-Fi につないで、もう一度ためしてください（会社や学校、お店の Wi-Fi では、つながらないことがあります）。',
  nomic: 'マイクを使えませんでした。端末の設定で、マイクを許可してください。',
  noans: '相手の端末から返事がありませんでした。相手の端末でも、この画面をひらいたままにしてください。', busy: '相手の端末は、ほかの端末と送りあっているところです。',
  cut: 'とちゅうで切れました。届いた曲は残っています。もう一度送ると、続きから送ります。', full: 'この端末の空きが足りません。', pfull: '相手の端末の空きが足りません。', stop: 'やめました。届いた曲は残っています。',
};
const mbs = (l) => mb(l.reduce((a, s) => a + s.size, 0));

/** o＝{ ids, lists, name }（なければ全部の曲） */
export function beamSheet(o) {
  const whole = () => ({ ids: M.all().map((s) => s.id), lists: M.lists().filter((x) => !x.auto).map((x) => x.id), eqs: true, name: '全部の曲とプレイリスト' });
  let what = o?.ids ? o : whole(), peers = [], mode = 'wait', msg = '', to = '', mv = null, bad = null, on = false, mic = false;
  const w = sheet('端末へ送る・受けとる', '<div class="bm"></div>', {
    cls: 'tall', onClose: () => b.close(),
    ok: async () => !b.busy() || M.ask({ title: 'とちゅうでやめますか？', text: '届いた曲は残ります。もう一度送ると、続きから送ります。', ok: 'やめる', cancel: 'つづける', danger: true }),
  });
  const box = $('.bm', w.body);
  const b = M.beam((k, x) => {
    if (!w.open) return;
    if (k === 'ready') { on = true; if (mode === 'wait') draw(); }
    if (k === 'peers') { peers = x; if (mode === 'wait') draw(); }
    if (k === 'link') { mode = 'go'; mic = false; to = x.name; mv = { out: x.out, n: 0, all: 0, bytes: 0, total: 0, link: true }; draw(); }
    if (k === 'move') { mv = x; if (mode === 'go') prog(); }
    if (k === 'done') { mode = 'end'; msg = x.n ? `${x.n}曲を${x.out ? '送りました' : '受けとりました'}${x.had ? `（${x.had}曲は、もうありました）` : ''}` : '曲は、もう全部そろっています'; draw(); }
    if (k === 'bad') { mode = 'bad'; bad = x; mic = false; msg = BAD[x.code] || BAD.cut; draw(); }
  });
  function draw() {
    if (mode === 'go') {
      box.innerHTML = `<div class="go">${ic('beam')}<b></b><div class="br"><i></i></div><p></p></div><p class="tip c">終わるまで、2台ともこの画面をひらいたままにしてください。</p><button type="button" class="bt s w" data-b="stop">やめる</button>`;
      prog();
      return;
    }
    if (mode === 'end' || mode === 'bad') {
      box.innerHTML = `<div class="go">${ic(mode === 'end' ? 'check' : 'close')}<b>${esc(msg)}</b></div><button type="button" class="bt p w" data-b="again">${mode === 'end' ? 'つづけて送る・受けとる' : 'もう一度'}</button>${mode === 'bad' && bad.code === 'nolink' ? `<button type="button" class="bt s w" data-b="mic">マイクを許可して、つなぎやすくする</button><p class="tip">何度もつながらないときだけ、スマホのほうで押してください。マイクを許可すると、ブラウザが家の中の住所を使えるようになります。音は録りません。つながったら、すぐに切ります。</p>` : ''}<button type="button" class="bt s w" data-b="x">とじる</button>${mode === 'bad' && bad.why ? `<p class="tip c">しらべる用の印：${esc(bad.why)}・${esc(b.name)}・VER ${esc(b.ver)}</p>` : ''}`;
      return;
    }
    const l = what.ids.map(M.song).filter(Boolean);
    box.innerHTML = `<div class="me">${ic('beam')}<span>この端末：${esc(b.name)}<small>${esc(b.user ? 'ID：' + b.user : '')}・VER ${esc(b.ver)}<br>${mic ? 'マイクの許可ができました。相手の端末から、または下から送ってください' : '受けとるときは、このまま待っていてください'}</small></span></div>
      <h3>送るもの</h3><div class="ls"><button type="button" data-b="what" ${M.all().length ? '' : 'disabled'}>${ic('note')}<span>${esc(what.name)}<small>${l.length}曲・${mbs(l)}。相手がもう持っている曲は送りません</small></span><em>変える</em></button></div>
      <h3>送る相手</h3>${peers.length ? `<div class="ls">${peers.map((p) => `<button type="button" data-p="${esc(p.id)}" ${l.length ? '' : 'disabled'}>${ic('open')}<span>${esc(p.name)}<small>押すと送ります</small></span></button>`).join('')}</div>`
        : `<div class="wa"><i class="wt"></i><span>${on ? '相手の端末でも、MagiMusic の「…」→「端末へ送る・受けとる」をひらいてください。ここに出てきます。<br>出てこないときは、上の ID と VER が2台とも同じか見てください。' : 'サーバーにつないでいます…'}</span></div>`}
      <p class="tip">2台とも、同じ Wi-Fi につないでください。曲は端末から端末へ直接送り、ネットの置き場には残しません。つなぐときの短い合図だけがサーバーを通り、おたがいの住所を知るために Google のサーバーに1回聞きます。</p>`;
  }
  function prog() {
    if (!mv || !$('.go b', box)) return;
    const v = mv.total ? mv.bytes / mv.total : 0;
    $('.go b', box).textContent = mv.link ? `${to} とつないでいます…` : mv.out ? `${to} へ送っています` : `${to} から受けとっています`;
    $('.br i', box).style.width = Math.round(v * 100) + '%';
    $('.go p', box).textContent = mv.link ? '' : `${mv.n} / ${mv.all}曲・${mb(mv.bytes)} / ${mb(mv.total)}`;
  }
  box.addEventListener('click', async (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.p) { b.send(t.dataset.p, { ids: what.ids, lists: what.lists || [], eqs: !!what.eqs }); return; }
    const k = t.dataset.b;
    if (k === 'stop') b.stop();
    if (k === 'x') w.close();
    if (k === 'mic') { try { await b.mic(); mic = true; mode = 'wait'; } catch { msg = BAD.nomic; bad = { code: 'nomic' }; } draw(); }
    if (k === 'again') { if (bad?.first) { w.close(); setTimeout(() => beamSheet(o), 80); return; } mode = 'wait'; if (!o?.ids) what = whole(); draw(); }
    if (k === 'what') {
      const all = whole(), v = await pick('送るもの', [{ t: all.name, s: `${all.ids.length}曲`, i: 'note', v: all }, ...M.lists().map((x) => ({ t: x.name, s: `${x.songs.length}曲`, i: 'list', v: { ids: x.songs, lists: x.auto ? [] : [x.id], name: `「${x.name}」` } })), ...(o?.ids ? [{ t: o.name, s: `${o.ids.length}曲`, i: 'check', v: o }] : [])]);
      if (v) { what = v; if (mode === 'wait') draw(); }
    }
  });
  draw();
}

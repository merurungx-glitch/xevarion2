// XEVARION II — キャラのセリフの吹き出し（★ 2026-12-28 ご指定「キャラからセリフが出る吹き出しのデザインを、添付した画像のデザインに」）
// ・<x-say tail="top" at=".75">セリフ</x-say>：白くすけた、少しななめの四角（上のほうが右へずれる）・白いふち・茶色の太い字・話している子を指すしっぽ
//   tail … しっぽの向き（top＝上・bottom＝下・left＝左・right＝右・none＝なし）／at … しっぽの場所（0〜1）／字の大きさと幅は、使う所の CSS で決める
// ・形は大きさに合わせて1本の線で描く（ふちと しっぽが切れめなくつながる）。中身は textContent を入れかえるだけでよい
// ・使う画面が読みこむ（起動では読まない）：ホーム・ロビー・空の画面・ログインボーナス・アプリで応援・新春のごあいさつ・MagiQuiz の司会・MagiLex のナビ
const FONT = 'https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@500;700;800;900&display=swap';   // アプリと同じ丸い字（アプリの中では、もう読んでいるのでそのまま）
const CSS = `:host{position:relative;isolation:isolate;display:block;box-sizing:border-box;padding:.86em 1.35em .9em 1.45em;color:var(--say-c,#7a4418);font-family:"M PLUS Rounded 1c","Hiragino Maru Gothic ProN",var(--font,inherit);font-size:14.5px;font-weight:900;line-height:1.45;letter-spacing:.01em;text-align:left;text-shadow:none;word-break:auto-phrase;text-wrap:pretty}
:host([hidden]){display:none}
svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;z-index:-1;pointer-events:none;filter:drop-shadow(0 2px 5px var(--say-shadow,rgba(70,44,24,.3)))}
path{fill:var(--say-bg,rgba(255,255,255,.87));stroke:var(--say-line,#fff);stroke-width:2.6;stroke-linejoin:round}`;

/** 角の丸い多角形 → path。p＝[[x, y, 丸み], …]（丸み0は、とがったまま） */
function round(p) {
  const n = p.length, out = [];
  const to = (a, b, r) => {   // a から b へ r だけ進んだ点（辺の半分まで）
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = Math.min(r, d / 2) / d;
    return (a[0] + (b[0] - a[0]) * k).toFixed(1) + ' ' + (a[1] + (b[1] - a[1]) * k).toFixed(1);
  };
  p.forEach((q, i) => {
    const cmd = i ? 'L' : 'M';
    if (!q[2]) out.push(cmd + q[0].toFixed(1) + ' ' + q[1].toFixed(1));
    else out.push(cmd + to(q, p[(i + n - 1) % n], q[2]) + 'Q' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ' ' + to(q, p[(i + 1) % n], q[2]));
  });
  return out.join('') + 'Z';
}

/** 大きさ w×h の吹き出しの線（しっぽは箱の外へ出る） */
export function sayPath(w, h, tail = 'top', at = 0.75) {
  const s = Math.min(14, h * 0.12, w * 0.1), r = Math.min(9, h / 4);   // s＝上のほうが右へずれる幅（見本は約7度）
  const b = Math.min(20, w * 0.22), t = b * 1.05;                      // しっぽの付け根の幅と長さ
  const x = Math.max(s + r + 2, Math.min(w - s - r - b - 2, w * at - b / 2));
  const top = tail === 'top' ? [[x, 0, 0], [x + b * 0.82, -t, 2.4], [x + b, 0, 0]] : [];
  const bottom = tail === 'bottom' ? [[x + b, h, 0], [x + b * 0.18, h + t, 2.4], [x, h, 0]] : [];
  const y = Math.max(r + 1, Math.min(h - r - 15, h * at - 7)), ex = (v) => s * (1 - v / h);   // 左の辺の x（ななめ）
  const left = tail === 'left' ? [[ex(y + 13), y + 13, 0], [ex(y) - 13, y + 5, 2.2], [ex(y), y, 0]] : [];
  const rx = (v) => w - s * (v / h);                                   // 右の辺の x
  const right = tail === 'right' ? [[rx(y), y, 0], [rx(y) + 13, y + 5, 2.2], [rx(y + 13), y + 13, 0]] : [];
  return round([[s, 0, r], ...top, [w, 0, r], ...right, [w - s, h, r], ...bottom, [0, h, r], ...left]);
}

/** 言葉のまとまり（この中では改行しない）：ことばの切れめ → うしろに続くひらがなと記号は、前とくっつける。長くなりすぎたら切る */
const SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
export function phrases(s) {
  const out = [];
  for (const w of SEG ? [...SEG.segment(s)].map((x) => x.segment) : [...s]) {
    const last = out.at(-1), end = last && /[、。！？…」』\s]$/.test(last);
    const tail = /^[、。！？…」』ーぁぃぅぇぉっゃゅょ]/.test(w);
    if (last && (tail || (!end && /^[ぁ-ん]+$/.test(w)) || /[「『]$/.test(last)) && (tail || (last + w).length <= 10)) out[out.length - 1] += w;
    else out.push(w);
  }
  return out;
}
const E = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
/** セリフ → 吹き出しの中身（★ 2026-12-28 言葉のとちゅうで改行しない：「じゃ／あ」のように切れていた） */
export const sayHTML = (s) => String(s ?? '').split('\n').map((l) => phrases(l).map((p) => `<span style="display:inline-block;white-space:pre-wrap">${p.replace(/[&<>]/g, (c) => E[c])}</span>`).join('')).join('<br>');

/** 丸い字を1回だけ読む（読めないときは、端末の字のまま） */
function font() {
  if (document.querySelector('link[href*="M+PLUS+Rounded+1c"]')) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = FONT;
  document.head.append(l);
}

const RO = typeof ResizeObserver === 'function' ? new ResizeObserver((list) => { for (const e of list) e.target.draw(); }) : null;

class Say extends HTMLElement {
  static html = sayHTML;   // 本体の外（MagiQuiz の司会）は customElements.get('x-say').html で使う
  static get observedAttributes() { return ['tail', 'at']; }
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = `<style>${CSS}</style><svg aria-hidden="true"><path/></svg><slot></slot>`;
  }
  connectedCallback() { font(); RO?.observe(this); this.draw(); }
  disconnectedCallback() { RO?.unobserve(this); }
  attributeChangedCallback() { if (this.isConnected) this.draw(); }
  draw() {
    const w = this.offsetWidth, h = this.offsetHeight;
    if (!w || !h) return;
    this.shadowRoot.querySelector('path').setAttribute('d', sayPath(w, h, this.getAttribute('tail') || 'top', Number(this.getAttribute('at')) || 0.75));
  }
}
if (!customElements.get('x-say')) customElements.define('x-say', Say);

// XEVARION II — ID カード（★ 2026-12-01 段階4・第7回の N2「パートナー・称号・遊んだ記録をまとめた自分のカード。画像で保存して見せられる」）
//
// ・1枚の絵（canvas 900×1400＝ガチャのピックアップのカードと同じ 9:14 の縦長）に描く。画面に出すのも保存するのも同じ絵（見たまま保存できる）
// ・★ 2026-12-26 ご指定：持っている子は2段（1段だと13人で小さすぎた）。そのぶん、まん中から下を 40 上へつめた
// ・上：メインの子の絵（LD なしの banner-940）・ロゴ・カードのランク／まん中：アイコン・名前・ID・称号／下：記録・アプリの記録・持っている子
// ・ふちの色＝カードのランク（受け取った実績の段の数：core/achieve.js の RANKS）。地の差し色＝メインの子の属性
// ・字は端末の字（字体のファイルは持たない＝tokens.css と同じ並び）
// ・保存：共有の板（iPhone・iPad・Android＝「画像を保存」など）が使えればそれ・使えなければファイルとしてダウンロード。画面の絵は長押し・右クリックでも保存できる
import * as chara from '../core/chara.js';

export const W = 900;
export const H = 1400;
const JA = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic UI","Meiryo",system-ui,sans-serif';
const EN = '"Avenir Next","Segoe UI","Helvetica Neue",' + JA;
const DISP = '"Avenir Next Condensed","Bahnschrift","Roboto Condensed","Arial Narrow",' + EN;
const INK = '#26305c', INK2 = '#5f6896', INK3 = '#8e95bd';
const EL = { flare: '#ff5b4a', tide: '#2e9bff', terra: '#25b871', nova: '#f0a91c', void: '#8e5cff' };
/** カードのランクのふち（左上 → 右下のグラデーション）と札の字の色 */
const FRAME = {
  normal: { c: ['#e4e9f5', '#bfc9de', '#eef1f8'], ink: '#4a5680' },
  bronze: { c: ['#8a5326', '#e8b07a', '#9c6330'], ink: '#fff' },
  silver: { c: ['#87919f', '#f3f6fb', '#9aa4b4'], ink: '#3d4660' },
  gold: { c: ['#b57d0e', '#ffe38f', '#c68f16'], ink: '#5a3a00' },
  xeva: { c: ['#22e4ff', '#3a6bff', '#9a3dff', '#e35bff'], ink: '#fff' },
  xeva2: { c: ['#131a52', '#3a4bd8', '#9a3dff', '#ffd970', '#7a3dff', '#131a52'], ink: '#fff' },   // ★ 2026-12-26 いちばん上（夜空・紫・金）
};
/** 称号の札の色（b 銅・s 銀・g 金・r 虹・h 親友・v 初代・e イベントの限定） */
const RARE = {
  b: { c: ['#9c5f2d', '#dba06a'], ink: '#fff' },
  s: { c: ['#7d889c', '#b8c2d3'], ink: '#fff' },
  g: { c: ['#c88a12', '#f6cf5c'], ink: '#fff' },
  r: { c: ['#22c8ff', '#3a6bff', '#9a3dff', '#e35bff'], ink: '#fff' },
  h: { c: ['#ff8cc0', '#ff4f93'], ink: '#fff' },
  v: { c: ['#26305c', '#3d4f99'], ink: '#ffd970' },
  e: { c: ['#8a1c2f', '#d4394f'], ink: '#fff' },   // ★ 2026-12-26 なかったので銅の色になっていた（profile.css の .r-e と同じ）
};

const cache = new Map();
/** 絵を読む（読めなければ null・同じ絵は1回だけ） */
function img(src) {
  if (!src) return Promise.resolve(null);
  if (!cache.has(src)) {
    cache.set(src, new Promise((res) => {
      const i = new Image();
      i.decoding = 'async';
      i.onload = () => res(i);
      i.onerror = () => { cache.delete(src); res(null); };
      i.src = src;
    }));
  }
  return cache.get(src);
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function grad(ctx, x0, y0, x1, y1, cols) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  cols.forEach((c, i) => g.addColorStop(cols.length === 1 ? 0 : i / (cols.length - 1), c));
  return g;
}
/** 幅に収まるように字を切る（…） */
function fit(ctx, text, w) {
  let s = String(text || '');
  if (ctx.measureText(s).width <= w) return s;
  while (s.length > 1 && ctx.measureText(s + '…').width > w) s = s.slice(0, -1);
  return s + '…';
}
/** 字を詰めて書く（letter-spacing の代わり） */
function spaced(ctx, text, x, y, sp, align = 'left') {
  const chars = [...String(text)];
  const w = chars.reduce((s, c) => s + ctx.measureText(c).width, 0) + sp * (chars.length - 1);
  let cx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  const a = ctx.textAlign;
  ctx.textAlign = 'left';
  for (const c of chars) { ctx.fillText(c, cx, y); cx += ctx.measureText(c).width + sp; }
  ctx.textAlign = a;
  return w;
}
/** 絵を枠いっぱいに（はみ出しは切る）。fx・fy＝どこを見せるか（0〜1） */
function cover(ctx, im, x, y, w, h, fx = 0.5, fy = 0.5) {
  const s = Math.max(w / im.width, h / im.height);
  const sw = w / s, sh = h / s;
  ctx.drawImage(im, (im.width - sw) * fx, (im.height - sh) * fy, sw, sh, x, y, w, h);
}
const fmt = (n) => Number(n || 0).toLocaleString('ja-JP');

/**
 * カードを描く → canvas（900×1400）
 * d＝{ name, id, vet, title:{name,r}|null, rank:{id,name,ja}, partner:{id,name,el}|null, icon:{id,max}|null,
 *      joined:'2026.11.23', login, chars:[n,全部], ach:[n,全部], recs:[{ app, label, value }], coll:[{ id, own, max }] }
 */
export async function draw(d) {
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');
  const fr = FRAME[d.rank?.id] || FRAME.normal;
  const elc = EL[d.partner?.el] || '#7b68ee';
  const [art, face, mark, ...rest] = await Promise.all([
    img(d.partner ? chara.art(d.partner.id, 'banner-940') : ''),
    img(d.icon ? chara.art(d.icon.id, 'face-256') : ''),
    img('assets/brand/mark-256.webp'),
    ...d.recs.map((r) => img(`assets/apps/${r.app}-192.webp`)),
    ...d.coll.map((c) => img(chara.art(c.id, 'face-96'))),
  ]);
  const appIco = rest.slice(0, d.recs.length);
  const collIco = rest.slice(d.recs.length);

  // ── ふち（ランクの色）──
  rr(ctx, 0, 0, W, H, 58);
  ctx.fillStyle = grad(ctx, 0, 0, W, H, fr.c);
  ctx.fill();
  if (['gold', 'xeva', 'xeva2'].includes(d.rank?.id)) {   // ふちの光の筋
    ctx.save();
    rr(ctx, 0, 0, W, H, 58);
    ctx.clip();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = grad(ctx, 0, 300, W, 900, ['rgba(255,255,255,0)', '#ffffff', 'rgba(255,255,255,0)']);
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  // ── 中（白い地）──
  const B = 16, IW = W - B * 2, IH = H - B * 2;
  ctx.save();
  rr(ctx, B, B, IW, IH, 44);
  ctx.clip();
  ctx.fillStyle = grad(ctx, 0, 700, 0, H, ['#ffffff', '#f4f3ff', '#ffeef7']);
  ctx.fillRect(B, B, IW, IH);

  // ── 上：メインの子の絵 ──
  const AH = 720;
  ctx.fillStyle = grad(ctx, 0, B, 0, AH, ['#9fc6ff', '#d9d2ff']);
  ctx.fillRect(B, B, IW, AH - B);
  if (art) cover(ctx, art, B, B, IW, AH - B, 0.5, 0.06);   // 絵は AH まで＝下の白にとかしたところで終わる
  // 属性の色のやわらかい光（右下のパートナーの名前のうしろ）→ 上は暗く（ロゴを読みやすく）→ 下は白へ（字の地・光ごと白にとかす）
  const glow = ctx.createRadialGradient(W - 120, 560, 10, W - 120, 560, 300);
  glow.addColorStop(0, elc + '55');
  glow.addColorStop(1, elc + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(B, 300, IW, AH - 300);
  ctx.fillStyle = grad(ctx, 0, B, 0, B + 220, ['rgba(12,16,48,.55)', 'rgba(12,16,48,0)']);
  ctx.fillRect(B, B, IW, 220);
  ctx.fillStyle = grad(ctx, 0, 390, 0, AH, ['rgba(255,255,255,0)', 'rgba(255,255,255,.72)', '#ffffff']);
  ctx.fillRect(B, 390, IW, AH - 390);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(B, AH - 1, IW, 12);

  // ロゴ（左上）
  ctx.textBaseline = 'alphabetic';
  if (mark) ctx.drawImage(mark, 52, 50, 74, 74);
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,.35)';
  ctx.shadowBlur = 8;
  ctx.font = `800 40px ${DISP}`;
  spaced(ctx, 'XEVARION II', 140, 95, 2);
  ctx.font = `800 20px ${DISP}`;
  spaced(ctx, 'ID CARD', 142, 122, 7);
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';
  // ランクの札（右上）
  ctx.font = `900 24px ${DISP}`;
  const rkText = d.rank?.name || 'NORMAL';
  const rkW = spacedWidth(ctx, rkText, 4) + 44;
  rr(ctx, W - 52 - rkW, 58, rkW, 50, 25);
  ctx.fillStyle = grad(ctx, W - 52 - rkW, 58, W - 52, 108, fr.c);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,.9)';
  ctx.stroke();
  ctx.fillStyle = fr.ink;
  spaced(ctx, rkText, W - 52 - rkW / 2, 92, 4, 'center');

  // パートナー（絵の右下）
  if (d.partner) {
    ctx.textAlign = 'right';
    ctx.fillStyle = elc;
    ctx.font = `800 21px ${DISP}`;
    spaced(ctx, 'MY PARTNER', W - 56, 544, 5, 'right');
    ctx.fillStyle = INK;
    ctx.font = `900 44px ${JA}`;
    ctx.fillText(fit(ctx, d.partner.name, 420), W - 56, 594);
    const en = (chara.ELEMENTS[d.partner.el]?.en) || '';
    ctx.font = `800 19px ${DISP}`;
    const ew = spacedWidth(ctx, en, 3) + 26;
    rr(ctx, W - 56 - ew, 610, ew, 34, 17);
    ctx.fillStyle = elc;
    ctx.fill();
    ctx.fillStyle = '#fff';
    spaced(ctx, en, W - 56 - ew / 2, 634, 3, 'center');
    ctx.textAlign = 'left';
  }

  // ── まん中：アイコン・名前・ID・称号 ──
  const FX = 46, FY = 650, FS = 160;
  ctx.save();
  ctx.shadowColor = 'rgba(90,80,200,.3)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  rr(ctx, FX - 8, FY - 8, FS + 16, FS + 16, 58);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
  rr(ctx, FX - 8, FY - 8, FS + 16, FS + 16, 58);
  ctx.lineWidth = 5;
  ctx.strokeStyle = d.icon?.max ? '#ffcf4d' : elc;
  ctx.stroke();
  ctx.save();
  rr(ctx, FX, FY, FS, FS, 50);
  ctx.clip();
  ctx.fillStyle = '#f0eefc';
  ctx.fillRect(FX, FY, FS, FS);
  if (face) ctx.drawImage(face, FX, FY, FS, FS);
  ctx.restore();

  const NX = FX + FS + 34;
  ctx.fillStyle = INK;
  ctx.font = `900 58px ${JA}`;
  ctx.fillText(fit(ctx, d.name, W - NX - 50), NX, 728);
  ctx.font = `700 27px ${EN}`;
  ctx.fillStyle = INK2;
  const idText = 'ID ' + (d.id || '');
  ctx.fillText(idText, NX, 772);
  if (d.vet) {   // 「初代」の印
    const ix = NX + ctx.measureText(idText).width + 16;
    ctx.font = `900 20px ${JA}`;
    const vw = ctx.measureText('初代').width + 24;
    rr(ctx, ix, 748, vw, 32, 9);
    ctx.fillStyle = grad(ctx, ix, 748, ix + vw, 780, ['#26305c', '#3d4f99']);
    ctx.fill();
    ctx.fillStyle = '#ffd970';
    ctx.fillText('初代', ix + 12, 772);
  }
  // 称号
  const TY = 792;
  if (d.title) {
    const rc = RARE[d.title.r] || RARE.b;
    ctx.font = `900 30px ${JA}`;
    const tw = Math.min(W - NX - 46, ctx.measureText(d.title.name).width + 84);
    ctx.save();
    ctx.shadowColor = 'rgba(80,60,160,.25)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    rr(ctx, NX, TY, tw, 52, 14);
    ctx.fillStyle = grad(ctx, NX, TY, NX + tw, TY + 52, rc.c);
    ctx.fill();
    ctx.restore();
    rr(ctx, NX + 3, TY + 3, tw - 6, 46, 11);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.stroke();
    star(ctx, NX + 30, TY + 26, 12, rc.ink);
    ctx.fillStyle = rc.ink;
    ctx.fillText(fit(ctx, d.title.name, tw - 72), NX + 52, TY + 37);
  } else {
    ctx.font = `700 24px ${JA}`;
    ctx.fillStyle = INK3;
    ctx.fillText('称号はまだありません', NX, TY + 34);
  }

  // ── 記録（4つ）──
  const SY = 868, SH = 112;
  panel(ctx, 40, SY, W - 80, SH);
  const cells = [
    ['はじめた日', d.joined || '—', true],
    ['ログイン', fmt(d.login) + '日'],
    ['キャラ', `${d.chars[0]}/${d.chars[1]}`],
    ['実績', `${d.ach[0]}/${d.ach[1]}`],
  ];
  const cw = (W - 80) / cells.length;
  cells.forEach(([label, val, small], i) => {
    const cx = 40 + cw * i + cw / 2;
    if (i) { ctx.fillStyle = '#e6e2f7'; ctx.fillRect(40 + cw * i, SY + 24, 2, SH - 48); }
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = `800 ${small ? 34 : 46}px ${DISP}`;
    ctx.fillText(fit(ctx, val, cw - 16), cx, SY + (small ? 60 : 64));
    ctx.fillStyle = INK3;
    ctx.font = `700 22px ${JA}`;
    ctx.fillText(label, cx, SY + 94);
    ctx.textAlign = 'left';
  });

  // ── アプリの記録（3つ）──
  const RY = 994, RH = 100;
  const rw = (W - 80 - 24) / 3;
  d.recs.forEach((r, i) => {
    const x = 40 + i * (rw + 12);
    panel(ctx, x, RY, rw, RH);
    const ic = appIco[i];
    if (ic) {
      ctx.save();
      rr(ctx, x + 16, RY + 16, 68, 68, 18);
      ctx.clip();
      ctx.drawImage(ic, x + 16, RY + 16, 68, 68);
      ctx.restore();
    }
    ctx.fillStyle = INK3;
    ctx.font = `700 20px ${JA}`;
    ctx.fillText(fit(ctx, r.label, rw - 112), x + 98, RY + 40);
    ctx.fillStyle = INK;
    ctx.font = `800 34px ${DISP}`;
    ctx.fillText(fit(ctx, r.value, rw - 112), x + 98, RY + 82);
  });

  // ── 持っている子（2段）──
  const CY = 1116;
  ctx.fillStyle = INK3;
  ctx.font = `800 20px ${DISP}`;
  spaced(ctx, 'COLLECTION', 46, CY + 8, 6);
  const n = d.coll.length, gap = 14, per = n > 7 ? Math.ceil(n / 2) : n;
  const cs = Math.min(84, Math.floor((W - 92 - gap * (per - 1)) / per));
  d.coll.forEach((c, i) => {
    const k = Math.floor(i / per), m = Math.min(per, n - k * per);   // k 段目に m 人（段ごとに、まん中へ）
    const x = (W - (cs * m + gap * (m - 1))) / 2 + (i % per) * (cs + gap), y = CY + 22 + k * (cs + 12);
    ctx.save();
    rr(ctx, x, y, cs, cs, cs * 0.3);
    ctx.clip();
    ctx.fillStyle = '#e9e6f7';
    ctx.fillRect(x, y, cs, cs);
    const im = collIco[i];
    if (im) {
      if (!c.own) ctx.globalAlpha = 0.22;
      ctx.drawImage(im, x, y, cs, cs);
      ctx.globalAlpha = 1;
    }
    if (!c.own) {
      ctx.fillStyle = 'rgba(38,48,92,.38)';
      ctx.fillRect(x, y, cs, cs);
      ctx.fillStyle = '#fff';
      ctx.font = `900 ${Math.round(cs * 0.42)}px ${DISP}`;
      ctx.textAlign = 'center';
      ctx.fillText('?', x + cs / 2, y + cs * 0.66);
      ctx.textAlign = 'left';
    }
    ctx.restore();
    rr(ctx, x, y, cs, cs, cs * 0.3);
    ctx.lineWidth = c.max ? 5 : 2;
    ctx.strokeStyle = c.max ? '#ffcf4d' : c.own ? '#ffffff' : 'rgba(142,149,189,.5)';
    ctx.stroke();
  });

  // ── いちばん下 ──
  ctx.fillStyle = INK3;
  ctx.font = `800 17px ${DISP}`;
  spaced(ctx, 'NGX × ISHIDA PRODUCTION', 50, H - 46, 3);
  ctx.textAlign = 'right';
  ctx.fillStyle = elc;
  spaced(ctx, 'XEVARION II', W - 50, H - 46, 4, 'right');
  ctx.textAlign = 'left';
  ctx.restore();

  // 中の白い地のふち（細い白い線）
  rr(ctx, B, B, IW, IH, 44);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.stroke();
  return cv;
}

function spacedWidth(ctx, text, sp) {
  const chars = [...String(text)];
  return chars.reduce((s, c) => s + ctx.measureText(c).width, 0) + sp * (chars.length - 1);
}
function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(110,100,220,.16)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 26);
  ctx.fillStyle = 'rgba(255,255,255,.96)';
  ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, 26);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ece8fb';
  ctx.stroke();
}
function star(ctx, cx, cy, r, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr2 = i % 2 ? r * 0.45 : r;
    ctx.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

/** canvas → PNG の Blob */
export const toBlob = (cv) => new Promise((res) => cv.toBlob((b) => res(b), 'image/png'));

/** 画像で保存する：共有の板が使えればそれ（iPhone・iPad では「画像を保存」）・使えなければダウンロード。
 *  → 'shared'（共有の板で何か選んだ）・'saved'（ダウンロードした）・'cancel'（やめた）・'fail' */
export async function save(cv, fileName) {
  const blob = await toBlob(cv);
  if (!blob) return 'fail';
  const file = new File([blob], fileName, { type: 'image/png' });
  const touch = matchMedia('(pointer: coarse)').matches;   // スマホ・タブレットは共有の板（写真に保存できる）。PC はダウンロード
  if (touch && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'XEVARION II ID カード' });
      return 'shared';
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancel';
    }
  }
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return 'saved';
  } catch { return 'fail'; }
}

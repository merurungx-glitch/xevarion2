/* ============================================================
   MagiLex — mcl-phy-fig2.js（物理の基礎セット1〜7の図・2026-12-07 新規。★ 2026-12-09 標準セット1 の第1・2問の図も）
   ・MCLFig.add(名前, 関数) で登録する（問題の fig / sfig に名前を書く）。どれもここで描いたもの。
   ・色は CSS（.fig の中のクラス）で決める＝ダークでも読める。
   ============================================================ */
(function () {
  "use strict";
  const F = window.MCLFig;
  if (!F || !F.add) return;
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const T = (x, y, s, c, a) => '<text x="' + f1(x) + '" y="' + f1(y) + '" class="' + (c || "tx") + '"' + (a ? ' text-anchor="' + a + '"' : "") + ">" + s + "</text>";
  const L = (x1, y1, x2, y2, c, ex) => '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" class="' + c + '"' + (ex || "") + "/>";
  const P = (d, c, ex) => '<path d="' + d + '" class="' + c + '" fill="none"' + (ex || "") + "/>";
  const C = (x, y, r, c) => '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + r + '" class="' + c + '"/>';
  const R = (x, y, w, h, c, rx) => '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + w + '" height="' + h + '" class="' + c + '"' + (rx ? ' rx="' + rx + '"' : "") + "/>";
  const svg = (w, h, label, body) => '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + label + '">' + body + "</svg>";
  function head(x, y, ang, s) {
    s = s || 7;
    const a1 = ang + Math.PI * 0.85, a2 = ang - Math.PI * 0.85;
    return '<path d="M' + f1(x) + " " + f1(y) + "L" + f1(x + s * Math.cos(a1)) + " " + f1(y + s * Math.sin(a1)) + "L" + f1(x + s * Math.cos(a2)) + " " + f1(y + s * Math.sin(a2)) + 'z" class="ah"/>';
  }
  const arrow = (x1, y1, x2, y2, c) => L(x1, y1, x2, y2, c || "ar") + head(x2, y2, Math.atan2(y2 - y1, x2 - x1));
  /* 両はしに矢じりのある寸法線 */
  const dim = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1); return L(x1, y1, x2, y2, "ar") + head(x2, y2, a, 6) + head(x1, y1, a + Math.PI, 6); };
  const it = (s) => '<tspan font-style="italic">' + s + "</tspan>";
  const sub = (s) => '<tspan font-size="8" dy="3">' + s + '</tspan><tspan dy="-3" font-size="4"> </tspan>';
  const sup = (s) => '<tspan font-size="8" dy="-4">' + s + '</tspan><tspan dy="4" font-size="4"> </tspan>';
  const line = (fn, a, b, n) => { let d = ""; for (let i = 0; i <= n; i++) { const p = fn(a + (b - a) * i / n); d += (i ? "L" : "M") + f1(p[0]) + " " + f1(p[1]); } return d; };
  const el = (x, y) => C(x, y, 6, "aL") + T(x, y + 3.6, "−", "tx b", "middle");
  const bout = (x, y) => C(x, y, 5, "bx2") + C(x, y, 1.7, "el");   /* 裏から表の向き ⊙ */
  const axes = (x0, y0, x1, y1) => P("M" + x0 + " " + y0 + "H" + x1, "ax") + head(x1 + 2, y0, 0) + P("M" + x0 + " " + y0 + "V" + y1, "ax") + head(x0, y1 - 2, -Math.PI / 2);
  /* 回路の部品 */
  const ac = (x, y) => C(x, y, 13, "bx2") + P("M" + (x - 7) + " " + y + "q3.5 -8 7 0t7 0", "ar");
  const resV = (x, y, h) => R(x - 8, y, 16, h, "bx2");
  const resH = (x, y, w) => R(x, y - 8, w, 16, "bx2");
  const coilV = (x, y1, y2, n) => { const r = (y2 - y1) / (2 * n); let d = "M" + x + " " + y1; for (let i = 0; i < n; i++) d += "a" + r + " " + r + " 0 0 1 0 " + 2 * r; return P(d, "wire"); };
  const coilH = (x1, x2, y, n) => { const r = (x2 - x1) / (2 * n); let d = "M" + x1 + " " + y; for (let i = 0; i < n; i++) d += "a" + r + " " + r + " 0 0 1 " + 2 * r + " 0"; return P(d, "wire"); };
  const capV = (x, y) => L(x - 13, y - 4, x + 13, y - 4, "wire") + L(x - 13, y + 4, x + 13, y + 4, "wire");   /* 縦の線の途中 */
  const capH = (x, y) => L(x - 4, y - 13, x - 4, y + 13, "wire") + L(x + 4, y - 13, x + 4, y + 13, "wire");   /* 横の線の途中 */
  const W = (d) => P(d, "wire");

  /* ══ eef・ebf：電場（磁場）の中に入る電子。どちらも y の正の側へ曲がる ══ */
  function field(kind) {
    const ox = 62, oy = 112, w = 160;
    let g = R(ox, 26, w, 142, "bx", 6);
    if (kind === "e") [92, 142, 192].forEach((x) => { g += L(x, 34, x, 160, "gd") + head(x, 162, Math.PI / 2); });
    else [[92, 46], [142, 46], [192, 46], [92, 150], [142, 150], [192, 150], [142, 92], [92, 92]].forEach((p) => { g += bout(p[0], p[1]); });
    g += T(206, 42, it(kind === "e" ? "E" : "B"), "lb hl", "middle");
    g += P("M20 " + oy + "H318", "ax") + head(320, oy, 0) + P("M" + ox + " 178V14", "ax") + head(ox, 12, -Math.PI / 2);
    let d, y1, k;
    if (kind === "e") { d = line((t) => [ox + t, oy - 46 * (t / w) * (t / w)], 0, w, 40); y1 = oy - 46; k = 2 * 46 / w; }
    else { const r = 300; d = line((t) => [ox + t, oy - (r - Math.sqrt(r * r - t * t))], 0, w, 40); y1 = oy - (r - Math.sqrt(r * r - w * w)); k = w / Math.sqrt(r * r - w * w); }
    g += P(d, "ls") + L(ox + w, y1, ox + w + 60, y1 - 60 * k, "ls") + head(ox + w + 64, y1 - 64 * k, Math.atan2(-k, 1), 9);
    g += arrow(24, oy, 50, oy) + T(34, oy - 8, it("v") + sub("0"), "tx b", "middle") + el(ox, oy);
    g += T(ox - 8, oy + 17, "O", "tx s", "end") + T(322, oy + 15, it("x"), "lb", "end") + T(ox - 8, 22, it("y"), "lb", "end");
    g += dim(ox, 184, ox + w, 184) + T(ox + w / 2, 200, it("l"), "lb", "middle");
    return svg(340, 206, kind === "e" ? "電場の中に入る電子" : "磁場の中に入る電子", g);
  }
  F.add("eef", () => field("e"));
  F.add("ebf", () => field("b"));

  /* ══ cray：陰極線と磁場（a・b・c の道すじ） ══ */
  F.add("cray", function () {
    let g = R(12, 22, 316, 130, "bx2", 40);
    g += R(34, 70, 7, 34, "el", 2) + T(26, 60, "陰極（−）", "tx s");
    [[168, 48], [204, 48], [240, 48], [168, 126], [204, 126], [240, 126]].forEach((p) => { g += bout(p[0], p[1]); });
    g += L(44, 87, 150, 87, "ls") + head(106, 87, 0, 9);
    g += P("M150 87Q220 86 296 46", "ld") + P("M150 87H300", "ld") + P("M150 87Q220 88 296 128", "ld");
    g += T(304, 46, "a", "lb") + T(308, 91, "b", "lb") + T(304, 136, "c", "lb");
    g += T(204, 168, "⊙：磁場（裏から表の向き）", "tx s", "middle");
    return svg(340, 176, "陰極線と磁場", g);
  });

  /* ══ defl：偏向板（F 上・正／G 下・負）と蛍光面 ══ */
  F.add("defl", function () {
    const y0 = 96, xa = 72, xb = 172, xs = 298;
    const y1 = y0 - 13, k = 0.26, ys = y1 - k * (xs - xb);
    let g = R(xa, 54, xb - xa, 7, "el", 2) + R(xa, 131, xb - xa, 7, "el", 2);
    g += T(xa + 10, 48, "F（正）", "tx s") + T(xa + 10, 151, "G（負）", "tx s");
    [104, 150].forEach((x) => { g += L(x, 64, x, 126, "gd") + head(x, 128, Math.PI / 2); });
    g += T(158, 120, it("E"), "tx b");
    g += L(20, y0, xs, y0, "gd") + arrow(26, y0, 56, y0) + T(40, y0 - 8, it("v") + sub("0"), "tx b", "middle");
    g += P(line((t) => [xa + t, y0 - 13 * (t / 100) * (t / 100)], 0, 100, 30), "ls") + L(xb, y1, xs, ys, "ls") + C(xs, ys, 3.6, "pt") + el(xa - 8, y0);
    g += L(xs, 24, xs, 150, "wire") + T(xs, 18, "蛍光面", "tx s", "middle");
    g += dim(xs + 14, y0, xs + 14, ys) + T(xs + 20, (y0 + ys) / 2 + 4, it("y") + sub("s"), "lb");
    g += dim(xa, 162, xb, 162) + T((xa + xb) / 2 - 20, 176, it("l"), "lb", "middle");
    g += L((xa + xb) / 2, 140, (xa + xb) / 2, 194, "gd") + dim((xa + xb) / 2, 188, xs, 188) + T((xa + xb) / 4 + xs / 2, 203, it("L"), "lb", "middle");
    return svg(340, 208, "電子の比電荷を測る装置", g);
  });

  /* ══ ebscr：電場（と磁場）の領域と、すぐ右の蛍光面 ══ */
  F.add("ebscr", function () {
    const y0 = 104, xa = 70, xb = 206;
    let g = R(xa, 34, xb - xa, 128, "bx", 6);
    [104, 138, 172].forEach((x) => { g += L(x, 42, x, 154, "gd") + head(x, 156, Math.PI / 2); });
    g += T(190, 50, it("E"), "lb hl", "middle");
    g += L(20, y0, xb, y0, "gd") + arrow(24, y0, 56, y0) + T(40, y0 - 8, it("v") + sub("0"), "tx b", "middle");
    g += P(line((t) => [xa + t, y0 - 40 * (t / (xb - xa)) * (t / (xb - xa))], 0, xb - xa, 30), "ls") + C(xb, y0 - 40, 3.6, "pt") + el(xa - 6, y0);
    g += L(xb, 26, xb, 170, "wire") + T(xb, 20, "蛍光面", "tx s", "middle") + T(xb + 8, y0 + 4, "O", "lb");
    g += dim(xa, 176, xb, 176) + T((xa + xb) / 2, 192, it("l"), "lb", "middle");
    /* 座標軸 */
    g += arrow(270, 124, 270, 70) + arrow(270, 124, 322, 124) + bout(270, 124);
    g += T(262, 76, it("y"), "lb", "end") + T(322, 140, it("z"), "lb", "end") + T(260, 142, it("x"), "lb", "end") + T(286, 158, "（裏から表）", "tx s", "middle");
    return svg(340, 198, "電場の領域と蛍光面", g);
  });

  /* ══ vnu：振動数 ν と阻止電圧 V₀（横軸 4.5×10^14 Hz・縦軸 −1.8 V）══ */
  F.add("vnu", function () {
    const ox = 60, oy = 118, nx = 168, k = 66 / (nx - ox);
    let g = P("M" + ox + " " + oy + "H304", "ax") + head(306, oy, 0) + P("M" + ox + " 206V20", "ax") + head(ox, 18, -Math.PI / 2);
    g += L(ox, oy + 66, nx, oy, "ld") + L(nx, oy, 292, oy - k * (292 - nx), "ls") + C(ox, oy + 66, 3.4, "pt") + C(nx, oy, 3.4, "pt");
    g += T(nx - 2, oy + 17, "4.5×10" + sup("14") + "Hz", "tx") + T(ox - 6, oy + 70, "−1.8 V", "tx", "end") + T(ox - 6, oy + 4, "0", "tx s", "end");
    g += T(306, oy + 18, "振動数 " + it("ν"), "tx b", "end") + T(ox + 10, 24, "阻止電圧 " + it("V") + sub("0"), "tx b");
    return svg(330, 214, "振動数と阻止電圧のグラフ", g);
  });

  /* ══ ivc：陽極の電位 V と電流 I ══ */
  F.add("ivc", function () {
    const ox = 140, oy = 150;
    let g = P("M20 " + oy + "H298", "ax") + head(300, oy, 0) + P("M" + ox + " 168V24", "ax") + head(ox, 22, -Math.PI / 2);
    g += L(ox, 52, 296, 52, "gd") + T(ox - 6, 56, it("I") + sub("0"), "tx b", "end");
    let d = "M24 " + oy + "H72";
    for (let i = 1; i <= 60; i++) { const x = 72 + i * (292 - 72) / 60, u = (x - 72) / 24; d += "L" + f1(x) + " " + f1(oy - (oy - 52) * (1 - (1 + u) * Math.exp(-u))); }
    g += P(d, "ls") + L(72, oy - 4, 72, oy + 4, "ax") + T(72, oy + 18, "−" + it("V") + sub("0"), "tx b", "middle");
    g += T(ox - 7, oy + 15, "O", "tx s", "end") + T(304, oy + 18, "電位 " + it("V"), "tx b", "end") + T(ox + 10, 28, "電流 " + it("I"), "tx b");
    return svg(320, 176, "電位と電流のグラフ", g);
  });

  /* ══ xspec：X線の波長と強さ ══ */
  F.add("xspec", function () {
    const ox = 50, oy = 164, x1 = 96, x2 = 152, x3 = 184;
    const fn = (x) => { const u = x - x1; if (u <= 0) return 0; return 54 * (u / 46) * Math.exp(1 - u / 46) + 62 * Math.exp(-Math.pow((x - x2) / 2.6, 2)) + 88 * Math.exp(-Math.pow((x - x3) / 2.6, 2)); };
    let g = axes(ox, oy, 304, 22);
    g += P(line((x) => [x, oy - fn(x)], x1, 296, 400), "ls");
    g += L(x2, oy, x2, oy - 58, "gd") + L(x3, oy, x3, oy - 58, "gd");
    [[x1, "1"], [x2, "2"], [x3, "3"]].forEach((p) => { g += L(p[0], oy - 3, p[0], oy + 3, "ax") + T(p[0], oy + 17, it("λ") + sub(p[1]), "tx b", "middle"); });
    g += T(306, oy + 17, "波長", "tx b", "end") + T(ox + 10, 28, "X線の強さ", "tx b") + T(ox - 6, oy + 13, "O", "tx s", "end");
    return svg(330, 188, "X線の波長と強さ", g);
  });

  /* ══ compt：正面から当たるコンプトン効果 ══ */
  F.add("compt", function () {
    const wave = (x, y, n, dir) => { let d = "M" + x + " " + y; for (let i = 0; i < n; i++) d += "q" + 4 * dir + " -7 " + 8 * dir + " 0t" + 8 * dir + " 0"; return P(d, "ls", ' style="stroke-width:2.2"'); };
    let g = T(14, 22, "当たる前", "tx b") + T(184, 22, "当たったあと", "tx b") + L(170, 12, 170, 128, "gd");
    g += L(16, 100, 154, 100, "gd") + head(158, 100, 0, 6) + T(160, 116, it("x"), "tx b", "end");
    g += wave(24, 70, 3, 1) + head(82, 70, 0, 9) + T(48, 54, "X線 " + it("λ"), "tx", "middle") + el(124, 70) + T(124, 92, "電子（静止）", "tx s", "middle");
    g += L(184, 100, 322, 100, "gd") + head(326, 100, 0, 6) + T(328, 116, it("x"), "tx b", "end");
    g += wave(246, 70, 3, -1) + head(188, 70, Math.PI, 9) + T(216, 54, "X線 " + it("λ") + "′", "tx", "middle") + el(270, 70) + arrow(278, 70, 314, 70) + T(298, 60, it("v"), "tx b", "middle") + T(276, 92, "電子", "tx s", "middle");
    return svg(340, 130, "X線と電子の衝突", g);
  });

  /* ══ brg：2枚の結晶面での反射（θ＝32°で描く）══ */
  F.add("brg", function () {
    const th = 32 * Math.PI / 180, s = Math.sin(th), c = Math.cos(th), ax = 170, y1 = 96, d = 58, y2 = y1 + d, len = 128;
    let g = "";
    [y1, y2].forEach((y) => { g += L(14, y, 326, y, "gd"); for (let x = 20; x <= 326; x += 30) g += C(x, y, 3.6, "el"); });
    [[y1, len], [y2, len + d * s]].forEach((p) => {
      const y = p[0], n = p[1];
      g += L(ax - n * c, y - n * s, ax, y, "ls") + L(ax, y, ax + n * c, y - n * s, "ls");
      g += head(ax - n * c * 0.5, y - n * s * 0.5, th, 9) + head(ax + n * c * 0.72, y - n * s * 0.72, -th, 9);
    });
    /* 経路の差（d sin θ ×2）と垂線 */
    const fx = d * s * c, fy = d * s * s;
    g += L(ax, y1, ax - fx, y2 - fy, "gd") + L(ax, y1, ax + fx, y2 - fy, "gd") + L(ax, y1, ax, y2, "gd");
    g += L(ax - fx, y2 - fy, ax, y2, "ls2") + L(ax, y2, ax + fx, y2 - fy, "ls2");
    g += P("M" + f1(ax - 44) + " " + y1 + "A44 44 0 0 1 " + f1(ax - 44 * c) + " " + f1(y1 - 44 * s), "ar") + T(ax - 58, y1 - 10, it("θ"), "lb", "middle");
    g += dim(300, y1 + 3, 300, y2 - 3) + T(308, (y1 + y2) / 2 + 4, it("d"), "lb");
    g += T(28, y2 + 20, "結晶面", "tx s");
    return svg(340, 178, "結晶面での反射", g);
  });

  /* ══ hatom：水素原子の模型 ══ */
  F.add("hatom", function () {
    const x = 170, y = 100, r = 74, a = -0.7;
    const ex = x + r * Math.cos(a), ey = y + r * Math.sin(a);
    let g = '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" class="gd"/>';
    g += L(x, y, ex, ey, "gd") + T((x + ex) / 2 - 4, (y + ey) / 2 - 8, it("r"), "lb", "middle");
    g += C(x, y, 10, "aC") + T(x, y + 4, "＋", "tx b w", "middle") + T(x, y + 26, "原子核（＋" + it("e") + "）", "tx s", "middle");
    g += arrow(ex, ey, ex + 44 * Math.sin(a), ey - 44 * Math.cos(a)) + T(ex + 44 * Math.sin(a) - 12, ey - 44 * Math.cos(a) + 2, it("v"), "lb", "middle");
    g += el(ex, ey) + T(ex + 12, ey + 4, "電子（" + it("m") + "、−" + it("e") + "）", "tx s");
    return svg(340, 190, "水素原子の模型", g);
  });

  /* ══ balmer：バルマー系列の線スペクトル ══ */
  F.add("balmer", function () {
    const X = (w) => 30 + (w - 3.5) / 3.5 * 280;
    let g = R(X(3.5), 34, 280, 60, "bx", 4);
    [[6.56, 1], [4.86, 1], [4.34, 1], [4.1, 2], [3.97, 3], [3.89, 3], [3.835, 3], [3.8, 3]].forEach((p) => { g += L(X(p[0]), 34, X(p[0]), 94, p[1] === 3 ? "ax" : "ls", p[1] === 3 ? ' style="stroke-width:1"' : ""); });
    g += T(X(6.56), 28, "6.56", "tx b", "middle") + T(X(4.86), 28, "4.86", "tx b", "middle") + T(X(4.34) + 4, 28, "4.34", "tx b", "middle") + T(X(4.1) - 4, 28, "？", "tx b c2", "middle");
    g += P("M" + X(3.5) + " 112H" + X(7), "ax") + head(X(7) + 4, 112, 0);
    [4, 5, 6].forEach((w) => { g += L(X(w), 109, X(w), 115, "ax") + T(X(w), 128, String(w), "tx s", "middle"); });
    g += T(X(7) + 4, 128, "波長〔×10" + sup("−7") + "m〕", "tx s", "end");
    return svg(340, 136, "水素原子のスペクトル（バルマー系列）", g);
  });

  /* ══ mspec：質量分析器 ══ */
  F.add("mspec", function () {
    let g = R(40, 42, 112, 7, "el", 2) + R(40, 105, 112, 7, "el", 2) + T(46, 36, "負の極板", "tx s") + T(46, 127, "正の極板", "tx s");
    [66, 100, 134].forEach((x) => { g += L(x, 102, x, 54, "gd") + head(x, 52, -Math.PI / 2); });
    g += T(144, 98, it("E"), "tx b");
    g += L(176, 14, 176, 70, "wire") + L(176, 84, 176, 206, "wire");
    g += L(14, 77, 176, 77, "ls") + head(34, 77, 0, 9) + P("M176 77A52 52 0 0 1 176 181", "ls") + head(228, 132, Math.PI / 2, 9) + C(177, 181, 3.6, "pt");
    g += C(14, 77, 6, "aC") + T(14, 80.6, "＋", "tx w b", "middle") + T(14, 66, "イオン", "tx s", "middle");
    g += dim(162, 79, 162, 180) + T(154, 146, it("l"), "lb", "end");
    g += T(96, 20, "領域 I", "tx b", "middle") + T(262, 30, "領域 II", "tx b", "middle");
    g += T(96, 160, "（電場と磁場）", "tx s", "middle") + T(262, 46, "（磁場だけ）", "tx s", "middle");
    return svg(340, 212, "質量分析器", g);
  });

  /* ══ rays：電場の中の放射線 ══ */
  F.add("rays", function () {
    let g = R(54, 24, 9, 130, "cC", 2) + R(277, 24, 9, 130, "cA", 2) + T(44, 92, "＋", "tx b", "middle") + T(298, 92, "−", "tx b", "middle");
    g += R(140, 172, 60, 30, "el", 4) + R(166, 172, 8, 20, "aL", 1) + T(132, 192, "鉛の箱", "tx s", "end") + C(170, 192, 4, "pt");
    g += P("M170 172C168 130 138 92 82 74", "ls") + head(78, 73, Math.PI + 0.28, 9);
    g += P("M170 172V22", "ls2") + head(170, 18, -Math.PI / 2, 9);
    g += P("M170 172C172 120 190 74 226 34", "ldd") + head(229, 30, -0.86, 9);
    g += T(84, 64, "A", "lb", "middle") + T(182, 28, "B", "lb") + T(238, 42, "C", "lb");
    return svg(340, 208, "電場の中の放射線", g);
  });

  /* ══ half8：半減期のグラフ（8.0 日）══ */
  F.add("half8", function () {
    const ox = 48, oy = 166, X = (t) => ox + t * 250 / 26, Y = (r) => oy - r * 134;
    let g = "";
    for (let t = 0; t <= 24; t += 2) g += L(X(t), Y(1), X(t), oy, t % 4 ? "gl" : "gm");
    for (let r = 0; r <= 10; r++) g += L(ox, Y(r / 10), X(25), Y(r / 10), r % 5 ? "gl" : "gm");
    g += axes(ox, oy, 306, 22) + P(line((t) => [X(t), Y(Math.pow(0.5, t / 8))], 0, 25.4, 80), "ls");
    [4, 8, 12, 16, 20, 24].forEach((t) => { g += T(X(t), oy + 14, String(t), "tx s", "middle"); });
    [["0", 0], ["0.5", 0.5], ["1.0", 1]].forEach((p) => { g += T(ox - 5, Y(p[1]) + 4, p[0], "tx s", "end"); });
    g += T(308, oy + 28, "時間〔日〕", "tx b", "end") + T(ox + 8, 22, "残っている割合", "tx b");
    return svg(330, 198, "残っている原子核の割合のグラフ", g);
  });

  /* ══ bind：核子1個あたりの結合エネルギー ══ */
  F.add("bind", function () {
    const ox = 46, oy = 176, X = (a) => ox + a * 258 / 250, Y = (e) => oy - e * 16.2;
    const pts = [[2, 1.1], [3, 2.7], [4, 7.1], [12, 7.7], [20, 8.0], [40, 8.5], [56, 8.8], [80, 8.7], [120, 8.5], [160, 8.2], [200, 7.9], [235, 7.6]];
    let g = "";
    [2, 4, 6, 8].forEach((e) => { g += L(ox, Y(e), X(246), Y(e), "gm") + T(ox - 5, Y(e) + 4, String(e), "tx s", "end"); });
    [50, 100, 150, 200].forEach((a) => { g += L(X(a), oy - 3, X(a), oy + 3, "ax") + T(X(a), oy + 14, String(a), "tx s", "middle"); });
    g += axes(ox, oy, 310, 16);
    let d = "M" + f1(X(2)) + " " + f1(Y(1.1)) + "L" + f1(X(3)) + " " + f1(Y(2.7)) + "L" + f1(X(4)) + " " + f1(Y(7.1));
    d += "C" + f1(X(7)) + " " + f1(Y(6.2)) + " " + f1(X(8)) + " " + f1(Y(7.2)) + " " + f1(X(12)) + " " + f1(Y(7.7));
    d += "C" + f1(X(24)) + " " + f1(Y(8.4)) + " " + f1(X(40)) + " " + f1(Y(8.8)) + " " + f1(X(58)) + " " + f1(Y(8.8));
    d += "C" + f1(X(110)) + " " + f1(Y(8.7)) + " " + f1(X(170)) + " " + f1(Y(8.2)) + " " + f1(X(240)) + " " + f1(Y(7.55));
    g += P(d, "ls", ' style="stroke-width:2.2"');
    pts.forEach((p) => { if ([2, 3, 4, 12, 56, 235].indexOf(p[0]) >= 0) g += C(X(p[0]), Y(p[1]), 3.2, "pt"); });
    g += T(X(2) + 8, Y(1.1) + 4, "²H（1.1）", "tx") + T(X(3) + 8, Y(2.7) + 4, "³H（2.7）", "tx") + T(X(4) + 10, Y(6.4), "⁴He（7.1）", "tx") + T(X(12) + 12, Y(7.3), "¹²C（7.7）", "tx");
    g += T(X(56), Y(8.8) - 6, "⁵⁶Fe", "tx s", "middle") + T(X(235) - 2, Y(8.2), "²³⁵U", "tx s", "middle");
    g += T(312, oy + 28, "質量数", "tx b", "end") + T(ox + 8, 14, "核子1個あたりの結合エネルギー〔MeV〕", "tx s");
    return svg(330, 208, "核子1個あたりの結合エネルギー", g);
  });

  /* ══ diode：交流電源・スイッチ・ダイオード・抵抗 ══ */
  F.add("diode", function () {
    let g = W("M56 88V42H106") + W("M56 114V166H262V142") + W("M160 26H262V100") + W("M160 64H196") + W("M220 64H262");
    g += ac(56, 101) + T(34, 105, it("V"), "lb", "end");
    g += C(110, 42, 3.4, "pt") + C(157, 26, 3.4, "ptw") + C(157, 64, 3.4, "ptw") + L(110, 42, 152, 32, "ar", ' style="stroke-width:2.6"');
    g += T(154, 17, "a", "lb", "middle") + T(154, 82, "b", "lb", "middle") + T(122, 62, "スイッチ", "tx s", "middle");
    g += '<path d="M197 54L219 64L197 74z" class="bx2"/>' + L(220, 53, 220, 75, "wire") + T(208, 92, "ダイオード", "tx s", "middle");
    g += C(262, 64, 3, "el") + resV(262, 100, 42) + T(278, 125, it("R"), "lb");
    return svg(320, 180, "ダイオードをふくむ交流回路", g);
  });

  /* ══ half2：a と b の電流（解説の図）══ */
  F.add("half2", function () {
    const one = (y, half, lb) => {
      const X = (t) => 60 + t * 82, Y = (t) => { const v = Math.sin(2 * Math.PI * t); return y - 30 * (half ? Math.max(0, v) : v); };
      return L(52, y, 318, y, "ax") + head(322, y, 0, 6) + P(line((t) => [X(t), Y(t)], 0, 3, 180), half ? "ls2" : "ls") + T(44, y + 4, lb, "tx b", "end");
    };
    return svg(330, 170, "スイッチ a と b のときの電流", one(46, false, "a") + one(130, true, "b") + T(322, 164, "時間", "tx s", "end"));
  });

  /* ══ gen：磁場の中で回るコイル（軸の方向から見たところ）══ */
  F.add("gen", function () {
    const x = 170, y = 98, h = 60, a = 33 * Math.PI / 180;
    const ax = x + h * Math.cos(a), ay = y - h * Math.sin(a), dx = x - h * Math.cos(a), dy = y + h * Math.sin(a);
    let g = R(10, 34, 40, 128, "cC", 6) + T(30, 104, "N", "lb", "middle") + R(290, 34, 40, 128, "cA", 6) + T(310, 104, "S", "lb", "middle");
    [44, 152].forEach((yy) => { g += L(58, yy, 278, yy, "gd") + head(282, yy, 0); });
    g += L(58, y, 278, y, "gd") + head(282, y, 0) + T(266, y - 8, it("B"), "lb", "middle");
    g += L(ax, ay, dx, dy, "ls", ' style="stroke-width:4"') + C(ax, ay, 5.5, "aC") + C(dx, dy, 5.5, "aC") + C(x, y, 4, "pt");
    g += T(ax + 10, ay - 4, "辺 AB", "tx b") + T(dx - 10, dy + 14, "辺 CD", "tx b", "end") + T(x + 4, y + 18, "軸", "tx s");
    g += P("M" + (x + 34) + " " + y + "A34 34 0 0 0 " + f1(x + 34 * Math.cos(a)) + " " + f1(y - 34 * Math.sin(a)), "ar") + T(x + 50, y - 8, it("ωt"), "tx b", "middle");
    /* 回る向き */
    const r = 74, b1 = 1.15, b2 = 1.75;
    g += P("M" + f1(x + r * Math.cos(b1)) + " " + f1(y - r * Math.sin(b1)) + "A" + r + " " + r + " 0 0 0 " + f1(x + r * Math.cos(b2)) + " " + f1(y - r * Math.sin(b2)), "ar") + head(x + r * Math.cos(b2) - 3, y - r * Math.sin(b2) + 0.6, Math.PI - 0.15, 8) + T(x, 18, it("ω"), "lb", "middle");
    g += T(x - 34, y + 12, it("b"), "lb hl", "middle");
    return svg(340, 190, "磁場の中で回るコイル", g);
  });

  /* ══ trans：変圧器と送電線 ══ */
  F.add("trans", function () {
    let g = '<path d="M118 36H226V152H118zM144 62H200V126H144z" class="cM" fill-rule="evenodd" style="stroke-dasharray:none"/>';
    const coil = (x, n) => { let d = ""; for (let i = 0; i < n; i++) { const yy = 70 + i * (48 / (n - 1)); d += "M" + (x - 18) + " " + f1(yy + 2) + "L" + (x + 18) + " " + f1(yy - 4); } return P(d, "ls", ' style="stroke-width:2.4"'); };
    g += coil(131, 5) + coil(213, 8);
    g += W("M113 72H54V81") + W("M113 120H54V107") + ac(54, 94) + T(34, 98, it("V") + sub("1"), "lb", "end") + arrow(72, 60, 98, 60) + T(85, 52, it("I") + sub("1"), "tx b", "middle");
    g += W("M231 70H286V76") + W("M231 120H286V112") + resV(286, 76, 36) + T(302, 98, it("R"), "lb") + arrow(244, 58, 270, 58) + T(257, 50, it("I") + sub("2"), "tx b", "middle");
    g += T(106, 170, "1次コイル " + it("N") + sub("1"), "tx", "middle") + T(240, 170, "2次コイル " + it("N") + sub("2"), "tx", "middle") + T(172, 98, "鉄しん", "tx s", "middle") + T(300, 132, "送電線", "tx s", "middle");
    return svg(340, 178, "変圧器", g);
  });

  /* ══ lgraph：コイルの電圧と電流 ══ */
  F.add("lgraph", function () {
    const ox = 56, oy = 94, X = (t) => ox + t * 210 / 0.75, wv = 2 * Math.PI / 0.5;
    let g = P("M" + ox + " " + oy + "H302", "ax") + head(304, oy, 0) + P("M" + ox + " 176V16", "ax") + head(ox, 14, -Math.PI / 2);
    g += L(ox, oy - 62, X(0.14), oy - 62, "gd") + L(ox, oy - 38, X(0.28), oy - 38, "gd") + L(X(0.5), oy, X(0.5), oy + 8, "ax") + L(X(0.25), oy - 4, X(0.25), oy + 4, "ax");
    g += P(line((t) => [X(t), oy - 62 * Math.sin(wv * t)], 0, 0.78, 160), "ls") + P(line((t) => [X(t), oy + 38 * Math.cos(wv * t)], 0, 0.78, 160), "ld");
    g += T(ox - 5, oy - 58, "100 V", "tx", "end") + T(ox - 5, oy - 32, "0.20 A", "tx", "end") + T(X(0.5) - 1, oy - 6, "0.50 s", "tx", "end") + T(ox - 5, oy + 13, "O", "tx s", "end");
    g += T(X(0.125) - 2, oy - 68, "電圧", "tx b c1", "middle") + T(X(0.25) + 18, oy - 44, "電流", "tx b c2", "middle") + T(304, oy + 16, "時間", "tx s", "end");
    return svg(320, 182, "コイルの電圧と電流のグラフ", g);
  });

  /* ══ acp：並列の交流回路（R・L・C）／lcp：L と C だけ ══ */
  function para(list) {
    const n = list.length, x0 = 50, xs = list.map((_, i) => 130 + i * (n === 3 ? 76 : 110)), xe = xs[n - 1];
    let g = W("M" + x0 + " 72V30H" + xe) + W("M" + x0 + " 98V146H" + xe) + ac(x0, 85) + T(x0 - 18, 89, it("V"), "lb", "end");
    list.forEach((k, i) => {
      const x = xs[i];
      if (k === "R") g += W("M" + x + " 30V66") + W("M" + x + " 106V146") + resV(x, 66, 40) + T(x + 14, 90, it("R"), "lb");
      if (k === "L") g += W("M" + x + " 30V62") + W("M" + x + " 110V146") + coilV(x, 62, 110, 4) + T(x + 16, 90, it("L"), "lb");
      if (k === "C") g += W("M" + x + " 30V82") + W("M" + x + " 90V146") + capV(x, 86) + T(x + 20, 90, it("C"), "lb");
      g += arrow(x - 10, 40, x - 10, 60) + T(x - 15, 54, it("I") + sub(k), "tx", "end");
      if (i < n - 1) g += C(x, 30, 3, "el") + C(x, 146, 3, "el");
    });
    if (n === 2) g += arrow(74, 22, 98, 22) + T(86, 15, it("I"), "tx b", "middle");
    return svg(340, 160, "並列の交流回路", g);
  }
  F.add("acp", () => para(["R", "L", "C"]));
  F.add("lcp", () => para(["L", "C"]));

  /* ══ rlc：直列の交流回路 ══ */
  F.add("rlc", function () {
    let g = W("M157 126H40V46H66") + W("M112 46H140") + W("M196 46H242") + W("M250 46H300V126H183") + ac(170, 126);
    g += resH(66, 46, 46) + coilH(140, 196, 46, 4) + capH(246, 46);
    g += T(89, 32, it("R"), "lb", "middle") + T(168, 30, it("L"), "lb", "middle") + T(246, 26, it("C"), "lb", "middle");
    g += T(89, 72, it("V") + sub("R"), "tx", "middle") + T(168, 66, it("V") + sub("L"), "tx", "middle") + T(246, 76, it("V") + sub("C"), "tx", "middle");
    g += arrow(40, 104, 40, 78) + T(32, 94, it("I"), "lb", "end") + T(170, 152, "交流電源", "tx s", "middle");
    return svg(340, 160, "直列の交流回路", g);
  });

  /* ══ lcosc：電気振動の回路 ══ */
  F.add("lcosc", function () {
    let g = W("M64 84V36H128") + W("M64 96V152H286V118") + W("M286 70V36H216") + W("M172 58V96") + W("M172 104V152");
    g += L(50, 84, 78, 84, "wire") + L(57, 96, 71, 96, "wire") + T(44, 94, it("V"), "lb", "end") + T(64, 170, "電池", "tx s", "middle");
    g += capV(172, 100) + T(192, 104, it("C"), "lb") + coilV(286, 70, 118, 4) + T(304, 98, it("L"), "lb");
    g += C(172, 58, 3.4, "pt") + C(131, 36, 3.4, "ptw") + C(213, 36, 3.4, "ptw") + L(172, 58, 136, 39, "ar", ' style="stroke-width:2.6"') + L(172, 58, 208, 39, "gd");
    g += T(131, 26, "a", "lb", "middle") + T(213, 26, "b", "lb", "middle") + T(172, 30, "スイッチ", "tx s", "middle") + C(172, 152, 3, "el");
    return svg(340, 176, "電気振動の回路", g);
  });

  /* ══ oscg：電気振動の電流（解説の図）══ */
  F.add("oscg", function () {
    const ox = 52, oy = 84, X = (t) => ox + t * 150;
    let g = P("M" + ox + " " + oy + "H302", "ax") + head(304, oy, 0) + P("M" + ox + " 154V18", "ax") + head(ox, 16, -Math.PI / 2);
    g += P(line((t) => [X(t), oy - 50 * Math.sin(2 * Math.PI * t)], 0, 1.5, 160), "ls");
    g += L(ox, oy - 50, X(0.25), oy - 50, "gd") + T(ox - 5, oy - 46, it("I") + sub("0"), "tx b", "end") + T(X(1) - 3, oy - 6, "0.10 s", "tx", "end") + L(X(1), oy - 3, X(1), oy + 3, "ax") + T(ox - 5, oy + 13, "O", "tx s", "end") + T(304, oy + 16, "時間", "tx s", "end") + T(ox + 8, 24, "電流", "tx b");
    return svg(320, 160, "電気振動の電流のグラフ", g);
  });

  /* ══ emw：電磁波の進む向きと電場 ══ */
  F.add("emw", function () {
    const ox = 70, oy = 98;
    let g = P("M" + ox + " " + oy + "H306", "ax") + head(308, oy, 0) + P("M" + ox + " " + oy + "V20", "ax") + head(ox, 18, -Math.PI / 2) + P("M" + ox + " " + oy + "L24 144", "ax") + head(22, 146, Math.PI * 0.75);
    g += P(line((t) => [ox + t, oy - 46 * Math.sin(2 * Math.PI * t / 120)], 0, 216, 160), "ls");
    g += arrow(ox + 30, oy, ox + 30, oy - 44) + arrow(ox + 150, oy, ox + 150, oy - 44);
    g += T(ox + 40, oy - 52, "電場", "tx b c1") + T(ox - 8, 26, it("x"), "lb", "end") + T(22, 136, it("y"), "lb", "end") + T(258, oy - 10, it("z") + "（進む向き）", "tx b") + T(ox - 6, oy + 4, "O", "tx s", "end");
    return svg(352, 158, "電磁波の進む向きと電場", g);
  });

  /* ★ 2026-12-09 標準セット1 の第1問（変圧器）・第2問（交流回路）の図 ────────────────── */
  /* ══ tfc：変圧器（2つのコイルと、電流・電圧・磁束の正の向き）／tfc:2：コイル1に電源・コイル2に抵抗 ══
     巻く向きは、I₁・I₂ が矢印の向きに流れると、どちらも Φ の矢印の向きに磁束をつくる向き（右ねじ）に描いてある */
  F.add("tfc", function (p) {
    const on = p[1] === "2";
    let g = '<path d="M124 28H256V158H124zM152 56H228V130H152z" class="cM" fill-rule="evenodd" style="stroke-dasharray:none"/>';
    const coil = (x1, x2, n) => { let d = ""; for (let i = 0; i < n; i++) { const y = 68 + i * (45 / (n - 1)); d += "M" + x1 + " " + f1(y) + "L" + x2 + " " + f1(y + 6); } return P(d, "ls", ' style="stroke-width:2.6"'); };
    g += coil(156, 120, 6) + coil(224, 260, 5);
    if (on) {
      g += W("M124 66H34V80") + W("M120 119H34V106") + ac(34, 93) + T(34, 142, it("V") + sub("0") + " cos " + it("ωt"), "tx", "middle");
      g += W("M256 66H348V74") + W("M260 119H348V112") + resV(348, 74, 38) + T(362, 97, it("R"), "lb");
    } else g += W("M124 66H72") + W("M120 119H72") + W("M256 66H308") + W("M260 119H308");
    [[69, 66, "a", -1], [69, 119, "b", -1], [311, 66, "c", 1], [311, 119, "d", 1]].forEach((t) => {
      g += C(t[0], t[1], 3.4, "ptw") + T(t[0] + t[3] * (on ? 7 : 11), t[1] + (on ? -7 : 4), t[2], "lb", t[3] < 0 ? "end" : "start");
    });
    g += arrow(88, 113, 88, 74) + T(94, 97, it("V") + sub("1"), "tx b") + arrow(292, 113, 292, 74) + T(286, 97, it("V") + sub("2"), "tx b", "end");
    g += arrow(112, 132, 84, 132) + T(98, 148, it("I") + sub("1"), "tx b", "middle") + arrow(268, 132, 296, 132) + T(282, 148, it("I") + sub("2"), "tx b", "middle");
    g += arrow(206, 42, 168, 42, "ar") + T(214, 46, "Φ", "lb") + arrow(174, 144, 212, 144, "ar") + T(166, 148, "Φ", "lb", "end");
    g += T(164, 97, it("N") + " 回", "tx") + T(216, 97, it("M") + " 回", "tx", "end") + T(98, 50, "コイル1", "tx", "middle") + T(282, 50, "コイル2", "tx", "middle") + T(190, 176, "鉄しん", "tx s", "middle");
    return svg(380, 184, "変圧器", g);
  });

  /* ══ acz:1 直列の回路／acz:2 抵抗と、コイル・コンデンサーの並列 ══ */
  function acz(k) {
    let g = ac(52, 92) + T(32, 96, it("V"), "lb", "end") + W("M52 79V42H112") + resH(112, 42, 48) + T(136, 28, it("R"), "lb", "middle") + arrow(66, 33, 96, 33) + T(81, 25, it("I"), "tx b", "middle");
    if (k === "1") g += W("M160 42H278V58") + coilV(278, 58, 106, 4) + T(297, 86, it("L"), "lb") + W("M278 106V142H184") + capH(180, 142) + T(180, 124, it("C"), "lb", "middle") + W("M176 142H52V105");
    else g += W("M160 42H292V86") + W("M216 42V64") + coilV(216, 64, 112, 4) + T(234, 92, it("L"), "lb") + W("M216 112V142") + capV(292, 90) + T(311, 94, it("C"), "lb") + W("M292 94V142H52V105") + C(216, 42, 3, "el") + C(216, 142, 3, "el");
    return svg(340, 164, k === "1" ? "直列の回路" : "コイルとコンデンサーが並列の回路", g + T(12, 18, "回路" + k, "tx b"));
  }
  F.add("acz", (p) => String(p[1] || "1,2").split(",").map(acz).join(""));

  /* ══ aczv：回路1 の電圧の関係（電流を基準にした図・解説）══ */
  F.add("aczv", function () {
    const x = 96, y = 74, r = 150, net = 54;
    let g = L(x, y, 318, y, "gd") + T(320, y - 8, "電流 " + it("I") + " の向き", "tx s", "end");
    g += arrow(x, y, x + r, y) + T(x + r - 8, y - 9, it("RI") + sub("0"), "tx b", "end");
    g += arrow(x, y, x, y - 46) + T(x - 9, y - 32, it("ωLI") + sub("0"), "tx b", "end");
    g += arrow(x, y, x, y + 100) + T(x - 9, y + 92, it("I") + sub("0") + "/" + it("ωC"), "tx b", "end");
    g += L(x + r, y, x + r, y + net, "gd") + L(x, y + net, x + r, y + net, "gd") + C(x, y + net, 2.6, "el");
    g += L(x, y, x + r - 3, y + net - 1, "ls") + '<g style="color:var(--pri)">' + head(x + r, y + net, Math.atan2(net, r), 9) + "</g>" + T(x + r + 6, y + net + 10, it("V") + sub("0"), "tx b c1");
    const a = Math.atan2(net, r);
    g += P("M" + (x + 46) + " " + y + "A46 46 0 0 1 " + f1(x + 46 * Math.cos(a)) + " " + f1(y + 46 * Math.sin(a)), "ar") + T(x + 54, y + 14, "φ", "lb");
    return svg(340, 190, "直列の回路の電圧の関係", g + T(170, 186, "電圧は、電流より φ だけおくれる（電流が φ だけ進む）", "tx s", "middle"));
  });

  /* ══ aczg：角周波数 ω と電流の最大値 I₀ のグラフ（ア・イ・ウ）══ */
  F.add("aczg", function () {
    const one = (x0, nm, fn, w0) => {
      const y0 = 108, X = (t) => x0 + t * 27;
      return axes(x0, y0, x0 + 88, 34) + P(line((t) => [X(t), y0 - 60 * fn(t)], 0.02, 3.1, 120), "ls") + (w0 ? L(X(1), y0, X(1), y0 - 60 * Math.max(fn(1), 0.02), "gd") : "") +
        T(x0 + 44, 18, nm, "tx b", "middle") + T(x0 - 4, 38, it("I") + sub("0"), "tx s", "end") + T(x0 + 92, y0 + 14, it("ω"), "tx s", "end") + T(x0 - 4, y0 + 12, "O", "tx s", "end");
    };
    const a = (t) => 1 / Math.sqrt(1 + 5 * (t - 1 / t) * (t - 1 / t));
    const b = (t) => { const v = 1 / t - t; return Math.abs(v) < 1e-6 ? 0 : 1 / Math.sqrt(1 + 0.7 / (v * v)); };
    const c = (t) => t / Math.sqrt(t * t + 1.2);
    return svg(340, 126, "角周波数と電流の最大値のグラフ", one(26, "ア", a, 1) + one(138, "イ", b, 0) + one(250, "ウ", c, 0));
  });
})();

/* ============================================================
   MagiLex — mcl-geo-fig.js（地理の資料の図・2026-12-16 新規）
   ★★ 2026-12-16 ご指定「地理の問題は、提示したプリントのような図などの材料から判断する形式がよい」
   ・問題のファイル（mcl-geo.js・mcl-geo2.js）が D.kit.G({ k: 種類, … }) で図の中身を D.GF に置き、問題の fig に "g:番号" を書く。
     ここはそれを描くだけ（MCLFig.add("g", …)）。数値は傾向をあらわす目安（問題のファイルに書いたもの）。
   ・種類 k：clim 雨温図（1〜4か所）／bar 横の棒／band 構成比の帯（100%）／line 折れ線（いくつかの系列）／
            pyr 人口ピラミッド（1〜3か国）／sc 散布図／prof 断面の模式図／reef サンゴ礁の模式図／flow 流れの図
   ・色は CSS（.fig の中の .gp・.gt・.s0〜.s6・.k1〜.k4・.gl・.gw・.gr）＝ダークでも読める（mcl.css の「地理の資料」）
   ・seg＝1月と7月を結ぶ図／multi＝図をたてに並べる（lb は図の上の見出し）
   ============================================================ */
(function () {
  "use strict";
  const F = window.MCLFig;
  if (!F || !F.add) return;
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const T = (x, y, s, c, a) => '<text x="' + f1(x) + '" y="' + f1(y) + '" class="' + (c || "tx") + '"' + (a ? ' text-anchor="' + a + '"' : "") + ">" + esc(s) + "</text>";
  const L = (x1, y1, x2, y2, c) => '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" class="' + c + '"/>';
  const R = (x, y, w, h, c, tip) => '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(Math.max(0, w)) + '" height="' + f1(Math.max(0, h)) + '" class="' + c + '">' + (tip ? "<title>" + esc(tip) + "</title>" : "") + "</rect>";
  const P = (pts, c) => '<path class="' + c + '" d="' + pts.map((p, i) => (i ? "L" : "M") + f1(p[0]) + " " + f1(p[1])).join("") + '"/>';
  const svg = (w, h, label, body) => '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + esc(label) + '">' + body + "</svg>";
  const W = 340;
  const ceilTo = (v, s) => Math.ceil(v / s) * s, floorTo = (v, s) => Math.floor(v / s) * s;

  /* ══ clim：雨温図（棒＝降水量・折れ線＝気温）。items：[{ lb, t:[12], p:[12] }] ══ */
  function clim(S) {
    const it = S.items, n = it.length;
    const tl = Math.min(-10, floorTo(Math.min(...it.flatMap((x) => x.t)), 10)), th = Math.max(30, ceilTo(Math.max(...it.flatMap((x) => x.t)), 10));
    const pm = Math.max(200, ceilTo(Math.max(...it.flatMap((x) => x.p)), 100));
    const X0 = 30, X1 = W - 30, GAP = 10, PW = (X1 - X0 - GAP * (n - 1)) / n, Y0 = S.t ? 56 : 40, Y1 = Y0 + 142;
    const ty = (v) => Y1 - (v - tl) / (th - tl) * (Y1 - Y0), py = (v) => Y1 - v / pm * (Y1 - Y0);
    let g = "";
    /* 目盛り：左＝気温・右＝降水量 */
    for (let v = tl; v <= th; v += 10) g += T(X0 - 4, ty(v) + 3.5, String(v), "tx s", "end");
    for (let k = 0; k <= 4; k++) g += T(X1 + 4, Y1 - k / 4 * (Y1 - Y0) + 3.5, String(pm * k / 4), "tx s");
    g += T(2, Y0 - 26, "気温(℃)", "tx s") + T(W - 2, Y0 - 26, "降水量(mm)", "tx s", "end");
    it.forEach((x, i) => {
      const x0 = X0 + i * (PW + GAP), bw = PW / 12;
      for (let v = tl; v <= th; v += 10) g += L(x0, ty(v), x0 + PW, ty(v), v === 0 ? "ch-m" : "ch-g");
      x.p.forEach((v, m) => { g += R(x0 + m * bw + bw * 0.14, py(v), bw * 0.72, Y1 - py(v), "gp", (m + 1) + "月 " + v + "mm"); });
      g += P(x.t.map((v, m) => [x0 + (m + 0.5) * bw, ty(v)]), "gt");
      x.t.forEach((v, m) => { g += '<circle class="gtd" cx="' + f1(x0 + (m + 0.5) * bw) + '" cy="' + f1(ty(v)) + '" r="1.9"><title>' + (m + 1) + "月 " + v + "℃</title></circle>"; });
      g += L(x0, Y1, x0 + PW, Y1, "ch-x") + L(x0, Y0, x0, Y1, "ch-x") + L(x0 + PW, Y0, x0 + PW, Y1, "ch-x");
      [1, 7, 12].forEach((m) => { g += T(x0 + (m - 0.5) * bw, Y1 + 11, String(m), "tx s", "middle"); });
      g += T(x0 + PW / 2, Y0 - 8, x.lb, "tx b", "middle");
      if (S.sum) {
        const ta = x.t.reduce((a, b) => a + b, 0) / 12, pa = x.p.reduce((a, b) => a + b, 0);
        g += T(x0 + PW / 2, Y1 + 24, "年平均 " + ta.toFixed(1) + "℃", "tx s", "middle") + T(x0 + PW / 2, Y1 + 36, "年降水量 " + Math.round(pa) + "mm", "tx s", "middle");
      }
    });
    g += T(W / 2, Y1 + (S.sum ? 50 : 24), "月（棒＝降水量・折れ線＝気温）", "tx s", "middle");
    return svg(W, Y1 + (S.sum ? 56 : 30), (S.t || "雨温図") + "。" + it.map((x) => x.lb).join("・"), (S.t ? T(4, 12, S.t, "tx b") : "") + g);
  }

  /* ══ bar：横の棒。rows：[[ラベル, 値]]・unit・max ══ */
  function bar(S) {
    const rows = S.rows, X0 = S.lw || 96, BW = W - X0 - 44, Y0 = S.t ? 30 : 10, ST = 28, B = 17;
    const max = S.max || ceilTo(Math.max(...rows.map((r) => r[1])), 10);
    let g = (S.t ? T(4, 16, S.t, "tx b") : "") + (S.unit ? T(W - 4, 16, "（" + S.unit + "）", "tx s", "end") : "");
    rows.forEach((r, i) => {
      const y = Y0 + i * ST, w = r[1] / max * BW;
      g += T(X0 - 6, y + B / 2 + 4, r[0], "tx", "end") + R(X0, y, w, B, "s" + ((S.c && S.c[i]) || 1), r[0] + " " + r[1]) + T(X0 + w + 5, y + B / 2 + 4, (S.fmt ? S.fmt(r[1]) : r[1].toLocaleString("ja-JP")), "tx b");
    });
    g += L(X0, Y0 - 5, X0, Y0 + rows.length * ST - 8, "ch-x");
    return svg(W, Y0 + rows.length * ST + (S.note ? 14 : 2), (S.t || "棒グラフ") + "。" + rows.map((r) => r[0] + " " + r[1]).join("、"), g + (S.note ? T(4, Y0 + rows.length * ST + 8, S.note, "tx s") : ""));
  }

  /* 構成比の色：「その他」は灰色（s0）、ほかは s1〜s6 */
  const cls = (nm, j) => (/^その他/.test(nm) ? "s0" : "s" + (j + 1));

  /* ══ band：構成比の帯（100%）。leg：[名前]・rows：[[ラベル, [値…]]] ══ */
  function band(S) {
    const X0 = S.lw || 70, BW = W - X0 - 8, Y0 = S.t ? 28 : 8, ST = 30, B = 20;
    let g = S.t ? T(4, 16, S.t, "tx b") : "";
    S.rows.forEach((r, i) => {
      const y = Y0 + i * ST, sum = r[1].reduce((a, b) => a + b, 0) || 1;
      let x = X0;
      g += T(X0 - 6, y + B / 2 + 4, r[0], "tx b", "end");
      r[1].forEach((v, j) => {
        const w = v / sum * BW, c = cls(S.leg[j], j);
        g += R(x, y, w, B, c, r[0] + "：" + S.leg[j] + " " + v + "%");
        if (w >= 22) g += T(x + w / 2, y + B / 2 + 4, String(v), c === "s0" ? "tx" : "tx w", "middle");
        x += w;
      });
    });
    /* 凡例 */
    let lx = 6, ly = Y0 + S.rows.length * ST + 8;
    S.leg.forEach((nm, j) => {
      const w = 16 + nm.length * 11 + 10;
      if (lx + w > W) { lx = 6; ly += 16; }
      g += R(lx, ly - 9, 10, 10, cls(nm, j)) + T(lx + 14, ly, nm, "tx s");
      lx += w;
    });
    if (S.note) { ly += 16; g += T(4, ly, S.note, "tx s"); }
    return svg(W, ly + 6, (S.t || "構成比") + "。" + S.rows.map((r) => r[0] + "：" + r[1].map((v, j) => S.leg[j] + v).join("・")).join("／"), g);
  }

  /* ══ line：折れ線。x：[目盛り]・s：[[名前, [値…]]]・lo・hi・step・unit ══ */
  function line(S) {
    const lw = Math.max(...S.s.map((x) => String(x[0]).length)) * 11 + 10;
    const X0 = 40, X1 = W - Math.max(30, lw), Y0 = (S.t ? 22 : 0) + (S.unit ? 28 : 12), Y1 = Y0 + 140;
    const all = S.s.flatMap((x) => x[1]).filter((v) => v != null);
    const step = S.step || 10, lo = S.lo != null ? S.lo : floorTo(Math.min(...all), step), hi = S.hi != null ? S.hi : ceilTo(Math.max(...all), step);
    const X = (i) => X0 + i / (S.x.length - 1) * (X1 - X0), Y = (v) => Y1 - (v - lo) / (hi - lo) * (Y1 - Y0);
    let g = (S.t ? T(4, 16, S.t, "tx b") : "") + (S.unit ? T(4, Y0 - 14, "（" + S.unit + "）", "tx s") : "");
    for (let v = lo; v <= hi + 1e-9; v += step) g += L(X0, Y(v), X1, Y(v), v === lo ? "ch-x" : "ch-g") + T(X0 - 5, Y(v) + 3.5, String(Math.round(v * 10) / 10), "tx s", "end");
    /* 横の目盛り：every ごと＋最後（最後のすぐ手前は、重なるので書かない） */
    const n = S.x.length - 1, ev = S.every || 1;
    S.x.forEach((lb, i) => { if (i === n || (i % ev === 0 && n - i >= ev)) g += T(X(i), Y1 + 13, String(lb), "tx s", "middle"); });
    /* 終わりのラベルが重ならないように */
    const ends = S.s.map((x, k) => { const v = x[1]; let j = v.length - 1; while (j > 0 && v[j] == null) j--; return { k, y: Y(v[j]) }; }).sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 12) ends[i].y = ends[i - 1].y + 12;
    S.s.forEach((x, k) => {
      const pts = x[1].map((v, i) => (v == null ? null : [X(i), Y(v)])).filter(Boolean);
      g += P(pts, "k" + (k + 1));
      pts.forEach((p, i) => { g += '<circle class="kd' + (k + 1) + '" cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="2.6"><title>' + esc(x[0]) + " " + S.x[i] + "：" + x[1][i] + "</title></circle>"; });
      const e = ends.find((q) => q.k === k);
      g += T(X1 + 6, e.y + 4, x[0], "tx b");
    });
    if (S.xl) g += T((X0 + X1) / 2, Y1 + 27, S.xl, "tx s", "middle");
    return svg(W, Y1 + (S.xl ? 32 : 18), (S.t || "折れ線グラフ") + "。" + S.s.map((x) => x[0] + "：" + x[1].join("・")).join("／"), g);
  }

  /* ══ pyr：人口ピラミッド（10歳ごと・％）。items：[{ lb, m:[0〜9歳…80歳以上], f:[…] }]・max ══ */
  function pyr(S) {
    const it = S.items, n = it.length, GAP = 12, PW = (W - 40 - GAP * (n - 1)) / n, Y0 = 24, BH = 13, AG = ["0", "10", "20", "30", "40", "50", "60", "70", "80+"];
    const max = S.max || 12;
    let g = "";
    it.forEach((x, i) => {
      const x0 = 34 + i * (PW + GAP), cx = x0 + PW / 2, half = PW / 2 - 2;
      g += T(cx, Y0 - 8, x.lb, "tx b", "middle");
      AG.forEach((a, k) => {
        const y = Y0 + (AG.length - 1 - k) * BH;
        const wm = x.m[k] / max * half, wf = x.f[k] / max * half;
        g += R(cx - wm, y + 1, wm, BH - 2, "s1", x.lb + " 男 " + a + "歳〜 " + x.m[k] + "%") + R(cx, y + 1, wf, BH - 2, "s4", x.lb + " 女 " + a + "歳〜 " + x.f[k] + "%");
        if (i === 0) g += T(x0 - 4, y + BH - 3, a, "tx s", "end");
      });
      g += L(cx, Y0, cx, Y0 + AG.length * BH, "ch-x") + L(x0, Y0 + AG.length * BH, x0 + PW, Y0 + AG.length * BH, "ch-x");
      g += T(x0 + 2, Y0 + AG.length * BH + 12, max + "%", "tx s") + T(x0 + PW - 2, Y0 + AG.length * BH + 12, max + "%", "tx s", "end");
    });
    const ly = Y0 + AG.length * BH + 28;
    g += R(W / 2 - 60, ly - 9, 10, 10, "s1") + T(W / 2 - 46, ly, "男性", "tx s") + R(W / 2 + 6, ly - 9, 10, 10, "s4") + T(W / 2 + 20, ly, "女性", "tx s") + T(6, ly, "（歳）", "tx s");
    return svg(W, ly + 6, (S.t || "人口ピラミッド") + "。" + it.map((x) => x.lb).join("・"), g);
  }

  /* ══ sc：散布図。pts：[[x, y, ラベル, [dx, dy]]]・xl・yl・xr：[lo, hi, step]・yr ══ */
  function sc(S) {
    const X0 = 44, X1 = W - 24, Y0 = S.t ? 44 : 26, Y1 = Y0 + 150;
    const [xl, xh, xs] = S.xr, [yl, yh, ys] = S.yr;
    const X = (v) => X0 + (v - xl) / (xh - xl) * (X1 - X0), Y = (v) => Y1 - (v - yl) / (yh - yl) * (Y1 - Y0);
    let g = S.t ? T(4, 16, S.t, "tx b") : "";
    for (let v = yl; v <= yh + 1e-9; v += ys) g += L(X0, Y(v), X1, Y(v), v === yl ? "ch-x" : "ch-g") + T(X0 - 5, Y(v) + 3.5, String(v), "tx s", "end");
    for (let v = xl; v <= xh + 1e-9; v += xs) g += T(X(v), Y1 + 13, String(v), "tx s", "middle");
    g += L(X0, Y0, X0, Y1, "ch-x");
    /* グループの囲み：zones＝[[中心x, 中心y, 半径x, 半径y, ラベル]]（値の単位） */
    (S.zones || []).forEach((z) => {
      const cx = X(z[0]), cy = Y(z[1]), rx = Math.abs(X(z[0] + z[2]) - cx), ry = Math.abs(Y(z[1] + z[3]) - cy);
      g += '<ellipse class="gz" cx="' + f1(cx) + '" cy="' + f1(cy) + '" rx="' + f1(rx) + '" ry="' + f1(ry) + '"/>' + T(cx + rx * 0.72 + 4, cy - ry * 0.72, z[4], "tx b hl");
    });
    S.pts.forEach((p) => {
      /* p[3]＝[dx, dy]（ラベルの位置・dx が負なら点の左に右そろえ） */
      const px = X(p[0]), py = Y(p[1]), lw = p[2] ? String(p[2]).length * 12 : 0, o = p[3] || [], left = o[0] != null ? o[0] < 0 : px + 6 + lw > W - 2;
      const lx = px + (o[0] != null ? o[0] : left ? -6 : 6), ly = py + (o[1] != null ? o[1] : -5);
      g += '<circle class="kd1" cx="' + f1(px) + '" cy="' + f1(py) + '" r="4"><title>' + esc(p[2] || "") + " " + p[0] + "・" + p[1] + "</title></circle>" + (p[2] ? T(lx, ly, p[2], "tx b hl", left ? "end" : "") : "");
    });
    g += T((X0 + X1) / 2, Y1 + 28, S.xl, "tx s", "middle") + T(4, Y0 - 12, S.yl, "tx s");
    return svg(W, Y1 + 34, (S.t || "散布図") + "。" + S.pts.map((p) => (p[2] || "") + " " + p[0] + "・" + p[1]).join("、"), g);
  }

  /* ══ prof：断面の模式図。pts：[[0〜1, 高さ]]・lo・hi・sea（海面＝0 に水）・marks：[[0〜1, ラベル]]・left・right・yu（高さの単位） ══ */
  function prof(S) {
    const X0 = 40, X1 = W - 10, Y0 = S.t ? 34 : 18, Y1 = Y0 + 120;
    const X = (v) => X0 + v * (X1 - X0), Y = (h) => Y1 - (h - S.lo) / (S.hi - S.lo) * (Y1 - Y0);
    let g = S.t ? T(4, 16, S.t, "tx b") : "";
    if (S.sea) g += R(X0, Y(0), X1 - X0, Y1 - Y(0), "gw");
    const pts = S.pts.map((p) => [X(p[0]), Y(p[1])]);
    g += '<path class="gl" d="M' + f1(X0) + " " + f1(Y1) + pts.map((p) => "L" + f1(p[0]) + " " + f1(p[1])).join("") + "L" + f1(X1) + " " + f1(Y1) + 'Z"/>';
    if (S.sea) g += L(X0, Y(0), X1, Y(0), "gs");
    (S.ticks || []).forEach((h) => { g += L(X0 - 3, Y(h), X0, Y(h), "ch-x") + T(X0 - 5, Y(h) + 3.5, String(h), "tx s", "end"); });
    g += L(X0, Y0, X0, Y1, "ch-x") + (S.yu ? T(4, Y0 - 6, "（" + S.yu + "）", "tx s") : "");
    (S.marks || []).forEach((m) => {
      /* ラベルは、その位置の地面の少し上 */
      const x = X(m[0]);
      let h = S.lo;
      for (let i = 1; i < S.pts.length; i++) { const a = S.pts[i - 1], b = S.pts[i]; if (m[0] >= a[0] && m[0] <= b[0]) { h = a[1] + (b[1] - a[1]) * ((m[0] - a[0]) / ((b[0] - a[0]) || 1)); break; } }
      const y = Math.min(Y(h), S.sea ? Y(0) : 1e9) - 10;
      g += '<circle class="gm" cx="' + f1(x) + '" cy="' + f1(y) + '" r="8"/>' + T(x, y + 4, m[1], "tx w", "middle");
    });
    if (S.left) g += T(X0 + 2, Y1 + 14, S.left, "tx s");
    if (S.right) g += T(X1, Y1 + 14, S.right, "tx s", "end");
    return svg(W, Y1 + 20, (S.t || "断面の模式図") + "。" + (S.marks || []).map((m) => m[1]).join("・"), g);
  }

  /* ══ reef：サンゴ礁の模式図（断面）。order：["kyo"|"hou"|"kan" …]（ア・イ・ウの順）══ */
  function reef(S) {
    const n = S.order.length, GAP = 10, PW = (W - 8 - GAP * (n - 1)) / n, SEA = 50, BOT = 92;
    const LB = ["ア", "イ", "ウ", "エ"];
    let g = "";
    S.order.forEach((k, i) => {
      const x0 = 4 + i * (PW + GAP), cx = x0 + PW / 2;
      g += R(x0, SEA, PW, BOT - SEA, "gw") + L(x0, SEA, x0 + PW, SEA, "gs");
      /* 島（kan は島がない・海の下に沈んだ山） */
      if (k === "kan") g += '<path class="gl" d="M' + f1(cx - 34) + " " + BOT + "Q" + f1(cx) + " " + (SEA + 26) + " " + f1(cx + 34) + " " + BOT + 'Z"/>';
      else g += '<path class="gl" d="M' + f1(cx - 30) + " " + BOT + "Q" + f1(cx) + " " + (SEA - 34) + " " + f1(cx + 30) + " " + BOT + 'Z"/>';
      /* サンゴ礁（海面すれすれの帯） */
      const reefAt = (x, w) => R(x, SEA - 2, w, 9, "gr");
      if (k === "kyo") g += reefAt(cx - 38, 14) + reefAt(cx + 24, 14);
      else if (k === "hou") g += reefAt(x0 + 4, 14) + reefAt(x0 + PW - 18, 14);
      else g += reefAt(cx - 40, 16) + reefAt(cx + 24, 16);
      g += L(x0, BOT, x0 + PW, BOT, "ch-x") + T(cx, 14, LB[i], "tx b", "middle");
    });
    g += R(8, BOT + 9, 10, 8, "gr") + T(22, BOT + 17, "サンゴ礁", "tx s") + R(86, BOT + 9, 10, 8, "gl") + T(100, BOT + 17, "陸地（島）", "tx s") + R(176, BOT + 9, 10, 8, "gw") + T(190, BOT + 17, "海", "tx s");
    return svg(W, BOT + 24, "サンゴ礁の模式図（断面）。" + S.order.map((k, i) => LB[i]).join("・"), g);
  }

  /* ══ flow：流れの図（左から右へ）。boxes：[[名前, 下の小さい字]] ══ */
  function flow(S) {
    const n = S.boxes.length, GAP = 16, BW = (W - 8 - GAP * (n - 1)) / n, Y0 = S.t ? 28 : 8, BH = 54;
    let g = S.t ? T(4, 16, S.t, "tx b") : "";
    S.boxes.forEach((b, i) => {
      const x = 4 + i * (BW + GAP);
      g += '<rect x="' + f1(x) + '" y="' + Y0 + '" width="' + f1(BW) + '" height="' + BH + '" rx="9" class="bx"/>' + T(x + BW / 2, Y0 + 22, b[0], "tx b", "middle") + T(x + BW / 2, Y0 + 40, b[1], "tx s", "middle");
      if (i < n - 1) g += '<path class="ah" d="M' + f1(x + BW + 3) + " " + (Y0 + BH / 2 - 5) + "l" + (GAP - 6) + " 5l-" + (GAP - 6) + ' 5z"/>';
    });
    return svg(W, Y0 + BH + 6, (S.t || "流れの図") + "。" + S.boxes.map((b) => b[0] + "（" + b[1] + "）").join(" → "), g);
  }

  /* ══ seg：1月と7月を結ぶ図（横＝月降水量・縦＝月平均気温）。items：[{ lb, a:[降水量, 気温]（1月）, b:[…]（7月）, dx, dy（記号の位置） }] ══ */
  function seg(S) {
    const X0 = 40, X1 = W - 16, Y0 = 20, Y1 = 170, pm = S.pm || 120, tl = S.tl != null ? S.tl : 0, th = S.th || 40;
    const X = (v) => X0 + v / pm * (X1 - X0), Y = (v) => Y1 - (v - tl) / (th - tl) * (Y1 - Y0);
    let g = T(4, 12, "（℃）", "tx s");
    for (let v = tl; v <= th; v += 10) g += L(X0, Y(v), X1, Y(v), v === tl ? "ch-x" : "ch-g") + T(X0 - 5, Y(v) + 3.5, String(v), "tx s", "end");
    for (let v = 0; v <= pm; v += 40) g += T(X(v), Y1 + 13, String(v), "tx s", "middle");
    g += L(X0, Y0, X0, Y1, "ch-x") + T(X1, Y1 + 26, "月降水量（mm）", "tx s", "end");
    S.items.forEach((it) => {
      const ax = X(it.a[0]), ay = Y(it.a[1]), bx = X(it.b[0]), by = Y(it.b[1]);
      g += L(ax, ay, bx, by, "k1s") + '<circle class="go" cx="' + f1(ax) + '" cy="' + f1(ay) + '" r="4"><title>' + esc(it.lb) + " 1月 " + it.a[1] + "℃・" + it.a[0] + "mm</title></circle>" +
        '<circle class="kd1" cx="' + f1(bx) + '" cy="' + f1(by) + '" r="4"><title>' + esc(it.lb) + " 7月 " + it.b[1] + "℃・" + it.b[0] + "mm</title></circle>";
      /* 記号は1月の点（白い丸）のとなり。dx が負なら左に */
      const dx = it.dx || 7;
      g += T(ax + dx, ay + 4 + (it.dy || 0), it.lb, "tx b hl", dx < 0 ? "end" : "");
    });
    g += '<circle class="go" cx="' + (W - 92) + '" cy="30" r="4"/>' + T(W - 84, 34, "1月", "tx s") + '<circle class="kd1" cx="' + (W - 50) + '" cy="30" r="4"/>' + T(W - 42, 34, "7月", "tx s");
    return svg(W, Y1 + 32, "1月と7月の月平均気温と月降水量。" + S.items.map((it) => it.lb + "：1月 " + it.a[1] + "℃・" + it.a[0] + "mm、7月 " + it.b[1] + "℃・" + it.b[0] + "mm").join("／"), g);
  }
  /* ══ multi：図をたてに並べる。items：[図の中身…]（それぞれに lb があれば上に書く） ══ */
  function multi(S) {
    return S.items.map((x) => (x.lb ? '<p class="gfl">' + esc(x.lb) + "</p>" : "") + (DRAW[x.k] ? DRAW[x.k](x) : "")).join("");
  }

  const DRAW = { clim, bar, band, line, pyr, sc, prof, reef, flow, seg, multi };
  F.add("g", function (p) {
    const D = window.MCL_DATA, S = D && D.GF && D.GF[p[1]];
    return S && DRAW[S.k] ? DRAW[S.k](S) : "";
  });
})();

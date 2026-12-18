/* ============================================================
   MagiLex（化学）— mcl-fig7.js（新しい標準セット1〜4・苦手診断 β の図・2026-12-17）
   ・mcl-fig.js の MCLFig.add(name, fn) で登録する（問題の fig: "bcc" のように名前で呼ぶ）。
   ・色は CSS（.fig の中のクラス）で決める＝ダークでも読める。
   ・グラフの線は問題の数値に合わせて描く（硝酸カリウムの溶解度は 40 ℃ で約 65 g、70 ℃ の点 A は 110 g）。
   ============================================================ */
(function () {
  "use strict";
  const F = window.MCLFig;
  if (!F || !F.add) return;
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const T = (x, y, s, c, a) => '<text x="' + f1(x) + '" y="' + f1(y) + '" class="' + (c || "tx") + '"' + (a ? ' text-anchor="' + a + '"' : "") + ">" + s + "</text>";
  const L = (x1, y1, x2, y2, c, ex) => '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" class="' + (c || "ax") + '"' + (ex || "") + "/>";
  const C = (x, y, r, c) => '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + r + '" class="' + (c || "aC") + '"/>';
  const P = (d, c) => '<path d="' + d + '" class="' + (c || "ax") + '"/>';
  const svg = (w, h, label, g) => '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + label + '">' + g + "</svg>";
  let uid = 0;
  const arrowDefs = (id) => '<defs><marker id="' + id + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="ah"/></marker></defs>';

  /* ── 立方体（斜めから見た図）：前の面 F0〜F3・うしろの面 B0〜B3。奥行きは右上へ（50, −25）＝面の中心と奥の角が重ならない ── */
  const CUBE = { F0: [40, 135], F1: [130, 135], F2: [130, 45], F3: [40, 45], B0: [90, 110], B1: [180, 110], B2: [180, 20], B3: [90, 20] };
  const avg = (ks) => [ks.reduce((a, k) => a + CUBE[k][0], 0) / ks.length, ks.reduce((a, k) => a + CUBE[k][1], 0) / ks.length];
  function cubeEdges() {
    const K = CUBE, e = (a, b, c) => L(K[a][0], K[a][1], K[b][0], K[b][1], c || "ax");
    return e("B0", "B1", "gd") + e("B0", "B3", "gd") + e("B0", "F0", "gd") +
      e("F0", "F1") + e("F1", "F2") + e("F2", "F3") + e("F3", "F0") + e("F1", "B1") + e("F2", "B2") + e("F3", "B3") + e("B1", "B2") + e("B2", "B3");
  }
  /* 奥（B）から先に描く。extra＝[[x, y, 奥行き 0〜1, r, class], …] */
  function atoms(r, c, extra) {
    const L0 = Object.keys(CUBE).map((k) => [CUBE[k][0], CUBE[k][1], k[0] === "B" ? 1 : 0, r, c]).concat(extra || []);
    L0.sort((p, q) => q[2] - p[2]);
    return L0.map((p) => C(p[0], p[1], p[3], p[4])).join("");
  }
  /* 図の下の凡例：[[class, 文字], …] */
  const legend = (y, items) => {
    let x = 105 - items.reduce((a, it) => a + 22 + it[1].length * 11, 0) / 2, g = "";
    items.forEach((it) => { g += C(x + 6, y - 4, 5.5, it[0]) + T(x + 15, y, it[1], "tx s"); x += 22 + it[1].length * 11; });
    return g;
  };
  const CTR = avg(Object.keys(CUBE));

  /* 体心立方格子（ナトリウムなど） */
  F.add("bcc", () => svg(210, 172, "体心立方格子", cubeEdges() + atoms(7, "aC", [[CTR[0], CTR[1], 0.5, 7, "aC"]]) + T(105, 166, "体心立方格子", "tx s", "middle")));
  /* 面心立方格子（ニッケル・銅など）：角8つ＋面の中心6つ */
  F.add("fcc", () => {
    const fc = [[["F0", "F1", "F2", "F3"], 0], [["B0", "B1", "B2", "B3"], 1], [["F0", "F3", "B0", "B3"], 0.5], [["F1", "F2", "B1", "B2"], 0.5], [["F2", "F3", "B2", "B3"], 0.5], [["F0", "F1", "B0", "B1"], 0.5]]
      .map((f) => { const p = avg(f[0]); return [p[0], p[1], f[1] + 0.01, 7, "aO"]; });
    return svg(210, 172, "面心立方格子", cubeEdges() + atoms(7, "aC", fc) + legend(166, [["aC", "角"], ["aO", "面の中心"]]));
  });
  /* 塩化セシウム型：角に陰イオン（白）・中心に陽イオン。対角線は点線 */
  F.add("cscl", () => {
    const K = CUBE, d = (a, b) => L(K[a][0], K[a][1], K[b][0], K[b][1], "gd");
    return svg(210, 172, "塩化セシウム型の単位格子", cubeEdges() + d("F0", "B2") + d("F1", "B3") + d("F3", "B1") + d("F2", "B0") +
      atoms(8, "aL", [[CTR[0], CTR[1], 0.5, 6, "aZ"]]) + legend(166, [["aL", "Cl⁻"], ["aZ", "Cs⁺"]]));
  });
  /* NaCl 型の単位格子：3×3×3 の格子点に、陰イオン（大・白）と陽イオン（小）がたがいちがい */
  F.add("naclu", () => {
    const Pt = (x, y, z) => [40 + 90 * x + 50 * z, 135 - 90 * y - 25 * z];
    let g = "";
    const H = [0, 0.5, 1];
    H.forEach((a) => H.forEach((b) => {
      const ln = (p, r) => { const u = Pt(p[0], p[1], p[2]), v = Pt(r[0], r[1], r[2]); g += L(u[0], u[1], v[0], v[1], (a === 0.5 || b === 0.5) ? "gl" : "ax"); };
      ln([0, a, b], [1, a, b]); ln([a, 0, b], [a, 1, b]); ln([a, b, 0], [a, b, 1]);
    }));
    const pts = [];
    H.forEach((x, i) => H.forEach((y, j) => H.forEach((z, k) => pts.push([x, y, z, (i + j + k) % 2]))));
    pts.sort((p, r) => r[2] - p[2] || p[1] - r[1]);
    pts.forEach((p) => { const u = Pt(p[0], p[1], p[2]); g += p[3] ? C(u[0], u[1], 5, "aZ") : C(u[0], u[1], 8, "aL"); });
    return svg(210, 172, "NaCl 型の単位格子", g + legend(166, [["aL", "陰イオン"], ["aZ", "陽イオン"]]));
  });

  /* ダイヤモンドの単位格子（mcl-fig.js の dia は「合計 8 個」と答えが書いてあるので、答えのない図を別に） */
  F.add("diau", () => {
    const Pt = (x, y, z) => [30 + 120 * x + 50 * z, 178 - 120 * y - 44 * z];
    const ln = (a, b, c) => { const u = Pt(a[0], a[1], a[2]), v = Pt(b[0], b[1], b[2]); return L(u[0], u[1], v[0], v[1], c); };
    const Cn = [];
    for (let i = 0; i < 8; i++) Cn.push([i & 1, (i >> 1) & 1, (i >> 2) & 1]);
    let g = "";
    Cn.forEach((a) => Cn.forEach((b) => {
      const d = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
      if (d === 1 && a < b) g += ln(a, b, [a, b].some((v) => v[0] === 0 && v[1] === 0 && v[2] === 1) ? "gd" : "ax");
    }));
    const Fc = [[0.5, 0.5, 0], [0.5, 0.5, 1], [0.5, 0, 0.5], [0.5, 1, 0.5], [0, 0.5, 0.5], [1, 0.5, 0.5]];
    const In = [[[0.25, 0.25, 0.25], [0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]],
      [[0.75, 0.75, 0.25], [1, 1, 0], [0.5, 0.5, 0], [1, 0.5, 0.5], [0.5, 1, 0.5]],
      [[0.75, 0.25, 0.75], [1, 0, 1], [0.5, 0, 0.5], [1, 0.5, 0.5], [0.5, 0.5, 1]],
      [[0.25, 0.75, 0.75], [0, 1, 1], [0, 0.5, 0.5], [0.5, 1, 0.5], [0.5, 0.5, 1]]];
    In.forEach((s) => { for (let k = 1; k < 5; k++) g += ln(s[0], s[k], "bn"); });
    const all = Cn.concat(Fc, In.map((s) => s[0]));
    all.sort((u, v) => v[2] - u[2]);
    all.forEach((p) => { const u = Pt(p[0], p[1], p[2]); g += C(u[0], u[1], 6.5, "aL"); });
    return svg(230, 200, "ダイヤモンドの単位格子", g + T(115, 196, "単位格子", "tx s", "middle"));
  });

  /* ── J 字管（ボイルの法則）：左の短い管は上が閉じていて空気、右は上が開いていて水銀を注ぐ ── */
  F.add("jtube", () => {
    const id = "jt" + (++uid);
    const yR = 90, yT = 130, yL = 175, yU = 230, yB = 287;
    let g = arrowDefs(id);
    /* 水銀（灰）と空気（うすい青） */
    g += '<rect x="60" y="' + yL + '" width="24" height="' + (yU - yL) + '" class="s0"/>';
    g += '<rect x="150" y="' + yR + '" width="24" height="' + (yU - yR) + '" class="s0"/>';
    g += P("M60 " + yU + " A57 57 0 0 0 174 " + yU + " L150 " + yU + " A33 33 0 0 1 84 " + yU + " Z", "s0");
    g += '<rect x="60" y="' + yT + '" width="24" height="' + (yL - yT) + '" class="cA"/>';
    /* 管の壁 */
    g += L(60, yT, 60, yU) + L(84, yT, 84, yU) + L(60, yT, 84, yT) + L(150, 18, 150, yU) + L(174, 18, 174, yU);
    g += P("M60 " + yU + " A57 57 0 0 0 174 " + yU) + P("M84 " + yU + " A33 33 0 0 0 150 " + yU);
    /* 水銀を注ぐ */
    g += '<line x1="162" y1="2" x2="162" y2="40" class="ar" marker-end="url(#' + id + ')"/>' + T(176, 14, "水銀", "tx s");
    /* 高さの目盛り */
    const lv = [[yR, 174], [yT, 84], [yL, 84], [yU, 174], [yB, 117]];
    lv.forEach((p) => { g += L(p[1], p[0], 232, p[0], "gd"); });
    g += L(226, yR, 226, yB, "ax");
    [["d", yR, yT], ["c", yT, yL], ["b", yL, yU], ["a", yU, yB]].forEach((p) => { g += T(232, (p[1] + p[2]) / 2 + 4, p[0] + " mm", "tx"); });
    g += T(22, (yT + yL) / 2 + 4, "空気", "tx b", "middle") + L(36, (yT + yL) / 2, 58, (yT + yL) / 2, "gd");
    g += T(22, 262, "水銀", "tx b", "middle") + L(36, 258, 66, 250, "gd");
    return svg(280, 296, "J字管で閉じこめた空気の体積と圧力を調べる実験", g);
  });

  /* ── 水の状態図（模式図）：A＝左（固体）・B＝右上（液体）・C＝下（気体） ── */
  F.add("wabc", () => {
    let g = P("M34 12 V206 H300", "ax");
    g += P("M40 196 Q98 172 132 128", "ls") + P("M132 128 Q214 96 292 30", "ls") + P("M132 128 L116 16", "ls");
    g += T(72, 100, "A", "lb") + T(214, 52, "B", "lb") + T(216, 168, "C", "lb");
    g += T(300, 222, "温度", "tx s", "end") + T(26, 26, "圧力", "tx s", "end");
    return svg(310, 228, "水の状態図（模式図）A・B・C", g);
  });

  /* ── 硝酸カリウムの溶解度曲線と点 A（70 ℃・110 g） ── */
  F.add("kno3", () => {
    const x0 = 35, x1 = 80, y0 = 20, y1 = 160, Lx = 46, Tp = 30, W = 240, H = 200;
    const X = (v) => Lx + (v - x0) / (x1 - x0) * W, Y = (v) => Tp + H - (v - y0) / (y1 - y0) * H;
    let g = "";
    for (let v = 40; v <= 80; v += 10) g += L(X(v), Tp, X(v), Tp + H, "gl") + T(X(v), Tp + H + 13, String(v), "tx s", "middle");
    for (let v = 20; v <= 160; v += 20) g += L(Lx, Y(v), Lx + W, Y(v), "gl") + T(Lx - 5, Y(v) + 3.5, String(v), "tx s", "end");
    g += P("M" + Lx + " " + Tp + "V" + (Tp + H) + "H" + (Lx + W), "ax");
    const S = [[35, 54], [40, 65], [45, 75], [50, 86], [55, 97], [60, 109], [65, 123], [70, 138], [75, 155], [76.5, 160]];
    g += P(S.map((p, i) => (i ? "L" : "M") + f1(X(p[0])) + " " + f1(Y(p[1]))).join(""), "ls");
    g += C(X(70), Y(110), 3.8, "pt") + T(X(70) + 2, Y(110) + 16, "A", "lb", "middle");
    g += T(Lx + W / 2, Tp + H + 28, "温度（℃）", "tx s", "middle") + T(6, 14, "水 100 g に溶ける質量（g）", "tx s");
    return svg(300, 268, "硝酸カリウムの溶解度曲線", g);
  });

  /* ── H の形の容器：A に純水・B に濃いショ糖水溶液（空気を除いて密閉） ── */
  F.add("htube", () => {
    const flask = (x) => P("M" + x + " 168 V52 Q" + x + " 30 " + (x + 18) + " 30 V12 H" + (x + 42) + " V30 Q" + (x + 60) + " 30 " + (x + 60) + " 52 V168 Z", "bx2");
    let g = '<rect x="58" y="40" width="104" height="14" class="bx2"/>';
    g += flask(20) + flask(140);
    g += '<rect x="22" y="132" width="56" height="34" class="cW"/><rect x="142" y="126" width="56" height="40" class="nb"/>';
    g += L(22, 132, 78, 132, "ls") + L(142, 126, 198, 126, "ls2");
    g += T(50, 92, "A", "lb", "middle") + T(170, 92, "B", "lb", "middle");
    g += T(50, 186, "水", "tx", "middle") + T(170, 186, "ショ糖水溶液", "tx", "middle");
    return svg(220, 196, "A に水、B にショ糖水溶液を入れて密閉した容器", g);
  });

  /* ── 水（A）と 0.10 mol/kg 尿素水溶液（B）の飽和蒸気圧（模式図） ── */
  F.add("vpab", () => {
    const id = "vp" + (++uid);
    let g = arrowDefs(id) + P("M52 14 V196 H292", "ax");
    g += L(100, 180, 196, 30, "ls") + L(130, 180, 226, 30, "ls2");
    const yA = 70, xA = 100 + (180 - yA) / 150 * 96, xB = 130 + (180 - yA) / 150 * 96;
    g += L(52, yA, xB, yA, "gd") + L(xA, yA, xA, 196, "gd") + L(xB, yA, xB, 196, "gd");
    g += T(48, yA + 4, "1013", "tx s", "end") + T(xA, 210, "t<tspan baseline-shift=\"sub\" font-size=\"8\">A</tspan>", "tx s", "middle") + T(xB, 210, "t<tspan baseline-shift=\"sub\" font-size=\"8\">B</tspan>", "tx s", "middle");
    g += '<line x1="' + f1(xA + 2) + '" y1="150" x2="' + f1(xB - 2) + '" y2="150" class="ar" marker-start="url(#' + id + ')" marker-end="url(#' + id + ')"/>' + T((xA + xB) / 2 + 22, 146, "Δt", "tx");
    g += T(196, 26, "A", "lb", "middle") + T(232, 26, "B", "lb", "middle");
    g += T(292, 224, "温度（℃）", "tx s", "end") + T(8, 12, "飽和蒸気圧（hPa）", "tx s");
    return svg(300, 230, "水と尿素水溶液の飽和蒸気圧と温度", g);
  });

  /* ── 二酸化炭素の状態図（縦は対数目盛り）：X＝三重点（−57 ℃・5.2×10⁵ Pa）・Y（31 ℃・7.4×10⁶ Pa）・A・B・C ── */
  F.add("co2pd", () => {
    const id = "cp" + (++uid);
    const X = (t) => 60 + (t + 100) * 1.2, Y = (lp) => 210 - (lp - 5) * 80;
    const xX = X(-57), yX = Y(Math.log10(5.2e5)), xY = X(31), yY = Y(Math.log10(7.4e6)), y2 = Y(Math.log10(2e6));
    let g = arrowDefs(id);
    g += '<rect x="' + f1(xY) + '" y="' + f1(Y(7)) + '" width="' + f1(X(100) - xY) + '" height="' + f1(yY - Y(7)) + '" class="nb"/>';
    g += P("M60 " + Y(7) + " V230 H" + X(100), "ax");
    [[-100, "−100"], [-57, "−57"], [0, "0"], [31, "31"], [100, "100"]].forEach((p) => { g += L(X(p[0]), 230, X(p[0]), 234, "ax") + T(X(p[0]), 246, p[1], "tx s", "middle"); });
    [[5, "1×10⁵"], [Math.log10(5.2e5), "5.2×10⁵"], [6, "1×10⁶"], [Math.log10(7.4e6), "7.4×10⁶"], [7, "1×10⁷"]].forEach((p) => { g += L(56, Y(p[0]), 60, Y(p[0]), "ax") + T(54, Y(p[0]) + 3.5, p[1], "tx s", "end"); });
    g += L(60, yX, xX, yX, "gd") + L(xX, yX, xX, 230, "gd") + L(60, yY, xY, yY, "gd") + L(xY, yY, xY, 230, "gd");
    g += P("M66 222 Q" + f1(xX - 18) + " " + f1(yX + 30) + " " + f1(xX) + " " + f1(yX), "ls");
    g += P("M" + f1(xX) + " " + f1(yX) + " L" + f1(xX + 14) + " " + f1(Y(7)), "ls");
    g += P("M" + f1(xX) + " " + f1(yX) + " Q" + f1(xX + 60) + " " + f1(yX - 30) + " " + f1(xY) + " " + f1(yY), "ls");
    g += C(xX, yX, 3.6, "pt") + T(xX - 8, yX + 14, "X", "lb", "middle") + C(xY, yY, 3.6, "pt") + T(xY + 9, yY - 6, "Y", "lb");
    g += '<line x1="' + f1(X(20) - 4) + '" y1="' + f1(y2) + '" x2="' + f1(X(-70) + 6) + '" y2="' + f1(y2) + '" class="gd" marker-end="url(#' + id + ')"/>';
    g += C(X(20), y2, 3.6, "pt") + T(X(20) + 8, y2 + 4, "A", "lb") + C(X(-70), y2, 3.6, "pt") + T(X(-70) - 8, y2 + 4, "B", "lb", "end");
    g += C(X(-57), Y(5.05), 3.2, "pt") + T(X(-57) - 8, Y(5.05) + 4, "C", "lb", "end");
    g += T(X(-85), Y(6.55), "固体", "tx b", "middle") + T(X(-15), Y(6.6), "液体", "tx b", "middle") + T(X(40), Y(5.6), "気体", "tx b", "middle");
    g += T(X(0), 262, "温度（℃）", "tx s", "middle") + T(6, Y(7) - 8, "圧力（Pa）", "tx s");
    return svg(310, 268, "二酸化炭素の状態図", g);
  });

  /* 状態図と①〜⑥のグラフを1問でいっしょに見せる（問題の fig は1つだけ） */
  F.add("co2both", () => F.make("co2pd") + F.make("co2v"));

  /* ── 状態 A（20 ℃）から B（−70 ℃）まで冷やしたときの体積比のグラフ ①〜⑥ ── */
  F.add("co2v", () => {
    const W = 80, H = 62;   /* となりの番号と「A」が重ならないように、間を 120 にした */
    const curves = [
      [[20, 1], [-20, 0.04], [-56, 0.03], [-70, 0.03]],
      [[20, 1], [-20, 0.86], [-20, 0.05], [-56, 0.04], [-56, 0.025], [-70, 0.025]],
      [[20, 1], [-20, 0.86], [-20, 0.42], [-56, 0.39], [-56, 0.03], [-70, 0.03]],
      [[20, 1], [-20, 1], [-20, 0.05], [-56, 0.04], [-56, 0.025], [-70, 0.025]],
      "q5", "q6",
    ];
    let g = "";
    curves.forEach((cv, i) => {
      const ox = 38 + (i % 3) * 120, oy = 18 + Math.floor(i / 3) * 100;
      const X = (t) => ox + (t + 80) / 105 * W, Y = (v) => oy + H - v / 1.1 * H;
      g += T(ox - 32, oy + 2, "①②③④⑤⑥"[i], "lb");
      g += P("M" + ox + " " + oy + " V" + (oy + H) + " H" + (ox + W), "ax");
      g += L(ox, Y(1), X(20), Y(1), "gd") + L(X(20), Y(1), X(20), oy + H, "gd") + L(X(-56), oy + H, X(-56), oy + H + 4, "ax");
      [[-70, "−70"], [-20, "−20"], [20, "20"]].forEach((p) => { g += T(X(p[0]), oy + H + 12, p[1], "tx s", "middle"); });
      g += T(X(-56), oy + H + 22, "−56", "tx s", "middle");
      g += T(ox - 3, Y(1) + 3.5, "1", "tx s", "end") + T(ox - 3, Y(0.5) + 3.5, "0.5", "tx s", "end") + T(ox - 3, oy + H + 3.5, "0", "tx s", "end");
      let d;
      if (cv === "q5") d = "M" + f1(X(20)) + " " + f1(Y(1)) + " Q" + f1(X(-2)) + " " + f1(Y(1.0)) + " " + f1(X(-20)) + " " + f1(Y(0.8)) + " L" + f1(X(-20)) + " " + f1(Y(0.36)) + " Q" + f1(X(-45)) + " " + f1(Y(0.04)) + " " + f1(X(-56)) + " " + f1(Y(0.03)) + " L" + f1(X(-70)) + " " + f1(Y(0.03));
      else if (cv === "q6") d = "M" + f1(X(20)) + " " + f1(Y(1)) + " Q" + f1(X(14)) + " " + f1(Y(0.3)) + " " + f1(X(-20)) + " " + f1(Y(0.22)) + " L" + f1(X(-20)) + " " + f1(Y(0.06)) + " L" + f1(X(-56)) + " " + f1(Y(0.04)) + " L" + f1(X(-56)) + " " + f1(Y(0.025)) + " L" + f1(X(-70)) + " " + f1(Y(0.025));
      else d = cv.map((p, k) => (k ? "L" : "M") + f1(X(p[0])) + " " + f1(Y(p[1]))).join("");
      g += P(d, "ls") + T(X(20), Y(1) - 4, "A", "tx b", "middle") + T(X(-70), oy + H - 6, "B", "tx b", "middle");
    });
    return svg(372, 222, "体積比と温度のグラフの選択肢①〜⑥（横は温度℃・縦は状態Aを1とした体積比）", g);
  });
})();

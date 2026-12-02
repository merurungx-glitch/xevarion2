/* ============================================================
   MagiLex — mcl-phy-fig.js（物理の図・2026-12-03 新規）
   ・mcl-fig.js の MCLFig.add(name, fn) で登録する（問題の fig / sfig に "pcyc"・"photo:1,2"・"latt"・"halfc" と書く）。
   ・どれもここで描いたもの（もとの小テストの図を写したものではない）。数値は問題と合うように選んだ。
   ・色は CSS（.fig の中のクラス）で決める＝ダークでも読める。
   ============================================================ */
(function () {
  "use strict";
  const F = window.MCLFig;
  if (!F || !F.add) return;
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const T = (x, y, s, c, a) => '<text x="' + f1(x) + '" y="' + f1(y) + '" class="' + (c || "tx") + '"' + (a ? ' text-anchor="' + a + '"' : "") + ">" + s + "</text>";
  const L = (x1, y1, x2, y2, c, ex) => '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" class="' + c + '"' + (ex || "") + "/>";
  const svg = (w, h, label, body) => '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + label + '">' + body + "</svg>";
  /* 小さな矢じり（点 x,y に、向き ang［ラジアン］で） */
  function head(x, y, ang, s) {
    s = s || 7;
    const a1 = ang + Math.PI * 0.85, a2 = ang - Math.PI * 0.85;
    return '<path d="M' + f1(x) + " " + f1(y) + "L" + f1(x + s * Math.cos(a1)) + " " + f1(y + s * Math.sin(a1)) + "L" + f1(x + s * Math.cos(a2)) + " " + f1(y + s * Math.sin(a2)) + 'z" class="ah"/>';
  }
  const arrow = (x1, y1, x2, y2, c) => L(x1, y1, x2, y2, c || "ar") + head(x2, y2, Math.atan2(y2 - y1, x2 - x1));
  const it = (s) => '<tspan font-style="italic">' + s + "</tspan>";
  const sub = (s) => '<tspan font-size="8" dy="3">' + s + '</tspan><tspan dy="-3"> </tspan>';

  /* ══ pcyc：熱サイクルの P–V 図（1 mol・R＝1 として描く：T₁＝2.2・T₂＝1・V₁＝1・V₂＝2・x＝2）══
     A(1, 2.2) →等温 T₁→ B(2, 1.1) →PV²＝一定→ C(4.4, 0.227) →等温 T₂→ D(2.2, 0.455) →PV²＝一定→ A */
  F.add("pcyc", function () {
    const O = [46, 200], SX = 52, SY = 70;
    const X = (v) => O[0] + v * SX, Y = (p) => O[1] - p * SY;
    const curve = (fn, a, b, n) => { let d = ""; for (let i = 0; i <= n; i++) { const v = a + (b - a) * i / n; d += (i ? "L" : "M") + f1(X(v)) + " " + f1(Y(fn(v))); } return d; };
    const midArrow = (fn, a, b) => { const m = (a + b) / 2, e = (b - a) * 0.02; return head(X(m + e), Y(fn(m + e)), Math.atan2(Y(fn(m + e)) - Y(fn(m - e)), X(m + e) - X(m - e)), 8); };
    const iso1 = (v) => 2.2 / v, iso2 = (v) => 1 / v, pBC = (v) => 4.4 / (v * v), pDA = (v) => 2.2 / (v * v);
    let g = "";
    g += '<path d="' + curve(iso1, 0.86, 5.1, 60) + '" class="gd"/>' + '<path d="' + curve(iso2, 0.4, 5.1, 60) + '" class="gd"/>';
    g += L(X(1), Y(2.2), X(1), O[1], "gd") + L(X(2), Y(1.1), X(2), O[1], "gd");
    g += '<path d="' + curve(iso1, 1, 2, 30) + curve(pBC, 2, 4.4, 40).replace("M", "L") + curve(iso2, 4.4, 2.2, 40).replace("M", "L") + curve(pDA, 2.2, 1, 40).replace("M", "L") + '" class="ls" fill="none"/>';
    g += midArrow(iso1, 1, 2) + midArrow(pBC, 2, 4.4) + midArrow(iso2, 4.4, 2.2) + midArrow(pDA, 2.2, 1);
    g += '<path d="M' + O[0] + " 14V" + O[1] + "H" + (O[0] + 5.6 * SX) + '" class="ax"/>' + head(O[0], 12, -Math.PI / 2) + head(O[0] + 5.6 * SX + 2, O[1], 0);
    [[1, 2.2, "A", -14, -2], [2, 1.1, "B", 4, -8], [4.4, 0.227, "C", 2, -9], [2.2, 0.455, "D", -6, 16]].forEach((p) => {
      g += '<circle cx="' + f1(X(p[0])) + '" cy="' + f1(Y(p[1])) + '" r="3.2" class="pt"/>' + T(X(p[0]) + p[3], Y(p[1]) + p[4], p[2], "lb");
    });
    g += T(X(5.1) + 4, Y(iso1(5.1)) - 4, "等温（" + it("T") + sub("1") + "）", "tx s", "end") + T(X(5.1) + 4, Y(iso2(5.1)) + 13, "等温（" + it("T") + sub("2") + "）", "tx s", "end");
    g += T(X(1), O[1] + 14, it("V") + sub("1"), "tx", "middle") + T(X(2), O[1] + 14, it("V") + sub("2"), "tx", "middle");
    g += T(O[0] - 8, O[1] + 12, "O", "tx s", "middle") + T(O[0] - 14, 20, it("P"), "lb", "middle") + T(O[0] + 5.6 * SX + 4, O[1] + 16, it("V"), "lb", "end");
    g += T(X(3.3), Y(1.25), it("PV") + '<tspan font-size="8" dy="-5">' + it("x") + '</tspan><tspan dy="5">＝一定</tspan>', "tx s c2", "middle");
    return svg(350, 222, "熱サイクルの P–V 図", g);
  });

  /* ══ photo：光電効果。"photo:1,2" のように番号をならべると、その図を順に出す
     1＝装置（光電管・電流計・電圧計・電圧を変えられる電源）／2＝I–V のグラフ／3＝V₀–ν のグラフ（3e＝V₀ 軸まで延ばした線つき）══ */
  function photo1() {
    let g = "";
    g += '<circle cx="104" cy="98" r="52" class="bx2"/>' + T(104, 36, "光電管", "tx s", "middle");
    g += '<path d="M128 62A42 42 0 0 1 128 134" class="wire" style="stroke-width:6" fill="none"/>' + T(136, 60, "C", "lb");
    g += '<circle cx="92" cy="98" r="6.5" class="el"/>' + T(78, 102, "P", "lb", "middle");
    [80, 98, 116].forEach((y) => { g += '<path d="M6 ' + y + "q3 -5 6 0t6 0t6 0" + '" class="ar" fill="none"/>' + arrow(24, y, 50, y); });
    g += T(14, 70, "光", "tx b", "middle");
    /* 上の線：C → 右上 → 電源の上 ／ 下の線：P → 下 → 電流計 → 電源の下 */
    g += '<path d="M146 98H178V28H290V82" class="wire" fill="none"/>' + '<path d="M92 104V176H290V118" class="wire" fill="none"/>';
    g += '<circle cx="168" cy="176" r="11" class="bx2"/>' + T(168, 180, "A", "tx b", "middle") + T(168, 199, "電流計", "tx s", "middle");
    g += L(222, 28, 222, 89, "wire") + L(222, 111, 222, 176, "wire") + '<circle cx="222" cy="100" r="11" class="bx2"/>' + T(222, 104, "V", "tx b", "middle") + T(236, 104, "電圧計", "tx s", "start");
    /* 電源（電池の記号＋向きと大きさを変えられる矢印）。説明は図の下の1行に */
    g += L(278, 82, 302, 82, "wire") + L(284, 90, 296, 90, "wire") + L(278, 110, 302, 110, "wire") + L(284, 118, 296, 118, "wire") + L(290, 90, 290, 110, "gd");
    g += arrow(272, 126, 306, 76) + T(310, 104, "電源", "tx s", "start");
    g += T(170, 222, "図1　光電効果の実験装置（電源の向き・大きさは変えられる）", "tx s", "middle");
    return svg(340, 230, "光電効果の実験装置（図1）", g);
  }
  function photo2() {
    const ox = 150, oy = 150;
    let g = '<path d="M20 ' + oy + "H292" + '" class="ax"/>' + head(294, oy, 0) + '<path d="M' + ox + " 172V20" + '" class="ax"/>' + head(ox, 18, -Math.PI / 2);
    g += L(ox, 50, 292, 50, "gd") + T(ox - 6, 54, it("I") + sub("0"), "tx", "end");
    /* −V₀ から立ち上がり、I₀ に下から近づく（I₀ をこえない）：f(u)＝1−(1＋u)e^(−u) */
    let d = "M24 " + oy + "H78";
    for (let i = 1; i <= 60; i++) { const x = 78 + i * (290 - 78) / 60, u = (x - 78) / 24; d += "L" + f1(x) + " " + f1(oy - (oy - 50) * (1 - (1 + u) * Math.exp(-u))); }
    g += '<path d="' + d + '" class="ls" fill="none"/>';
    g += T(78, oy + 16, "−" + it("V") + sub("0"), "tx", "middle") + L(78, oy - 4, 78, oy + 4, "ax");
    g += T(ox - 8, oy + 16, "O", "tx s", "middle") + T(296, oy + 18, it("V"), "lb", "end") + T(ox + 10, 24, it("I"), "lb");
    g += T(160, 192, "図2　電位差 " + it("V") + " と電流 " + it("I"), "tx s", "middle");
    return svg(310, 200, "電位差と光電流のグラフ（図2）", g);
  }
  function photo3(ext) {
    const ox = 46, oy = ext ? 136 : 160, nx = 118, top = 26;
    let g = '<path d="M' + ox + " " + oy + "H292" + '" class="ax"/>' + head(294, oy, 0) + '<path d="M' + ox + " " + (ext ? 220 : 172) + "V20" + '" class="ax"/>' + head(ox, 18, -Math.PI / 2);
    g += L(nx, oy, 280, top, "ls");
    g += T(nx, oy + 16, it("ν") + sub("0"), "tx", "middle") + T(ox - 8, oy + 14, "O", "tx s", "middle") + T(296, oy + 18, it("ν"), "lb", "end") + T(ox + 10, 24, it("V") + sub("0"), "lb");
    if (ext) {
      const k = (oy - top) / (280 - nx), y0 = oy + k * (nx - ox);
      g += L(ox, y0, nx, oy, "ld") + '<circle cx="' + ox + '" cy="' + f1(y0) + '" r="3.2" class="pt"/>' + T(ox + 8, y0 + 4, "切片", "tx s c2");
    }
    g += T(170, ext ? 232 : 192, "図3　振動数 " + it("ν") + " と阻止電圧 " + it("V") + sub("0"), "tx s", "middle");
    return svg(310, ext ? 240 : 200, "振動数と阻止電圧のグラフ（図3）", g);
  }
  F.add("photo", function (p) {
    return String(p[1] || "1").split(",").map((k) => (k === "1" ? photo1() : k === "2" ? photo2() : k === "3" ? photo3(false) : k === "3e" ? photo3(true) : "")).join("");
  });

  /* ══ latt：結晶格子での電子線の屈折と反射（θ＝40°・φ＝30° で描く：μ＞1 で法線に近づく）══ */
  F.add("latt", function () {
    const ys = [86, 136, 186], X = 184, th = 40 * Math.PI / 180, ph = 30 * Math.PI / 180, tp = Math.tan(ph), tt = Math.tan(th), up = 70;
    let g = '<rect x="10" y="' + ys[0] + '" width="320" height="118" class="cM" style="stroke:none"/>';
    ys.forEach((y, i) => { g += L(10, y, 330, y, "gd"); for (let x = 24; x < 330; x += 40) g += '<circle cx="' + x + '" cy="' + y + '" r="3.6" class="el"/>'; if (i) g += T(14, y - 5, i === 1 ? "格子面" : "", "tx s"); });
    g += T(322, 76, "真空", "tx s", "end") + T(322, 104, "結晶格子", "tx s", "end");
    /* 2本の電子線：上の面の下（1つ目の格子面）と、その下（2つ目）で反射 */
    [1, 2].forEach((k) => {
      const yb = ys[k], dx = (yb - ys[0]) * tp, xin = X - dx, xout = X + dx;
      g += L(xin - up * tt, ys[0] - up, xin, ys[0], "ls") + head(xin - up * tt * 0.45, ys[0] - up * 0.45, Math.atan2(up, up * tt));
      g += L(xin, ys[0], X, yb, "ls") + L(X, yb, xout, ys[0], "ls") + L(xout, ys[0], xout + up * tt, ys[0] - up, "ls") + head(xout + up * tt * 0.6, ys[0] - up * 0.6, Math.atan2(-up, up * tt));
    });
    /* 法線と角（2本目の入り口で） */
    const x2 = X - (ys[2] - ys[0]) * tp;
    g += L(x2, ys[0] - 46, x2, ys[0] + 44, "gd");
    g += '<path d="M' + f1(x2) + " " + (ys[0] - 30) + "A30 30 0 0 0 " + f1(x2 - 30 * Math.sin(th)) + " " + f1(ys[0] - 30 * Math.cos(th)) + '" class="ar" fill="none"/>' + T(x2 - 14, ys[0] - 34, it("θ"), "tx b", "middle");
    g += '<path d="M' + f1(x2) + " " + (ys[0] + 30) + "A30 30 0 0 0 " + f1(x2 + 30 * Math.sin(ph)) + " " + f1(ys[0] + 30 * Math.cos(ph)) + '" class="ar" fill="none"/>' + T(x2 + 9, ys[0] + 42, it("φ"), "tx b", "middle");
    /* 面間隔 d */
    g += arrow(304, ys[1] + 20, 304, ys[1] + 2) + arrow(304, ys[2] - 20, 304, ys[2] - 2) + L(304, ys[1] + 20, 304, ys[2] - 20, "ar") + T(312, (ys[1] + ys[2]) / 2 + 4, it("d"), "lb");
    g += T(20, 14, "入射電子線（加速電圧 " + it("V") + "）", "tx s") + T(300, 14, "反射電子線", "tx s", "end");
    return svg(340, 208, "結晶格子での電子線の屈折と反射", g);
  });

  /* ══ halfc：半減期のグラフ（N/N₀ と t/T）。"halfc:0.71" のように割合を書くと、その高さに印 ══ */
  F.add("halfc", function (p) {
    const L0 = 46, B = 160, W = 250, H = 130, tmax = 4;
    const X = (t) => L0 + t / tmax * W, Y = (r) => B - r * H;
    let g = '<path d="M' + L0 + " 18V" + B + "H" + (L0 + W + 12) + '" class="ax"/>' + head(L0, 16, -Math.PI / 2) + head(L0 + W + 14, B, 0);
    let d = ""; for (let i = 0; i <= 80; i++) { const t = tmax * i / 80; d += (i ? "L" : "M") + f1(X(t)) + " " + f1(Y(Math.pow(0.5, t))); }
    g += '<path d="' + d + '" class="ls" fill="none"/>';
    [1, 2, 3].forEach((t) => { g += L(X(t), Y(Math.pow(0.5, t)), X(t), B, "gd") + L(L0, Y(Math.pow(0.5, t)), X(t), Y(Math.pow(0.5, t)), "gd") + T(X(t), B + 14, t + it("T"), "tx s", "middle"); });
    g += T(L0 - 5, Y(1) + 4, "1", "tx s", "end") + T(L0 - 5, Y(0.5) + 4, "1/2", "tx s", "end") + T(L0 - 5, Y(0.25) + 4, "1/4", "tx s", "end");
    const r = Number(p[1]);
    if (r > 0 && r < 1) {
      const t = Math.log(r) / Math.log(0.5);
      g += '<circle cx="' + f1(X(t)) + '" cy="' + f1(Y(r)) + '" r="3.6" class="pt"/>' + L(X(t), Y(r), X(t), B, "ld") + T(X(t) + 6, Y(r) - 6, Math.round(r * 1000) / 10 + "%", "tx s c2");
    }
    g += T(L0 + 6, 24, it("N") + "/" + it("N") + sub("0"), "lb") + T(L0 + W + 12, B + 28, "時間 " + it("t") + "（" + it("T") + "：半減期）", "tx s", "end");
    return svg(320, 196, "半減期のグラフ", g);
  });
})();

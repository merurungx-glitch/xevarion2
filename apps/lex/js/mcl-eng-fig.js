/* ============================================================
   MagiLex — mcl-eng-fig.js（英語の資料のグラフ・2026-12-07 新規）
   ・MCLFig.add(名前, 関数) で登録する（問題の fig に名前を書く）。数値は、ここで作ったもの。
   ・engbar＝図書館のアンケート（横の棒グラフ）／engline＝引っこす前とあとの満足度（折れ線グラフ）
   ・色は CSS（.fig の中の ch-…）で決める＝ダークでも読める。点や棒に合わせると、値が出る（title）
   ============================================================ */
(function () {
  "use strict";
  const F = window.MCLFig;
  if (!F || !F.add) return;
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const T = (x, y, s, c, a) => '<text x="' + f1(x) + '" y="' + f1(y) + '" class="' + (c || "tx") + '"' + (a ? ' text-anchor="' + a + '"' : "") + ">" + s + "</text>";
  const L = (x1, y1, x2, y2, c) => '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" class="' + c + '"/>';
  const svg = (w, h, label, body) => '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + label + '">' + body + "</svg>";

  /* ══ engbar：不満に思っていること（人数）══ */
  F.add("engbar", function () {
    const D = [["Building", 16], ["Books", 27], ["Rules and service", 35], ["Other", 12]];
    const X0 = 116, W = 190, MAX = 40, Y0 = 44, STEP = 34, B = 20;
    let g = T(8, 18, "What are you not satisfied with?", "tx b") + T(332, 18, "(people)", "tx s", "end");
    D.forEach((d, i) => {
      const y = Y0 + i * STEP, w = d[1] / MAX * W, r = 4;
      g += T(X0 - 8, y + B / 2 + 4, d[0], "tx", "end") +
        '<path class="ch-b" d="M' + X0 + " " + y + "h" + f1(w - r) + "a" + r + " " + r + " 0 0 1 " + r + " " + r + "v" + (B - 2 * r) + "a" + r + " " + r + " 0 0 1 -" + r + " " + r + "h-" + f1(w - r) + 'z"><title>' + d[0] + ": " + d[1] + "</title></path>" +
        T(X0 + w + 7, y + B / 2 + 4, String(d[1]), "tx b");
    });
    g += L(X0, Y0 - 8, X0, Y0 + D.length * STEP - 6, "ch-x");
    return svg(340, Y0 + D.length * STEP + 2, "アンケートの結果の棒グラフ。Building 16人、Books 27人、Rules and service 35人、Other 12人", g);
  });

  /* ══ engline：生活の満足度（引っこしの前とあと）══ */
  F.add("engline", function () {
    const V = [[-3, 5.6], [-2, 5.5], [-1, 5.9], [0, 7.2], [1, 6.8], [2, 6.1], [3, 5.8], [4, 6.0], [5, 5.3]];
    const X0 = 40, X1 = 330, Y0 = 38, Y1 = 188, LO = 4, HI = 8;
    const X = (t) => X0 + 18 + (t + 3) / 8 * (X1 - X0 - 30), Y = (v) => Y1 - (v - LO) / (HI - LO) * (Y1 - Y0);
    let g = T(8, 18, "Life satisfaction", "tx b");
    for (let v = LO; v <= HI; v++) g += L(X0, Y(v), X1, Y(v), v === LO ? "ch-x" : "ch-g") + T(X0 - 7, Y(v) + 3.6, String(v), "tx s", "end");
    g += L(X(0), Y0 - 8, X(0), Y1, "ch-m") + T(X(0) + 5, Y0 - 1, "the move", "tx s");
    g += '<path class="ch-l" d="' + V.map((p, i) => (i ? "L" : "M") + f1(X(p[0])) + " " + f1(Y(p[1]))).join("") + '"/>';
    /* 値は、読み取りに使う所だけに付ける（− は線の下・＋ は線の上） */
    const LB = { "-2": -1, "-1": -2, 0: 2, 3: -1, 4: 1, 5: -1 };
    V.forEach((p) => {
      g += '<circle class="ch-d" cx="' + f1(X(p[0])) + '" cy="' + f1(Y(p[1])) + '" r="4.5"><title>' + (p[0] > 0 ? "+" : "") + p[0] + ": " + p[1].toFixed(1) + "</title></circle>" +
        T(X(p[0]), Y1 + 15, (p[0] > 0 ? "+" : p[0] < 0 ? "−" : "") + Math.abs(p[0]), "tx s", "middle");
      const k = LB[p[0]];
      if (k) g += k === 2 ? T(X(p[0]) + 8, Y(p[1]) - 6, p[1].toFixed(1), "tx b") : k === -2 ? T(X(p[0]) - 8, Y(p[1]) - 7, p[1].toFixed(1), "tx", "middle") : T(X(p[0]), Y(p[1]) + (k > 0 ? -10 : 18), p[1].toFixed(1), "tx", "middle");
    });
    g += T((X0 + X1) / 2, Y1 + 33, "Years before and after the move", "tx s", "middle");
    return svg(340, Y1 + 40, "引っこす前とあとの生活の満足度の折れ線グラフ。3年前 5.6、2年前 5.5、1年前 5.9、引っこした年 7.2、1年後 6.8、2年後 6.1、3年後 5.8、4年後 6.0、5年後 5.3", g);
  });
})();

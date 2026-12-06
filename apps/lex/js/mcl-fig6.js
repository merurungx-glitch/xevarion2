/* ============================================================
   MagiChemLex — mcl-fig6.js（新しい「基礎セット」の図・2026-12-07）
   ・mcl-fig.js の MCLFig.add(name, fn) で登録する（make("esep:s") のように「名前:引数」）。
   ・色は CSS（.fig の中のクラス）で決める＝ダークでも読める。線の色を変えるときは style で（class の色に勝つ）。
   ・esep … 2つの水溶液 X・Y の金属イオンの分離（沈殿A〜D・ろ液①②）。":s" は箱に答えを入れた解説用
     eph  … 3種類の酵素 A・B・C の、pH と反応の速さの関係（最適 pH は A 約2・B 約7・C 約8）
   ============================================================ */
(function () {
  "use strict";
  const F = window.MCLFig;
  if (!F || !F.add) return;
  const T = (x, y, s, c, a) => '<text x="' + x + '" y="' + y + '" class="' + (c || "tx") + '"' + (a ? ' text-anchor="' + a + '"' : "") + ">" + s + "</text>";
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const line = (x1, y1, x2, y2, c, extra) => '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" class="' + c + '"' + (extra || "") + "/>";
  /* 角丸の箱と、その中央の文字 */
  const box = (cx, y, w, s, cls, tc) => '<rect x="' + f1(cx - w / 2) + '" y="' + y + '" width="' + w + '" height="22" rx="6" class="' + (cls || "bx2") + '"/>' + T(f1(cx), y + 15, s, tc || "tx", "middle");
  /* 分かれ道：上の点 (x, y0) から下へ、y1 で左右 (xl, xr) に分かれて y2 まで */
  const fork = (x, y0, y1, xl, xr, y2) => '<path d="M' + x + " " + y0 + "V" + y1 + "M" + xl + " " + y2 + "V" + y1 + "H" + xr + "V" + y2 + '" class="ax"/>';

  /* ── 2つの水溶液の分離（基礎セット3 第4問）。上が X・下が Y ── */
  F.add("esep", (p) => {
    const sol = !!(p && p[1] === "s");
    const W = 84;
    /* 1つの流れ：oy＝上端・top＝はじめの水溶液・r1/r2＝加える試薬・nm＝[沈殿, ろ液, 沈殿, ろ液] の名前・ans＝答え */
    const flow = (oy, top, r1, r2, nm, ans) => {
      const lb = (i) => (sol ? ans[i] : nm[i]), tc = sol ? "tx s c1" : "tx";
      let g = box(200, oy, 250, top, "bx");
      g += fork(200, oy + 22, oy + 40, 110, 290, oy + 50) + T(206, oy + 35, "← " + r1, "tx s");
      g += box(110, oy + 50, W, lb(0), "bx2", tc) + box(290, oy + 50, W, "ろ液", "bx2");
      g += fork(290, oy + 72, oy + 90, 230, 350, oy + 100) + T(296, oy + 85, "← " + r2, "tx s");
      g += box(230, oy + 100, W, lb(1), "bx2", tc) + box(350, oy + 100, W, lb(2), "bx2", tc);
      return g;
    };
    let g = flow(4, "X：Ag⁺・Cu²⁺・Fe³⁺ をふくむ水溶液", "希塩酸を加える", "硫化水素を通じる",
      ["沈殿A", "沈殿B", "ろ液①"], ["AgCl（白）", "CuS（黒）", "Fe²⁺"]);
    g += line(20, 136, 380, 136, "gd");
    g += flow(146, "Y：Al³⁺・Zn²⁺・Ca²⁺ をふくむ水溶液", "アンモニア水を過剰に加える", "硫化水素を通じる",
      ["沈殿C", "沈殿D", "ろ液②"], ["Al(OH)₃（白）", "ZnS（白）", "Ca²⁺"]);
    return '<svg viewBox="0 0 400 272" role="img" aria-label="2つの水溶液の金属イオンの分離">' + g + "</svg>";
  });

  /* ── 酵素の反応の速さと pH（基礎セット5 第4問）── */
  F.add("eph", () => {
    const X0 = 44, Y0 = 186, SX = 23.5;   /* pH 0 の x・横軸の y・pH 1 あたりの幅 */
    const px = (ph) => X0 + ph * SX;
    let g = '<path d="M' + X0 + " 18V" + Y0 + "H" + (px(14) + 10) + '" class="ax"/>';
    for (let ph = 0; ph <= 14; ph += 2) g += line(px(ph), Y0, px(ph), Y0 + 5, "ax") + T(f1(px(ph)), Y0 + 18, ph + "", "tx s", "middle");
    g += T(px(14) + 12, Y0 + 4, "pH", "tx s");
    g += T(X0 + 6, 16, "反応の速さ", "tx s");
    /* 山形の曲線（中心 c・幅 s・高さ h） */
    const bell = (c, s, h, cls, st) => {
      let d = "";
      for (let ph = Math.max(0, c - 3.2); ph <= Math.min(14, c + 3.2) + 1e-9; ph += 0.2) {
        const y = Y0 - h * Math.exp(-Math.pow((ph - c) / s, 2) / 2);
        d += (d ? "L" : "M") + f1(px(ph)) + " " + f1(y);
      }
      return '<path d="' + d + '" class="' + cls + '"' + (st ? ' style="' + st + '"' : "") + "/>";
    };
    g += bell(2, 0.85, 132, "ls") + bell(7, 0.9, 118, "ld") + bell(8.3, 0.85, 140, "ls", "stroke:var(--ng)");
    g += T(f1(px(2)), Y0 - 140, "A", "tx b c1", "middle") + T(f1(px(6.6)), Y0 - 126, "B", "tx b c2", "middle") + T(f1(px(8.7)), Y0 - 148, "C", "tx b c3", "middle");
    return '<svg viewBox="0 0 400 214" role="img" aria-label="3種類の酵素の pH と反応の速さ">' + g + "</svg>";
  });
})();

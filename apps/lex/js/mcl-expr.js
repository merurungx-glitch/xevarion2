/* ============================================================
   MagiLex — mcl-expr.js（式の道具・2026-12-07 新規）
   ★★ 2026-12-07 ご指定「計算を全て行うと大変な場合もあるので、式を自分で組み立てて解答するものなどを検討したい」
   ・問題のファイルより先に読む（どの科目でも使う）。式の文字を「読む・計算する・きれいな形（HTML）にする」の3つ。
   ・式の書き方（問題のデータで使う）：  e*E*l^2/(2*m*v0^2)   h/sqrt(2*m*e*V)   6.6e-34*3.0e8/3.3e-7
       かけ算は * を必ず書く。v0・V_e・M_A・λ1・Δm・n' のような名前は、はじめの1字が記号・残りは小さい字（下つき）になる。
       π は円周率。1e-7 のような数は 10⁻⁷、1.0e-3 は 1.0×10⁻³ と出る。
   ・文の中では [[…]]：[[y = e*E*l^2/(2*m*v0^2)]] と書くと、分数や根号のついた式になる（＝・≒・＞・＜・→ は前後に空白を入れて書く）。
   ・H(文)：$V$ → 斜体の文字 ／ ^{…} 上つき ／ _{…} 下つき ／ [[…]] 式（mcl-phy.js の H に [[…]] を足したもの）
   ・解答で「式を組み立てる」仕組み（札・分数・根号のエディタ）は mcl-build.js。
   ============================================================ */
(function () {
  "use strict";

  /* ── 分数・根号・原子核（mcl-phy.js と同じ形。一覧の短い文では a/b・√(…) と読める字を隠して入れてある） ── */
  const hasOp = (s) => /[+＋\-−]/.test(String(s).replace(/<[^>]+>/g, "").replace(/[\^_]\{[^}]*\}/g, ""));
  const par = (s) => (hasOp(s) ? '<span class="mf-s">(</span>' + s + '<span class="mf-s">)</span>' : s);
  const fr = (n, d) => '<span class="mf"><span class="mf-n">' + par(n) + '</span><span class="mf-s">/</span><span class="mf-d">' + par(d) + "</span></span>";
  const RTS = '<svg class="mr-s" viewBox="0 0 10 32" preserveAspectRatio="none" aria-hidden="true"><path d="M0.6 19.5L3 17.6L6.4 31L9.6 0.75"/></svg>';
  const rt = (x) => '<span class="mr"><span class="mr-p">√(</span>' + RTS + '<span class="mr-x">' + x + '</span><span class="mr-p">)</span></span>';
  const nu = (a, z, s) => '<span class="nuc"><span>' + a + "</span><span>" + z + "</span></span>" + s;
  /* かっこ（中に分数・根号があるときは、背の高いかっこ） */
  const pr = (s) => (/class="m[fr]"/.test(s) ? '<span class="mp">(</span>' + s + '<span class="mp">)</span>' : "(" + s + ")");

  /* ── 読む ── */
  const TK = /\s*(?:(\d+\.?\d*(?:e[+\-]?\d+)?)|([A-Za-zΑ-Ωα-ω][A-Za-zΑ-Ωα-ω0-9_']*)|([+\-*/^()]))/y;
  function parse(src) {
    const s = String(src), tk = [];
    TK.lastIndex = 0;
    while (TK.lastIndex < s.length) {
      const at = TK.lastIndex;
      if (/^\s*$/.test(s.slice(at))) break;
      const m = TK.exec(s);
      if (!m) throw new Error("式が読めません：" + s);
      tk.push(m[1] != null ? ["n", m[1]] : m[2] != null ? ["v", m[2]] : [m[3]]);
    }
    let i = 0;
    const pk = () => (tk[i] ? tk[i][0] : "");
    function expr() { let a = term(); while (pk() === "+" || pk() === "-") { const o = tk[i++][0]; a = [o, a, term()]; } return a; }
    function term() { let a = un(); while (pk() === "*" || pk() === "/") { const o = tk[i++][0]; a = [o, a, un()]; } return a; }
    function un() { if (pk() === "-") { i++; return ["neg", un()]; } return pow(); }
    function pow() { const b = prim(); if (pk() === "^") { i++; return ["^", b, un()]; } return b; }
    function prim() {
      const t = tk[i++];
      if (!t) throw new Error("式が途中です：" + s);
      if (t[0] === "n") return t;
      if (t[0] === "v") {
        if (t[1] === "sqrt" && pk() === "(") { i++; const a = expr(); if (pk() !== ")") throw new Error("かっこ：" + s); i++; return ["r", a]; }
        return t;
      }
      if (t[0] === "(") { const a = expr(); if (pk() !== ")") throw new Error("かっこ：" + s); i++; return a; }
      throw new Error("式が読めません：" + s);
    }
    const a = expr();
    if (i < tk.length) throw new Error("式が読めません：" + s);
    return a;
  }

  /* ── 計算する（env＝文字の値） ── */
  function ev(a, env) {
    switch (a[0]) {
      case "n": return Number(a[1]);
      case "v": return a[1] === "π" ? Math.PI : env && env[a[1]] != null ? env[a[1]] : NaN;
      case "+": return ev(a[1], env) + ev(a[2], env);
      case "-": return ev(a[1], env) - ev(a[2], env);
      case "*": return ev(a[1], env) * ev(a[2], env);
      case "/": return ev(a[1], env) / ev(a[2], env);
      case "^": return Math.pow(ev(a[1], env), ev(a[2], env));
      case "neg": return -ev(a[1], env);
      case "r": return Math.sqrt(ev(a[1], env));
    }
    return NaN;
  }

  /* ── きれいな形にする ── */
  /* 名前：v0 → v₀・V_e → Vₑ・λ' → λ′・Δm → Δm。names に書いた名前は、その文（H を通す） */
  function name(id, names) {
    if (names && names[id]) return H(names[id]);
    if (id === "π") return "π";
    const f = FN.exec(id);   /* sinθ → sin θ（1つの札・1つの文字としてあつかう） */
    if (f) return f[1] + " " + (f[2].length > 1 && !/\d/.test(f[2]) ? "<var>" + f[2] + "</var>" : name(f[2]));
    const m = /^(Δ?)([A-Za-zΑ-Ωα-ω])('*)_?([A-Za-z0-9Α-Ωα-ω]*)('*)$/.exec(id);
    if (!m) return id;
    return m[1] + "<var>" + m[2] + "</var>" + (m[4] ? "<sub>" + m[4] + "</sub>" : "") + "′".repeat(m[3].length + m[5].length);
  }
  const FN = /^(sin|cos|tan)(.+)$/;
  const sci = (raw) => /e/.test(raw);
  function num(raw) {
    const m = /^([\d.]+)(?:e([+\-]?\d+))?$/.exec(raw);
    if (!m || m[2] == null) return String(raw);
    return (m[1] === "1" ? "" : m[1] + "×") + "10<sup>" + m[2].replace("+", "").replace("-", "−") + "</sup>";
  }
  const pureNum = (a) => a[0] === "n" || (a[0] === "v" ? false : a.slice(1).every((x) => Array.isArray(x) && pureNum(x)));
  const low = (a) => a[0] === "+" || a[0] === "-" || a[0] === "neg";
  function inl(a, names) {   /* 指数の中（1行で書く） */
    switch (a[0]) {
      case "n": return a[1];
      case "v": return name(a[1], names);
      case "neg": return "−" + inl(a[1], names);
      case "/": return inl(a[1], names) + "/" + inl(a[2], names);
      case "*": return inl(a[1], names) + inl(a[2], names);
      case "+": return inl(a[1], names) + "＋" + inl(a[2], names);
      case "-": return inl(a[1], names) + "−" + inl(a[2], names);
    }
    return html(a, names);
  }
  function flat(a, out) { if (a[0] === "*") { flat(a[1], out); flat(a[2], out); } else out.push(a); return out; }
  function html(a, names) {
    switch (a[0]) {
      case "n": return num(a[1]);
      case "v": return name(a[1], names);
      case "+": return html(a[1], names) + "＋" + (a[2][0] === "neg" ? pr(html(a[2], names)) : html(a[2], names));
      case "-": return html(a[1], names) + "−" + (low(a[2]) ? pr(html(a[2], names)) : html(a[2], names));
      case "neg": return "−" + (a[1][0] === "+" || a[1][0] === "-" ? pr(html(a[1], names)) : html(a[1], names));
      case "/": return fr(html(a[1], names), html(a[2], names));
      case "r": return rt(html(a[1], names));
      case "^": {
        const b = a[1], h = html(b, names), f = b[0] === "v" && !(names && names[b[1]]) ? FN.exec(b[1]) : null;
        if (f) return f[1] + "<sup>" + inl(a[2], names) + "</sup> " + name(b[1]).slice(f[1].length + 1);   /* sin²θ */
        return (b[0] === "v" && !(names && names[b[1]]) || (b[0] === "n" && !sci(b[1])) ? h : pr(h)) + "<sup>" + inl(a[2], names) + "</sup>";
      }
      case "*": {
        const f = flat(a, []);
        return f.map((x, i) => {
          let h = html(x, names);
          if (low(x) || (x[0] === "n" && sci(x[1]))) h = pr(h);
          const p = f[i - 1];
          const sp = /^(sin|cos|tan)/.test(h) ? " " : "";   /* sin の前は少しあける */
          return (p && pureNum(p) && pureNum(x) ? "×" : i ? sp : "") + h;
        }).join("");
      }
    }
    return "";
  }
  /* 文の中の式：＝ などの前後で分けて、それぞれを式にする */
  const REL = { "=": "＝", "≒": "≒", "≈": "≒", ">": "＞", "<": "＜", "→": " → ", "∝": "∝" };
  function X(src, names) {
    return String(src).split(/\s+(=|≒|≈|>|<|→|∝)\s+/).map((p, i) => {
      if (i % 2) return REL[p];
      try { return html(parse(p), names); } catch (e) { return H0(p); }
    }).join("");
  }
  /* 式に出てくる札（文字と数）。2乗などの指数の数は、x² のキーで入れるので札にしない */
  function atoms(a, out) {
    out = out || [];
    if (a[0] === "n" || a[0] === "v") { if (out.indexOf(a[1]) < 0) out.push(a[1]); return out; }
    if (a[0] === "^") { atoms(a[1], out); if (!(a[2][0] === "n" && /^[2-9]$/.test(a[2][1]))) atoms(a[2], out); return out; }
    a.slice(1).forEach((x) => { if (Array.isArray(x)) atoms(x, out); });
    return out;
  }
  const isNum = (id) => /^\d/.test(id);

  /* ── 文の書き方 ── */
  function H0(s) {
    return String(s)
      .replace(/\$([^$]+)\$/g, "<var>$1</var>")
      .replace(/\^\{([^}]*)\}/g, (m, x) => "<sup>" + x.replace(/-(?![^<]*>)/g, "−") + "</sup>")
      .replace(/_\{([^}]*)\}/g, "<sub>$1</sub>");
  }
  function H(s) {
    if (typeof s !== "string") return s;
    return H0(s.replace(/\[\[(.+?)\]\]/g, (m, x) => '<span class="xf">' + X(x) + "</span>"));   /* .xf＝式の途中で行を変えない（長いときだけ折り返す） */
  }

  window.MCLX = { parse, ev, html, X, name, num, atoms, isNum, H, fr, rt, nu, pr, RTS };
})();

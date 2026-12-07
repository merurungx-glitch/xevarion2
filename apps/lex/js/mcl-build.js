/* ============================================================
   MagiLex — mcl-build.js（組み立てて答える問題・2026-12-07 新規）
   ★★ 2026-12-07 ご指定「計算を全て行うと大変な場合もあるので、式を自分で組み立てて解答するものなどを検討したい」
   ・問題の種類（type）：
       "f"  … 式を組み立てる。a＝答えの式（mcl-expr.js の書き方）・lhs＝左辺・x＝よけいな札（空白区切り）・nm＝札の名前・
               alt＝ほかの正解の式・rl＝文字どうしの関係（["ν = c/λ"]）・u＝単位。
               判定は「文字にいろいろな値を入れて、答えの式と同じ値になるか」＝形がちがっても、正しい式なら正解
       "n" ＋ fx … 数で答える問題を、式を組み立てて答えてもよい（計算はおまかせ）。fx＝数の式・fxx＝よけいな数の札。「数値を入力」にも切りかえられる
       "w"  … 語句を並べかえる（英作文）。w＝"語句|語句|…"（正しい順）・x＝使わない語句・alt＝ほかの正しい順・lead／tail＝前後の文
       "t"  … 空所に語を入力する。b＝["kept|prevented", "going"]（空所ごとの正解。| は「または」）
   ・答え（P.sel）はいつも文字：式＝JSON（"[" で始まる）・並べかえ＝"2,0,1"・入力＝"kept|going"。"" ＝まだ
   ・式のエディタ：式は「並び（row）」の木。項目＝["s",札]・["o","+"|"-"]・["f",分子,分母]・["r",根号の中]・["p",かっこの中]・["^",数]（すぐ前の項目の何乗）。
     カーソル＝E.c { p:[[番号, 中の場所], …], i:その並びの何番目の前か }
   ・画面（mcl-ui.js）からは window.MCLBuild だけを使う。見た目は css/mcl.css の「組み立てて答える」
   ============================================================ */
(function () {
  "use strict";
  const X = window.MCLX;
  if (!X) return;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const BAD = new Error("式が途中");
  const isTree = (s) => typeof s === "string" && s.charAt(0) === "[";
  const own = (q) => !!q && (q.type === "f" || q.type === "w" || q.type === "t");
  const fxq = (q) => !!q && q.type === "n" && !!q.fx;
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  /* 問題の id で決まる並べかえ（同じ問題では、いつも同じ並び） */
  function mix(list, seed) { return list.map((v) => [hash(seed + "/" + v), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1]); }
  function shuffle(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = r[i]; r[i] = r[j]; r[j] = t; } return r; }

  /* ══════════════ 式 ══════════════ */
  function treeOf(s) { if (!isTree(s)) return []; try { const t = JSON.parse(s); return Array.isArray(t) ? t : []; } catch (e) { return []; } }
  /* 並びの値（途中の式なら BAD を投げる） */
  function evRow(row, env) {
    if (!row || !row.length) throw BAD;
    let sum = 0, sign = 1, fs = null, first = true;
    const prod = () => fs.reduce((a, b) => a * b, 1);
    row.forEach((it) => {
      if (it[0] === "o") {
        if (fs === null) { if (!first) throw BAD; } else { sum += sign * prod(); fs = null; }
        sign = it[1] === "-" ? -1 : 1; first = false; return;
      }
      if (it[0] === "^") { if (!fs || !fs.length) throw BAD; fs[fs.length - 1] = Math.pow(fs[fs.length - 1], it[1]); return; }
      const v = it[0] === "s" ? (X.isNum(it[1]) ? Number(it[1]) : X.ev(["v", it[1]], env))
        : it[0] === "f" ? evRow(it[1], env) / evRow(it[2], env)
          : it[0] === "r" ? Math.sqrt(evRow(it[1], env)) : evRow(it[1], env);
      (fs = fs || []).push(v); first = false;
    });
    if (fs === null) throw BAD;
    return sum + sign * prod();
  }
  /* 札：答えの式に出てくる文字と数 ＋ よけいな札 */
  function tilesOf(q) {
    if (q._tl) return q._tl;
    const ids = [], add = (s) => { if (s && ids.indexOf(s) < 0) ids.push(s); };
    X.atoms(X.parse(q.type === "n" ? q.fx : q.a)).forEach(add);
    String((q.type === "n" ? q.fxx : q.x) || "").split(/\s+/).forEach(add);
    const ns = ids.filter(X.isNum), vs = ids.filter((t) => !X.isNum(t));
    if (q.type === "f") ["1", "2"].forEach((d) => { if (ns.indexOf(d) < 0) ns.push(d); });
    return (q._tl = { vs: mix(vs, q.id || "x"), ns: q.type === "f" ? ns.sort((a, b) => Number(a) - Number(b)) : mix(ns, q.id || "x") });
  }
  const label = (q, id) => (X.isNum(id) ? X.num(id) : X.name(id, q.nm));
  /* 文字に入れる値（k＝何組目か） */
  function envOf(q, vars, k) {
    const e = {};
    vars.forEach((v) => { e[v] = 1.2 + (hash(v + "#" + k) % 1000) / 400; });
    (q.rl || []).forEach((r) => { const m = r.split(/\s*=\s*/); e[m[0]] = X.ev(X.parse(m[1]), e); });
    return e;
  }
  function varsOf(q) {
    const out = [];
    [q.a].concat(q.alt || []).forEach((s) => X.atoms(X.parse(s)).forEach((v) => { if (!X.isNum(v) && out.indexOf(v) < 0) out.push(v); }));
    String(q.x || "").split(/\s+/).forEach((v) => { if (v && !X.isNum(v) && out.indexOf(v) < 0) out.push(v); });
    return out;
  }
  const near = (a, b, r) => isFinite(a) && isFinite(b) && Math.abs(a - b) <= r * Math.max(Math.abs(a), Math.abs(b), 1e-300);
  function judgeF(q, sel) {
    const row = treeOf(sel), vars = varsOf(q);
    if (!row.length) return false;
    return [q.a].concat(q.alt || []).some((s) => {
      const ast = X.parse(s); let n = 0;
      for (let k = 1; k <= 6; k++) {
        const env = envOf(q, vars, k), w = X.ev(ast, env);
        if (!isFinite(w)) continue;
        let u; try { u = evRow(row, env); } catch (e) { return false; }
        if (!near(u, w, 1e-7)) return false;
        n++;
      }
      return n >= 2;
    });
  }
  function judgeFx(q, sel) {
    let v; try { v = evRow(treeOf(sel), {}); } catch (e) { return false; }
    if (!isFinite(v)) return false;
    if (near(v, X.ev(X.parse(q.fx), {}), 0.004)) return true;
    if (q.abs != null) return Math.abs(v - q.a) <= q.abs + 1e-9;
    return Math.abs(v - q.a) <= Math.abs(q.a) * (q.tol != null ? q.tol : 0.01) + 1e-300;
  }
  function readyF(q, sel) {
    const row = treeOf(sel);
    if (!row.length) return false;
    try { const v = evRow(row, q.type === "n" ? {} : envOf(q, varsOf(q), 1)); return q.type !== "n" || isFinite(v); } catch (e) { return false; }
  }

  /* ── 描く ── */
  const CARET = '<i class="fx-c"></i>';
  const samePath = (a, b) => a.length === b.length && a.every((s, i) => s[0] === b[i][0] && s[1] === b[i][1]);
  const isFactor = (it) => !!it && it[0] !== "o";
  const sciT = (it) => !!it && it[0] === "s" && X.isNum(it[1]) && /e/.test(it[1]);   /* 6.6×10⁻³⁴ のような数の札（文字の札 e ではない） */
  /* c ＝ カーソル（null なら、動かない式として描く） */
  function rowHTML(q, row, path, c) {
    const here = !!c && samePath(c.p, path), ps = esc(JSON.stringify(path));
    if (!row.length) return '<span class="fx-r emp' + (here ? " here" : "") + '"' + (c ? ' data-r="' + ps + '"' : "") + ">" + (here ? CARET : "") + (path.length ? "" : c ? '<em class="fx-ph">下の札を押して、式を作る</em>' : "") + "</span>";
    let h = "";
    for (let k = 0; k < row.length; k++) {
      const it = row[k], nx = row[k + 1];
      if (here && c.i === k) h += CARET;
      /* 何乗は、すぐ前の項目と1つにまとめて描く（右上にそろえるため） */
      if (it[0] !== "o" && it[0] !== "^" && nx && nx[0] === "^") {
        h += '<span class="fx-g">' + itemHTML(q, row, k, path, c);
        if (here && c.i === k + 1) h += CARET;
        h += itemHTML(q, row, k + 1, path, c) + "</span>";
        k++; continue;
      }
      h += itemHTML(q, row, k, path, c);
    }
    if (here && c.i === row.length) h += CARET;
    return '<span class="fx-r' + (here && path.length ? " here" : "") + '"' + (c ? ' data-r="' + ps + '"' : "") + ">" + h + "</span>";
  }
  function itemHTML(q, row, k, path, c) {
    const it = row[k], dk = c ? ' data-k="' + k + '"' : "";
    if (it[0] === "o") return '<span class="fx-i fx-o"' + dk + ">" + (it[1] === "-" ? "−" : "＋") + "</span>";
    if (it[0] === "^") return '<span class="fx-i fx-pw"' + dk + ">" + it[1] + "</span>";
    if (it[0] === "s") {
      const p = row[k - 1], num = X.isNum(it[1]), psci = sciT(p);
      return (isFactor(p) && (num || psci) ? '<span class="fx-x">×</span>' : "") + '<span class="fx-i"' + dk + ">" + label(q, it[1]) + "</span>";
    }
    const p = row[k - 1], x = sciT(p) ? '<span class="fx-x">×</span>' : "";
    if (it[0] === "f") return x + '<span class="mf fx-i"' + dk + '><span class="mf-n">' + rowHTML(q, it[1], path.concat([[k, 1]]), c) + '</span><span class="mf-d">' + rowHTML(q, it[2], path.concat([[k, 2]]), c) + "</span></span>";
    if (it[0] === "r") return x + '<span class="mr fx-i"' + dk + ">" + X.RTS + '<span class="mr-x">' + rowHTML(q, it[1], path.concat([[k, 1]]), c) + "</span></span>";
    return x + '<span class="fx-i fx-pp"' + dk + '><b class="fx-pr">(</b>' + rowHTML(q, it[1], path.concat([[k, 1]]), c) + '<b class="fx-pr">)</b></span>';
  }

  /* ── 式のエディタ ── */
  const E = { kind: "", el: null, q: null, api: null, T: [], c: { p: [], i: 0 } };
  const rowAt = (p) => { let r = E.T; p.forEach((st) => { r = r[st[0]][st[1]]; }); return r; };
  const sgn = (v) => String(v).replace("-", "−");
  function valueText(v) {
    const f = window.MCLUI && window.MCLUI.fmtNum;
    return f ? f(v) : sgn(v.toPrecision(4));
  }
  function mountF(el, q, api) {
    E.kind = "f"; E.el = el; E.q = q; E.api = api; E.T = treeOf(api.get()); E.c = { p: [], i: E.T.length };
    const tl = tilesOf(q);
    const tile = (id) => '<button class="fxt' + (X.isNum(id) ? " n" : "") + '" data-b="t" data-v="' + esc(id) + '">' + label(q, id) + "</button>";
    const key = (k, lb, cls, al) => '<button class="fxk' + (cls ? " " + cls : "") + '" data-b="k" data-v="' + k + '"' + (al ? ' aria-label="' + al + '"' : "") + ">" + lb + "</button>";
    el.innerHTML = '<div class="fxin">' + (api.top || "") +
      '<div class="fx-box" role="group" aria-label="組み立てている式">' + (q.lhs ? '<span class="fx-l">' + X.X(q.lhs) + "＝</span>" : "") + '<span class="fx-e"></span>' + (q.u ? '<span class="fx-u">' + (window.MCL ? window.MCL.fmt(q.u) : q.u) + "</span>" : "") + "</div>" +
      '<div class="fx-msg"></div>' +
      '<div class="fx-t" aria-label="札">' + tl.vs.map(tile).join("") + tl.ns.map(tile).join("") + "</div>" +
      '<div class="fx-k">' +
        key("frac", '<span class="mf"><span class="mf-n">□</span><span class="mf-d">□</span></span>', "", "分数") + key("sqrt", '<span class="mr">' + X.RTS + '<span class="mr-x">□</span></span>', "", "根号") + key("pow", "□<sup>2</sup>", "", "2乗（もう一度押すと3乗・4乗）") + key("par", "( )", "", "かっこ") + key("bs", "⌫", "del", "1つ消す") +
        key("+", "＋", "op", "足す") + key("-", "−", "op", "引く") + key("l", "←", "mv", "左へ") + key("r", "→", "mv", "右へ") + key("clr", "全消", "del", "全部消す") +
      "</div>" +
      '<details class="fx-help"><summary>式の作り方</summary><ul><li>かけ算は、札をつづけて押すだけ（記号はいりません）。</li><li>分数は、<b>分子の札を並べてから分数のキー</b>を押すと、分母にうつります（先に分数のキーを押してもかまいません）。</li><li>枠や式の中を押すと、その場所に入れられます。分数や √ の外へ出るときは → を押します。</li><li>2乗のキーは、すぐ前の札やかっこを2乗します（もう一度押すと3乗・4乗）。</li><li>形がちがっても、<b>同じ式になっていれば正解</b>です。</li></ul></details></div>';
    el.onclick = onF;
    paintF();
  }
  function saveF() { E.api.set(E.T.length ? JSON.stringify(E.T) : ""); paintF(); }
  function paintF() {
    const el = E.el; if (!el) return;
    const done = E.api.done(), box = el.querySelector(".fx-box"), ex = el.querySelector(".fx-e"), msg = el.querySelector(".fx-msg");
    if (!ex) return;
    ex.innerHTML = rowHTML(E.q, E.T, [], done ? null : E.c);
    let m = "";
    if (E.T.length) {
      try {
        const v = evRow(E.T, E.q.type === "n" ? {} : envOf(E.q, varsOf(E.q), 1));
        if (E.q.type === "n" && isFinite(v)) m = "計算すると <b>" + valueText(v) + "</b>" + (E.q.u ? " " + (window.MCL ? window.MCL.fmt(E.q.u) : E.q.u) : "");
      } catch (e) { m = '<span class="wait">まだ空いている枠や、途中の記号があります</span>'; }
    }
    if (msg) msg.innerHTML = m;
    const c = ex.querySelector(".fx-c");
    if (c && box) { const a = c.getBoundingClientRect(), b = box.getBoundingClientRect(); if (a.right > b.right - 14) box.scrollLeft += a.right - b.right + 40; else if (a.left < b.left + 14) box.scrollLeft -= b.left - a.left + 40; }
  }
  function onF(e) {
    if (!E.api || E.api.done()) return;
    const b = e.target.closest("[data-b]");
    if (b) { if (E.api.tap) E.api.tap(); if (b.dataset.b === "t") ins(["s", b.dataset.v]); else act(b.dataset.v); return; }
    const box = e.target.closest(".fx-box");
    if (!box) return;
    const re = e.target.closest("[data-r]") || box.querySelector("[data-r]");
    if (!re) return;
    const p = JSON.parse(re.dataset.r);
    /* 押した所の、いちばん近い項目の前か後ろへ */
    const kids = Array.from(re.querySelectorAll("[data-k]")).filter((k) => k.closest("[data-r]") === re);
    let i = 0;
    kids.forEach((k) => { const rc = k.getBoundingClientRect(); if (e.clientX > rc.left + rc.width / 2) i = Number(k.dataset.k) + 1; });
    E.c = { p, i }; paintF();
  }
  function ins(it) { rowAt(E.c.p).splice(E.c.i, 0, it); E.c.i++; saveF(); }
  function act(k) {
    const c = E.c, r = rowAt(c.p), pv = r[c.i - 1];
    if (k === "frac") {
      let j = c.i; while (j > 0 && r[j - 1][0] !== "o") j--;
      const num = r.splice(j, c.i - j);
      r.splice(j, 0, ["f", num, []]);
      E.c = { p: c.p.concat([[j, num.length ? 2 : 1]]), i: 0 };
      return saveF();
    }
    if (k === "sqrt" || k === "par") { r.splice(c.i, 0, [k === "sqrt" ? "r" : "p", []]); E.c = { p: c.p.concat([[c.i, 1]]), i: 0 }; return saveF(); }
    if (k === "pow") {
      if (!pv || pv[0] === "o") return;
      if (pv[0] === "^") { if (pv[1] >= 4) { r.splice(c.i - 1, 1); c.i--; } else pv[1]++; } else if (r[c.i] && r[c.i][0] === "^") { if (r[c.i][1] >= 4) r.splice(c.i, 1); else { r[c.i][1]++; c.i++; } } else { r.splice(c.i, 0, ["^", 2]); c.i++; }
      return saveF();
    }
    if (k === "+" || k === "-") { if (pv && pv[0] === "o") { pv[1] = k; return saveF(); } return ins(["o", k]); }
    if (k === "clr") { E.T = []; E.c = { p: [], i: 0 }; return saveF(); }
    if (k === "l") return left();
    if (k === "r") return right();
    if (k === "bs") return back();
  }
  const BOX = { f: 1, r: 1, p: 1 };
  function right() {
    const c = E.c, r = rowAt(c.p);
    if (c.i < r.length) { if (BOX[r[c.i][0]]) E.c = { p: c.p.concat([[c.i, 1]]), i: 0 }; else c.i++; }
    else if (c.p.length) {
      const st = c.p[c.p.length - 1], up = c.p.slice(0, -1), it = rowAt(up)[st[0]];
      E.c = it[0] === "f" && st[1] === 1 ? { p: up.concat([[st[0], 2]]), i: 0 } : { p: up, i: st[0] + 1 };
    }
    paintF();
  }
  function left() {
    const c = E.c, r = rowAt(c.p);
    if (c.i > 0) { const it = r[c.i - 1]; if (BOX[it[0]]) { const sl = it[0] === "f" ? 2 : 1; E.c = { p: c.p.concat([[c.i - 1, sl]]), i: it[sl].length }; } else c.i--; }
    else if (c.p.length) {
      const st = c.p[c.p.length - 1], up = c.p.slice(0, -1), it = rowAt(up)[st[0]];
      E.c = it[0] === "f" && st[1] === 2 ? { p: up.concat([[st[0], 1]]), i: it[1].length } : { p: up, i: st[0] };
    }
    paintF();
  }
  function back() {
    const c = E.c, r = rowAt(c.p);
    if (c.i > 0) {
      const it = r[c.i - 1];
      if (BOX[it[0]]) {
        const all = it.slice(1).every((x) => !x.length);
        if (!all) { const sl = it[0] === "f" ? 2 : 1; E.c = { p: c.p.concat([[c.i - 1, sl]]), i: it[sl].length }; return paintF(); }
      }
      r.splice(c.i - 1, 1); c.i--;
      /* 何乗だけが先頭に残らないように */
      if (r[c.i] && r[c.i][0] === "^" && (c.i === 0 || r[c.i - 1][0] === "o")) r.splice(c.i, 1);
      return saveF();
    }
    if (!c.p.length) return;
    /* 枠のはじめで消す：枠を外して中身だけ残す（分母のはじめなら、分子のおわりへ） */
    const st = c.p[c.p.length - 1], up = c.p.slice(0, -1), ur = rowAt(up), it = ur[st[0]];
    if (it[0] === "f" && st[1] === 2 && it[2].length) { E.c = { p: up.concat([[st[0], 1]]), i: it[1].length }; return paintF(); }
    const inner = it[0] === "f" ? it[1].concat(it[2]) : it[1];
    ur.splice.apply(ur, [st[0], 1].concat(inner));
    E.c = { p: up, i: st[0] + (it[0] === "f" && st[1] === 2 ? it[1].length : 0) };
    saveF();
  }
  /* キーボード（PC）。使ったら true */
  function key(e) {
    if (!E.el || !E.api || E.kind !== "f" || !document.contains(E.el) || E.api.done()) return false;
    const k = e.key;
    if (k === "ArrowLeft") { left(); return true; }
    if (k === "ArrowRight") { right(); return true; }
    if (k === "Backspace" || k === "Delete") { back(); return true; }
    if (k === "/") { act("frac"); return true; }
    if (k === "^") { act("pow"); return true; }
    if (k === "(") { act("par"); return true; }
    if (k === "+" || k === "-") { act(k); return true; }
    if (k === "*" || k === " ") return true;
    const tl = tilesOf(E.q), hit = tl.vs.concat(tl.ns).find((t) => t === k);
    if (hit) { ins(["s", hit]); return true; }
    return /^[0-9a-zA-Z)]$/.test(k) && !!E.T.length;   /* 組み立て中の、札にない文字（メモ・ヒントのキーと取りちがえない） */
  }

  /* ══════════════ 語句の並べかえ（英作文）══════════════ */
  const bars = (s) => String(s || "").split("|").map((x) => x.trim()).filter(Boolean);
  function chipsOf(q) { return q._ch || (q._ch = { a: bars(q.w), all: bars(q.w).concat(bars(q.x)) }); }
  const idxOf = (sel) => (sel ? String(sel).split(",").map(Number) : []);
  /* 文にする：頭は大文字・句読点の前の空白は取る */
  function sentence(q, words) {
    let s = [q.lead || ""].concat(words, []).filter(Boolean).join(" ") + (q.tail != null ? (/^[.,?!;:]/.test(q.tail) ? q.tail : " " + q.tail) : ".");
    s = s.replace(/\s+([.,?!;:])/g, "$1");
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function mountW(el, q, api) {
    E.kind = "w"; E.el = el; E.q = q; E.api = api;
    const C = chipsOf(q);
    let ord = shuffle(C.all.map((_, i) => i));
    for (let t = 0; t < 8 && ord.every((v, i) => v === i); t++) ord = shuffle(ord);
    E.ord = ord;
    el.innerHTML = '<div class="wdin"><div class="wd-a" aria-label="作っている英文"></div><div class="wd-p" aria-label="語句"></div>' +
      '<div class="wd-k"><button class="fxk del" data-b="wb">⌫ 1つもどす</button><button class="fxk del" data-b="wc">全部もどす</button></div></div>';
    el.onclick = (e) => {
      if (E.api.done()) return;
      const b = e.target.closest("[data-b]"); if (!b) return;
      let s = idxOf(E.api.get());
      const v = Number(b.dataset.v);
      if (b.dataset.b === "w+") { if (s.length >= chipsOf(E.q).a.length) { b.classList.remove("no"); void b.offsetWidth; b.classList.add("no"); return; } s.push(v); }
      else if (b.dataset.b === "w-") s.splice(v, 1);
      else if (b.dataset.b === "wb") s.pop();
      else if (b.dataset.b === "wc") s = [];
      if (E.api.tap) E.api.tap();
      E.api.set(s.join(",")); paintW();
    };
    paintW();
  }
  function paintW() {
    const q = E.q, C = chipsOf(q), s = idxOf(E.api.get()), el = E.el, done = E.api.done();
    const cap = (t, i) => (i === 0 && !q.lead ? t.charAt(0).toUpperCase() + t.slice(1) : t);
    const a = el.querySelector(".wd-a"); if (!a) return;
    a.innerHTML = (q.lead ? '<span class="wd-f">' + esc(q.lead) + "</span>" : "") +
      s.map((v, i) => '<button class="wdc on" data-b="w-" data-v="' + i + '"' + (done ? " disabled" : "") + ">" + esc(cap(C.all[v], i)) + "</button>").join("") +
      (s.length < C.a.length ? '<span class="wd-e">' + (s.length ? "あと " + (C.a.length - s.length) + " つ" : "下の語句を、順に押す") + "</span>" : "") +
      '<span class="wd-f">' + esc(q.tail != null ? q.tail : ".") + "</span>";
    const wp = el.querySelector(".wd-p"); if (wp) wp.innerHTML = E.ord.map((v) => '<button class="wdc' + (s.indexOf(v) >= 0 ? " used" : "") + '" data-b="w+" data-v="' + v + '"' + (s.indexOf(v) >= 0 || done ? " disabled" : "") + ">" + esc(C.all[v]) + "</button>").join("");
  }
  const nrm = (s) => String(s || "").toLowerCase().replace(/[‘’`´]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").replace(/\s*[.。]$/, "").trim();
  function judgeW(q, sel) {
    const C = chipsOf(q), t = nrm(idxOf(sel).map((i) => C.all[i]).join(" "));
    return [q.w].concat(q.alt || []).some((w) => nrm(bars(w).join(" ")) === t);
  }

  /* ══════════════ 空所に入力（英語）══════════════ */
  const NO = "①②③④⑤⑥";
  const blanks = (sel) => String(sel || "").split("|");
  function mountT(el, q, api) {
    E.kind = "t"; E.el = el; E.q = q; E.api = api;
    const v = blanks(api.get());
    el.innerHTML = '<div class="tpin">' + q.b.map((x, i) => '<label class="tp-r"><b>' + (q.b.length > 1 ? NO[i] : "答え") + '</b><input class="tp-i" data-i="' + i + '" value="' + esc(v[i] || "") + '" type="text" inputmode="text" lang="en" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="' + (q.ph && q.ph[i] ? esc(q.ph[i]) : "英語で入力") + '"></label>').join("") + "</div>";
    el.onclick = null;
    el.oninput = () => {
      const a = Array.from(el.querySelectorAll(".tp-i")).map((x) => x.value.replace(/\|/g, ""));
      E.api.set(a.some((x) => x.trim()) ? a.join("|") : "");
    };
    if (api.focus) setTimeout(() => { const f = el.querySelector(".tp-i"); if (f && !api.done()) try { f.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  const okT = (q, i, s) => bars(q.b[i]).some((x) => nrm(x) === nrm(s));
  function judgeT(q, sel) { const v = blanks(sel); return q.b.every((_, i) => okT(q, i, v[i])); }

  /* ══════════════ 外から使うもの ══════════════ */
  function mount(el, q, api) {
    el.oninput = null;
    if (q.type === "w") mountW(el, q, api);
    else if (q.type === "t") mountT(el, q, api);
    else mountF(el, q, api);
  }
  function ready(q, sel) {
    if (!sel) return false;
    if (q.type === "w") return idxOf(sel).length === chipsOf(q).a.length;
    if (q.type === "t") { const v = blanks(sel); return q.b.every((_, i) => v[i] && v[i].trim()); }
    return readyF(q, sel);
  }
  function judge(q, sel) {
    if (!sel) return false;
    return q.type === "w" ? judgeW(q, sel) : q.type === "t" ? judgeT(q, sel) : q.type === "f" ? judgeF(q, sel) : judgeFx(q, sel);
  }
  const unit = (q) => (q.u ? " " + (window.MCL ? window.MCL.fmt(q.u) : q.u) : "");
  function answerHTML(q) {
    if (q.type === "w") return '<span class="en">' + esc(sentence(q, chipsOf(q).a)) + "</span>";
    if (q.type === "t") return q.b.map((x, i) => { const a = bars(x); return (q.b.length > 1 ? NO[i] + "\u00a0" : "") + '<span class="en">' + esc(a[0]) + "</span>" + (a.length > 1 ? "<small>（" + a.slice(1).map(esc).join("・") + " も可）</small>" : ""); }).join("　");
    return (q.lhs ? X.X(q.lhs) + "＝" : "") + X.X(q.as || q.a, q.nm) + unit(q);
  }
  function yourHTML(q, sel) {
    if (!sel) return "";
    if (q.type === "w") { const C = chipsOf(q); return '<span class="en">' + esc(sentence(q, idxOf(sel).map((i) => C.all[i]))) + "</span>"; }
    if (q.type === "t") { const v = blanks(sel); return q.b.map((_, i) => (q.b.length > 1 ? NO[i] + "\u00a0" : "") + '<span class="en">' + esc(v[i] || "（なし）") + "</span>").join("　"); }
    return '<span class="fx-st">' + rowHTML(q, treeOf(sel), [], null) + "</span>" + unit(q);
  }
  /* 答え合わせのあと：色を付けて、押せなくする */
  function mark(q, sel, ok) {
    const el = E.el; if (!el) return;
    const box = el.querySelector(".fx-box, .wd-a"); if (box) box.classList.add(ok ? "ok" : "ng");
    if (E.kind === "f") paintF(); else if (E.kind === "w") paintW();
    if (E.kind === "t") { const v = blanks(sel); el.querySelectorAll(".tp-i").forEach((x, i) => { x.readOnly = true; x.blur(); x.closest(".tp-r").classList.add(okT(q, i, v[i]) ? "ok" : "ng"); }); }
    /* 札・キーは、もう使わないので片づける（解説がすぐ下に来る） */
    el.querySelectorAll(".fx-t, .fx-k, .fx-help, .wd-p, .wd-k, .fx-msg:empty").forEach((x) => x.remove());
    el.querySelectorAll("button").forEach((b) => { b.disabled = true; });
  }
  function typeLabel(q) {
    if (q.type === "f") return "札と分数・√ のキーで、<b>式を組み立てて</b>答えてください";
    if (q.type === "w") { const n = bars(q.x).length; return "語句を<b>並べかえて</b>、英文を完成させてください" + (n ? "（使わない語句が " + n + " つあります）" : ""); }
    if (q.type === "t") return q.b.length > 1 ? "空所に入る<b>語</b>を、それぞれ入力してください" : "空所に入る<b>語</b>を入力してください";
    return "";
  }
  window.MCLBuild = { own, fxq, isTree, mount, ready, judge, answerHTML, yourHTML, mark, key, typeLabel, tilesOf, sentence, chipsOf, evRow, treeOf };
})();

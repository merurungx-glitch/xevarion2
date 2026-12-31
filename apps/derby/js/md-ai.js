/* ============================================================
   MagiDerby × XEVYNAR（★ 2026-12-31）— レースの「予想」のタブと、ホームの大きなカードの「◎○▲」
   ・計算は XEVYNAR のもの（../../xevynar/keiba/ の engine.js・why.js・model.json）をそのまま使う。ここは見せかただけ
   ・使うときにはじめて読む。読めないとき（電波が無いなど）は、ホームでは何も出さず、タブでは言葉だけ
   ・描くのは md-ui.js（MD_AI.pick・MD_AI.tab を呼ぶ）。読めたら描きなおしてもらう
   ============================================================ */
(function () {
  "use strict";
  const N = window.MD_NET;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let E = null, W = null, M = null, P = null, ng = 0;
  const load = () => (P = P || Promise.all([import("../../xevynar/keiba/engine.js"), import("../../xevynar/keiba/why.js")])
    .then((m) => { E = m[0]; W = m[1]; return E.loadModel(); }).then((x) => { M = x; ng = 0; }).catch((e) => { P = null; ng = Date.now(); throw e; }));
  /* まだ読んでいなければ読んで、読めたら again() */
  const need = (again) => { if (M) return true; if (!ng || Date.now() - ng > 30000) load().then(again, again); return false; };

  const memo = new Map(), open = new Map();
  /** 予想（読めていて、出走馬の記録があるときだけ）。同じデータなら、前の計算を使う */
  function think(r, race, ex) {
    if (!M || !race || !race.horses || !Object.keys(race.horses).length) return null;
    const od = race.odds, use = ex && od && od.kind !== "yoso" ? ex : null, key = [race.upd, od && od.kind, od && od.at, use && use.at, race.result ? 1 : 0].join("|"), a = memo.get(r.rid);
    if (a && a.key === key) return a.o;
    let o = null; try { o = E.predict(M, race, { cls: E.classOf(r), odds: use }); } catch (e) { console.error(e); }
    memo.set(r.rid, { key: key, o: o });
    return o;
  }
  /* 印の絵（XEVYNAR のアプリと同じ形。字だと細くて見えにくいので、線の絵にする） */
  const MK = { "◎": '<circle cx="12" cy="12" r="9.2"/><circle cx="12" cy="12" r="3.9"/>', "○": '<circle cx="12" cy="12" r="8.6"/>', "▲": '<path class="f" d="M12 4 20.8 19.5H3.2z"/>', "△": '<path d="M12 4.5 20.5 19.2h-17z"/>', "☆": '<path d="m12 3.3 2.7 5.600 6.100.8-4.500 4.200 1.200 6.100-5.500-3-5.500 3 1.200-6.100-4.500-4.200 6.100-.8z"/>' };
  const mark = (m) => '<i class="ai-k k' + "◎○▲△☆".indexOf(m) + '" role="img" aria-label="' + m + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + MK[m] + "</svg></i>";
  const posOf = (race) => { const p = {}; ((race.result && race.result.rows) || []).forEach((x) => { p[x.hid] = N.posNum(x.pos); }); return p; };
  const pct = (p) => (p < 0.005 ? "<small>1%未満</small>" : Math.round(p * 100) + "<small>%</small>");
  const LOGO = '<img src="../../assets/apps/xevynar-96.webp" alt="" width="36" height="36">';

  /* 組み合わせの売れ方（odds/<id>.json）：XEVYNAR のアプリと同じ答えになるように、ホームでも読んでおく（1レース1回） */
  const asked = new Set();
  function exOf(r, race, again) {
    const ex = N.peek("odds/" + r.rid + ".json");
    if (!ex && M.mix.all && race.odds && race.odds.kind !== "yoso" && !asked.has(r.rid)) { asked.add(r.rid); N.odds(r.rid).then(again).catch(() => {}); }
    return ex;
  }
  /** ホームの大きなカードの1行：◎○▲（結果が出たら着順も）。again＝読めたときに描きなおす */
  function pick(r, race, again) {
    if (!r.rid || r.arch || !race || !need(again)) return "";
    const o = think(r, race, exOf(r, race, again)); if (!o) return "";
    const pos = posOf(race), chip = window.MD_UI.noChip;
    return '<button class="ai-p" data-race="' + r.rid + '" data-rt="ai">' + LOGO + '<span class="ai-t"><small>XEVYNAR の予想</small><span class="ai-m">' + o.list.slice(0, 3).map((x) => "<span>" + mark(x.mark) + (x.no ? chip(x.no, x.e.waku) : "") + "<b>" + esc(x.nm) + "</b>" + (pos[x.hid] ? "<em>" + (pos[x.hid] > 90 ? "―" : pos[x.hid] + "着") + "</em>" : "") + "</span>").join("") + "</span></span><i>›</i></button>";
  }
  const openOf = (rid, o) => { if (!open.has(rid)) open.set(rid, new Set([o.list[0].hid])); return open.get(rid); };
  function toggle(rid, hid) { const s = open.get(rid); if (!s) return; if (s.has(hid)) s.delete(hid); else s.add(hid); }

  /** レースの「予想」のタブ */
  function tab(r, race, ex, before, again) {   // before＝締切の前
    if (!need(again)) return ng ? '<div class="empty"><b>予想を読めませんでした</b><p>電波のよい所で、もう一度ひらいてください。</p></div>' : '<div class="empty"><div class="spin"></div><b>予想を読みこんでいます…</b></div>';
    const o = think(r, race, ex);
    if (!o) return '<div class="empty"><b>' + (race.result ? "このレースの予想はありません" : "まだ予想できません") + "</b><p>" + (race.result ? "出走馬の近走の記録が残っていないレースです。" : "出走馬が決まると、ここに予想が出ます。") + "</p></div>";
    const at = /(\d+:\d+)(:\d+)?$/.exec((race.odds && race.odds.at) || ""), pos = posOf(race), res = !!race.result, S = openOf(r.rid, o), mx = o.list[0].p || 1, chip = window.MD_UI.noChip;
    const say = o.kind === "none" ? "まだオッズが出ていないので、成績の記録だけで予想しています" : o.kind === "yoso" ? "いまは予想オッズなので、オッズが動くと予想も変わります" : (before && !res ? "いまの売れ方" + (at ? "（" + at[1] + "）" : "") : "締切のときの売れ方") + "と、成績の記録を合わせた予想です";
    return '<div class="ai"><div class="ai-h">' + LOGO + "<div><b>XEVYNAR の予想</b><small>" + say + "</small></div></div>" +
      '<div class="ai-l"><div class="ai-c"><span>馬を押すと理由</span><span>勝つ割合</span><span>' + (res ? "結果" : "3着まで") + "</span></div>" + o.list.map((x) => {
        const on = S.has(x.hid), w = on ? W.reasons(x, o.race) : null, li = (L, c) => L.map((t) => '<li class="' + c + '">' + esc(t) + "</li>").join("");
        return '<div class="ai-r' + (on ? " on" : "") + '"><button data-ai="' + esc(x.hid) + '" aria-expanded="' + on + '">' + (x.mark ? mark(x.mark) : '<i class="ai-k"></i>') + (x.no ? chip(x.no, x.e.waku) : "<u></u>") +
          '<span class="ai-n"><b>' + esc(x.nm) + '</b><s><i style="width:' + Math.max(1.5, x.p / mx * 100).toFixed(1) + '%"></i></s></span><em>' + pct(x.p) + "</em>" +
          (res ? '<em class="ps p' + pos[x.hid] + '">' + (!pos[x.hid] ? "–" : pos[x.hid] > 90 ? "―" : pos[x.hid] + "<small>着</small>") + "</em>" : '<em class="t">' + pct(x.p3) + "</em>") + "</button>" + (on ? "<ul>" + li(w.up, "up") + li(w.down, "dn") + "</ul>" : "") + "</div>";
      }).join("") + "</div>" +
      '<p class="ai-g">' + [["◎", "いちばん勝ちそう"], ["○", "2番手"], ["▲", "3番手"], ["△", "4・5番手"]].concat(o.kind === "none" ? [] : [["☆", "人気のわりに記録が良い馬"]]).map((x) => "<span>" + mark(x[0]) + x[1] + "</span>").join("") + "</p>" +
      (window.X2 ? '<button class="btn wide" data-a="aiGo" data-rid="' + r.rid + '">XEVYNAR でくわしく見る（展開・買い目など）</button>' : "") +
      '<p class="note">' + (N.isNar(r.rid) ? "地方競馬は答え合わせをしていないので、当たりやすさは分かりません。" : "過去のレースで調べると、◎の当たりやすさは1番人気の馬と同じくらいです。") + "かならず当たるものではありません。</p></div>";
  }
  window.MD_AI = { pick: pick, tab: tab, toggle: toggle };
})();

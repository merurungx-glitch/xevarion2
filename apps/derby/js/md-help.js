/* ============================================================
   MagiDerby — 使い方と馬券の説明（★★ 2026-10-26 ご指定「馬券の種類などの説明を見られるように。使い方をアニメーションで」）
   ------------------------------------------------------------
   ・MD_HELP.open("howto" | "types" | "rules")。画面の上の「？」・馬券を買う画面の「？ くわしく」から開く。
   ・使い方＝スマホの画面の絵の上を指が動いて、①レースを選ぶ → ②券種 → ③馬 → ④金額（足していく）→ ⑤購入 → ⑥結果の確認 を順に見せる
     （1場面 4〜5秒・自動で次へ。もどる／すすむ／もう一度）。動きを減らす設定では指を動かさず、場面だけ切りかえる。
   ・見た目は md.css の .mdh-*。数字（締切・1点の額など）と券種の色は md-data.js の値を使う。
   ・★ 2026-12-31 見本の画面を、作り直したレースのタブ・馬券のタブに合わせた。
   ============================================================ */
(function () {
  "use strict";
  const D = window.MD_DATA;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n) => Math.round(Number(n) || 0).toLocaleString("ja-JP");
  const RM = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  const LIVE_URL = "https://www.jra.go.jp/tvradio/racelive/";

  /* ══════════ 使い方（アニメ）の場面 ══════════
     k … 指が押す部品（data-k）。act … 押したときの変化（その場面の関数で） */
  const SCENES = [
    { cap: "① 発売中のレースの<b>「馬券を買う」</b>を押します",
      sub: "発売は<b>" + D.SALE_TXT + "</b> から。締切は発走の<b>" + D.CLOSE_BEFORE / 60 + "分前</b>（サーバーの時刻）",
      html: '<div class="mk-tabs"><i class="on">レース</i><i>カレンダー</i><i>馬券</i><i>データ</i></div><p class="mk-h">発売中の重賞</p>' +
        '<div class="mk-card"><div class="mk-ph"><span><i class="gp a">G1</i><em>発売中</em></span><b>天皇賞（秋）</b><small>東京 芝2000m</small></div>' +
        '<div class="mk-cd"><small>締切まで</small><b>2日 06:12:30</b></div><div class="mk-2"><i class="y" data-k="sale">馬券を買う</i><i>出馬表</i></div></div>',
      steps: [["sale", 1300]] },
    /* ★★ 2026-12-22 ②〜⑤は、作り直した「買う画面」（js/md-buy.js）に合わせた */
    { cap: "② <b>券種</b>を押します",
      sub: "札の数字の箱が、当てる着順です。押すとすぐ馬の画面へ進みます",
      html: '<div class="mk-hd2"><b>① 券種をえらぶ</b></div><div class="mk-ty2">' +
        [["単勝", "1着になる馬", "win"], ["複勝", "3着までに入る馬", "place"], ["馬連", "1・2着の2頭", "quin"], ["ワイド", "3着までに入る2頭", "wide"], ["3連複", "1〜3着の3頭", "trio"], ["3連単", "順番どおり", "tri"]].map((t, i) => '<i data-k="ty' + i + '" style="--c:' + D.TC[t[2]] + '"><b>' + t[0] + "</b><small>" + t[1] + "</small></i>").join("") + "</div>",
      steps: [["ty2", 1200, (sc) => { sc.querySelector('[data-k="ty2"]').classList.add("on"); }]] },
    { cap: "③ 人気やオッズを見ながら、<b>馬に印</b>を付けます",
      sub: "「くわしく」で近走や血統も見られます。「人気の組み合わせ」からえらぶこともできます",
      html: '<div class="mk-hd2"><b>② 馬をえらぶ</b><i>馬連</i></div><div class="mk-rows">' +
        [["サンプルC", "2.4", "1"], ["サンプルG", "4.8", "2"], ["サンプルA", "7.1", "3"], ["サンプルE", "12.6", "4"]].map((h, i) => '<span data-k="h' + i + '"><b>' + h[0] + "</b><small>" + h[1] + "倍<em>" + h[2] + "人気</em></small><i></i></span>").join("") +
        '</div><div class="mk-ft"><small data-k="pts">あと 2頭えらんでください</small><b data-k="next">金額へ ›</b></div>',
      steps: [["h0", 1000, (sc) => { sc.querySelector('[data-k="h0"]').classList.add("on"); sc.querySelector('[data-k="pts"]').textContent = "あと 1頭えらんでください"; }], ["h1", 1000, (sc) => { sc.querySelector('[data-k="h1"]').classList.add("on"); sc.querySelector('[data-k="pts"]').textContent = "馬連 1点・5.9倍"; }], ["next", 900]] },
    { cap: "④ <b>金額</b>はボタンを押すたびに足されます",
      sub: "「残して、ほかの馬券も買う」で、いくつでもまとめて買えます（1点 " + fmt(D.UNIT) + " XEVA から）",
      html: '<div class="mk-hd2"><b>③ 金額をきめる</b><i>1点の金額</i></div><div class="mk-amt"><b data-k="amt">0</b><small>XEVA</small></div>' +
        '<div class="mk-q"><i data-k="q1">＋100</i><i data-k="q5">＋500</i><i data-k="q10">＋1,000</i><i data-k="q50">＋5,000</i><i class="rs" data-k="rs">0にもどす</i></div>' +
        '<div class="mk-line" data-k="line">当たると <b data-k="win">―</b></div><div class="mk-ft"><small data-k="tot">金額を入れてください</small><b data-k="go">確認へ ›</b></div>',
      steps: [["q10", 1000, (sc) => setAmt(sc, 1000)], ["q10", 1000, (sc) => setAmt(sc, 2000)], ["go", 900]] },
    { cap: "⑤ 内容を見て、<b>「購入する」</b>",
      sub: "馬券チケットがあると、1枚で " + fmt(D.DTK) + " XEVA 分が買えます（先にチケットから使います）",
      html: '<div class="mk-hd2"><b>この内容で購入しますか？</b></div><div class="mk-line">馬連 サンプルC − サンプルG<br>1点 × 2,000</div>' +
        '<div class="mk-tot"><small>馬券チケット 1枚</small><b>−2,000</b></div><div class="mk-tot"><small>支払い</small><b>0 XEVA</b></div><div class="mk-buy" data-k="buy">購入する</div><div class="mk-toast" data-k="toast" hidden>✓ 購入しました：1枚・2,000 XEVA 分</div>',
      steps: [["buy", 1300, (sc) => { sc.querySelector('[data-k="toast"]').hidden = false; }]] },
    { cap: "⑥ 結果が届いたら、<b>「馬券」タブで券を押して確認</b>",
      sub: "確認したときに払い戻し。結果は<b>この端末がデータを受け取りしだい</b>（反映の時刻は前後します）",
      html: '<div class="mk-tabs"><i>レース</i><i>カレンダー</i><i class="on">馬券<em>1</em></i><i>データ</i></div>' +
        '<div class="mk-tk" data-k="tk"><div class="mk-tk-l"><small>2026年4回8日</small><b>東京</b><span>11 レース</span><small>天皇賞・秋</small></div><i class="mk-band"></i>' +
        '<div class="mk-tk-ty">馬<br>連</div><div class="mk-tk-r"><span><i>3</i>−<i>7</i></span><b>☆1,600<small>XEVA</small></b></div>' +
        '<div class="mk-rdy" data-k="rdy">結果が出ました！ タップして確認</div><div class="mk-stamp" data-k="stamp" hidden><b>的中</b><small>12,480</small></div></div>' +
        '<div class="mk-win" data-k="win" hidden>的中！ ＋12,480 XEVA</div>',
      steps: [["tk", 1300, (sc) => { sc.querySelector('[data-k="rdy"]').hidden = true; sc.querySelector('[data-k="stamp"]').hidden = false; sc.querySelector('[data-k="win"]').hidden = false; }]] },
  ];
  function setAmt(sc, v) {
    sc.querySelector('[data-k="amt"]').textContent = fmt(v);
    sc.querySelector('[data-k="win"]').textContent = fmt(v * 5.9) + " XEVA";
    sc.querySelector('[data-k="tot"]').textContent = "1点・" + fmt(v) + " XEVA";
  }

  /* ══════════ 馬券の種類 ══════════ */
  const TYPES = [
    { nm: "単勝", k: "win", en: "WIN", lv: 1, d: "<b>1着</b>になる馬を当てる", ex: "⑥ を買う → ⑥ が1着なら的中", pt: "1頭＝1点" },
    { nm: "複勝", k: "place", en: "PLACE", lv: 0, d: "<b>3着まで</b>に入る馬を当てる（出走が7頭以下は2着まで）", ex: "⑥ を買う → ⑥ が1〜3着なら的中", pt: "1頭＝1点・いちばん当たりやすい" },
    { nm: "枠連", k: "waku", en: "BRACKET", lv: 2, d: "1着と2着の<b>枠番</b>の組み合わせ（順番は問わない）", ex: "3枠−5枠 → 1・2着が3枠と5枠の馬なら的中（同じ枠どうしの「ゾロ目」もある）", pt: "枠順の発表前は買えません" },
    { nm: "馬連", k: "quin", en: "QUINELLA", lv: 2, d: "1着と2着の<b>馬番</b>の組み合わせ（順番は問わない）", ex: "3−7 → ③と⑦が1・2着なら、どちらが1着でも的中", pt: "2頭の組み合わせ1つ＝1点" },
    { nm: "ワイド", k: "wide", en: "WIDE", lv: 1, d: "<b>3着まで</b>に入る2頭の組み合わせ（順番は問わない）", ex: "3−7 → ③と⑦がどちらも3着までなら的中", pt: "当たりやすいぶん配当は控えめ" },
    { nm: "馬単", k: "exa", en: "EXACTA", lv: 3, d: "1着と2着を<b>着順どおり</b>に当てる", ex: "3→7 → ③が1着・⑦が2着のときだけ的中", pt: "馬連より難しく、配当は高め" },
    { nm: "3連複", k: "trio", en: "TRIO", lv: 3, d: "1〜3着の<b>3頭の組み合わせ</b>（順番は問わない）", ex: "3−5−7 → 1〜3着が③⑤⑦なら、どの順でも的中", pt: "3頭の組み合わせ1つ＝1点" },
    { nm: "3連単", k: "tri", en: "TRIFECTA", lv: 4, d: "1〜3着を<b>着順どおり</b>に当てる", ex: "3→5→7 → ③が1着・⑤が2着・⑦が3着のときだけ", pt: "いちばん難しく、いちばん高配当" },
  ];
  const MODES = [
    { nm: "えらぶだけ（ボックス）", d: "えらんだ馬の<b>すべての組み合わせ</b>", ex: "馬連 2頭 → 1点・3頭（3・5・7）→ 3点／3連単 4頭 → 24点" },
    { nm: "軸をきめる（ながし）", d: "<b>軸</b>の馬と<b>相手</b>の組み合わせ。馬単・3連単は「軸マルチ」＝軸が何着に来てもよい買い方", ex: "馬連 軸③・相手5頭 → 5点" },
    { nm: "列ごとに・着順どおり（フォーメーション）", d: "1着・2着…（1頭目・2頭目…）ごとに候補をえらぶ", ex: "3連単 1着[③] → 2着[①⑦] → 3着[①⑤⑦] → 4点" },
    { nm: "人気の組み合わせ", d: "人気の順の表から、買いたい組み合わせをそのままえらぶ", ex: "3連複の1・4・9番人気 → 3点" },
  ];

  /* ══════════ 画面 ══════════ */
  let el = null, sceneI = 0, timers = [], auto = true;
  function clearT() { timers.forEach((t) => clearTimeout(t)); timers = []; }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function shell() {
    if (el && el.isConnected) return el;
    el = document.createElement("div");
    el.id = "mdHelp"; el.className = "mdh";
    el.innerHTML = '<div class="mdh-bg" data-hx></div><div class="mdh-pane" role="dialog" aria-modal="true" aria-label="MagiDerby の使い方">' +
      '<div class="mdh-hd"><b>MagiDerby の使い方</b><button class="mdh-x" data-hx aria-label="閉じる">✕</button></div>' +
      '<div class="mdh-tabs"><button data-ht="howto">使い方<small>アニメ</small></button><button data-ht="types">馬券の種類</button><button data-ht="rules">きまり</button></div>' +
      '<div class="mdh-body"></div></div>';
    document.body.appendChild(el);
    el.addEventListener("click", (e) => {
      const t = e.target.closest("[data-hx],[data-ht],[data-hs]");
      if (!t) return;
      if (t.hasAttribute("data-hx")) { close(); return; }
      if (t.dataset.ht) { show(t.dataset.ht); return; }
      const v = t.dataset.hs;
      if (v === "prev") goScene(Math.max(0, sceneI - 1), true);
      else if (v === "next") goScene(Math.min(SCENES.length - 1, sceneI + 1), true);
      else if (v === "again") { auto = true; goScene(0, false); }
      else if (/^\d+$/.test(v)) goScene(Number(v), true);
    });
    return el;
  }
  function howtoHTML() {
    return '<div class="mdh-how"><div class="mk-phone"><div class="mk-screen"></div><i class="mk-fg" aria-hidden="true"></i></div>' +
      '<div class="mdh-cap"><p class="c"></p><p class="s"></p></div>' +
      '<div class="mdh-ctl"><button data-hs="prev" aria-label="もどる">‹</button><span class="mdh-dots">' + SCENES.map((_, i) => '<i data-hs="' + i + '"></i>').join("") + '</span><button data-hs="next" aria-label="すすむ">›</button></div>' +
      '<button class="mdh-again" data-hs="again">⟲ はじめから見る</button></div>';
  }
  function typesHTML() {
    const stars = (n) => "★".repeat(n + 1) + "☆".repeat(4 - n);
    return '<p class="mdh-lead">当たる条件がちがう<b>8つの券種</b>があります。むずかしい券種ほど、当たったときの払い戻し（配当）が大きくなります。</p>' +
      '<div class="mdh-types">' + TYPES.map((t) => '<div class="mdh-t" style="--c:' + D.TC[t.k] + '"><div class="mdh-th"><b>' + t.nm + "</b><small>" + t.en + '</small><span class="lv" title="むずかしさ">' + stars(t.lv) + "</span></div>" +
        '<p class="d">' + t.d + '</p><p class="ex"><i>例</i>' + esc(t.ex) + '</p><p class="pt">' + esc(t.pt) + "</p></div>").join("") + "</div>" +
      '<h4 class="mdh-h">買い方（2頭・3頭の券種）</h4><div class="mdh-modes">' + MODES.map((m) => '<div class="mdh-m"><b>' + m.nm + '</b><p>' + m.d + '</p><p class="ex"><i>例</i>' + esc(m.ex) + "</p></div>").join("") + "</div>" +
      '<p class="mdh-note">「点数」＝買い目（組み合わせ）の数。金額は<b>1点あたり</b>なので、合計は「点数 × 1点の金額」です。</p>';
  }
  function rulesHTML() {
    const li = (h, b) => "<li><b>" + h + "</b><span>" + b + "</span></li>";
    return '<ul class="mdh-rules">' +
      li("買えるレース", "JRA の <b>GⅠ</b>（障害レースをのぞく）、年末の東京大賞典、それと注目馬の出るレース。同じ週末にいくつあっても、それぞれ買えます") +
      li("賭けるもの", "XEVA（1 XEVA ＝ 1円）。1点 <b>" + fmt(D.UNIT) + " XEVA</b> から " + fmt(D.UNIT) + " XEVA 単位・1レース <b>" + fmt(D.MAX_PER_RACE) + " XEVA</b> まで") +
      li("馬券チケット", "1枚で <b>" + fmt(D.DTK) + " XEVA 分</b>の馬券が買えます（XEVA と合わせて使えます・おつりは出ません）。当たったときの払い戻しは、XEVA で買ったときと同じです") +
      li("払い戻し", "<b>実際の払戻金</b>（100円あたり）をそのまま 100 XEVA あたりで。例：単勝 530円 → 100 XEVA が 530 XEVA に") +
      li("発売の時間", "<b>" + D.SALE_TXT + "</b>（日曜のレースは4日前・土曜は3日前）〜 締切（<b>発走の" + D.CLOSE_BEFORE / 60 + "分前</b>）。時刻は端末の時計ではなくサーバーの時刻で判定。<b>オフラインでも買えます</b>（そのときは前に確かめた時刻をもとに判定し、つながったときに確かめ直します）") +
      li("枠順の発表前", "馬名で買えます（馬番は「?」）。発表されしだい券に本当の馬番が入ります。発表までに出走しなくなった馬を含む組は返還") +
      li("結果と払い戻し", "この端末が<b>結果のデータを受け取りしだい</b>。データは自動で集めているので、<b>反映の時刻は前後します</b>（ふつうはレースの数分〜数十分後。PC の自動取得の具合で、もっとおそくなることも）。結果が出た券は「馬券」タブで押して確認すると払い戻し") +
      li("東京大賞典（地方競馬）", "12月29日に大井競馬場で行われる、地方競馬の大きなレースです（ダート 2000m）。<b>出馬表が出しだい</b>（ふつうは2〜3日前）発売を始めます。買い方・締切・払い戻しの決まりは、ほかのレースと同じです") +
      li("返還", "出走取消・競走除外の馬を含む組み合わせは、その点の金額を返します（JRA と同じ）") +
      li("ライブ配信", 'JRA 公式の無料ライブ（グリーンチャンネル「中央競馬全レース中継」）。開催日の 9時〜17時ごろ・映像は20〜30秒ほど遅れます。<a href="' + LIVE_URL + '" target="_blank" rel="noopener">JRA 公式のレースライブ ↗</a>') +
      "</ul>";
  }
  function show(tab) {
    const box = shell(), body = box.querySelector(".mdh-body");
    clearT();
    box.querySelectorAll(".mdh-tabs button").forEach((b) => b.classList.toggle("on", b.dataset.ht === tab));
    body.innerHTML = tab === "types" ? typesHTML() : tab === "rules" ? rulesHTML() : howtoHTML();
    body.scrollTop = 0;
    if (tab === "howto") { auto = true; goScene(0, false); }
  }
  /* 場面を出して、指を順に動かす（manual＝自分で選んだ：自動で次へ進まない） */
  function goScene(i, manual) {
    clearT();
    if (manual) auto = false;
    sceneI = i;
    const box = el && el.querySelector(".mdh-how"); if (!box) return;
    const S = SCENES[i], scr = box.querySelector(".mk-screen"), fg = box.querySelector(".mk-fg");
    scr.innerHTML = '<div class="mk-sc">' + S.html + "</div>";
    box.querySelector(".mdh-cap .c").innerHTML = S.cap;
    box.querySelector(".mdh-cap .s").innerHTML = S.sub;
    box.querySelectorAll(".mdh-dots i").forEach((d, k) => d.classList.toggle("on", k === i));
    const sc = scr.firstChild;
    const rm = RM();
    fg.classList.remove("tap"); fg.style.opacity = rm ? "0" : "1";
    fg.style.transition = "none"; fg.style.left = "78%"; fg.style.top = "92%";
    void fg.offsetWidth;
    fg.style.transition = "";
    let t = 450;
    S.steps.forEach((st) => {
      const [k, dur, act] = st;
      later(() => {
        const tg = sc.querySelector('[data-k="' + k + '"]'); if (!tg) return;
        const pr = box.querySelector(".mk-phone").getBoundingClientRect(), r = tg.getBoundingClientRect();
        fg.style.left = ((r.left + r.width * 0.55 - pr.left) / pr.width * 100) + "%";
        fg.style.top = ((r.top + r.height * 0.6 - pr.top) / pr.height * 100) + "%";
      }, t);
      t += rm ? 200 : 650;
      later(() => {
        fg.classList.remove("tap"); void fg.offsetWidth; fg.classList.add("tap");
        const tg = sc.querySelector('[data-k="' + k + '"]'); if (tg) { tg.classList.remove("mk-hit"); void tg.offsetWidth; tg.classList.add("mk-hit"); }
        if (act) act(sc);
      }, t);
      t += dur;
    });
    if (auto && i < SCENES.length - 1) later(() => goScene(i + 1, false), t + 900);
  }
  function open(tab) {
    const box = shell();
    show(tab || "howto");
    requestAnimationFrame(() => box.classList.add("on"));
    try { if (window.XOS && window.XOS.haptic) window.XOS.haptic(); } catch (e) {}
  }
  function close() { clearT(); if (el) el.classList.remove("on"); }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && el && el.classList.contains("on")) close(); });
  window.MD_HELP = { open: open, close: close, LIVE_URL: LIVE_URL, isOpen: () => !!(el && el.classList.contains("on")) };
})();

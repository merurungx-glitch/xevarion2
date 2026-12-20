// MagiBurst II — 記録
// ・アカウントで同期する（橋の X2.appData＝core/appdata.js の burst。合わせ方は core/merge.js の mergeBurst＝
//   星は多いほう・最短ターンは小さいほう・はじめての印は両方・スキップは同じ日なら多いほう・編成や設定は新しいほう）
// ・レベルと経験値は共通のレベル（X2.level）。ここには持たない
// ・戦いの途中（続きから）は、この端末だけに残す（x2a.burst.resume）
(function (MB) {
  'use strict';
  const KEY = 'x2a.burst.v1', RES = 'x2a.burst.resume';
  const AD = window.X2 && window.X2.appData;
  const LVL = window.X2 && window.X2.level;
  const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});

  function norm(s) {
    s = obj(s);
    s.v = 1;
    s.stars = obj(s.stars);   // { 'garden-1': 3 }
    s.best = obj(s.best);     // { 'garden-1': 最短のターン }
    s.first = obj(s.first);   // { 'garden-1:c': 1（はじめてのクリア）, 'garden-1:s': 1（はじめての★3）, 'ex-shion:o': 1（EX が現れた） }
    const pa = Array.isArray(s.party) ? s.party : Object.values(obj(s.party));   // Firebase は配列を {0:…} にすることがある
    s.party = pa.filter((id) => MB.byId(id)).slice(0, 4);
    s.snd = s.snd !== false;
    s.bgm = s.bgm !== false;
    s.fast = !!s.fast;
    s.tips = obj(s.tips);     // 見た手引き { pull:1, link:1, fb:1 }
    const k = obj(s.skip);
    s.skip = { d: String(k.d || ''), n: Math.max(0, Number(k.n) || 0) };
    return s;
  }
  const parse = (j) => { try { return norm(JSON.parse(j || '{}')); } catch (e) { return norm({}); } };
  let last = '';
  function readAll() {
    let j = null;
    if (AD) { try { j = AD.load(); } catch (e) { j = null; } }
    if (!j) j = localStorage.getItem(KEY);
    last = j || '';
    return parse(j);
  }
  let S = readAll();
  const write = () => {
    S.at = Date.now();
    const j = JSON.stringify(S);
    last = j;
    let ok = false;
    if (AD) { try { ok = AD.save(j); } catch (e) { ok = false; } }
    if (!ok) { try { localStorage.setItem(KEY, j); } catch (e) { /* いっぱい */ } }
  };
  if (AD && AD.on) {
    AD.on(() => {
      let j = null;
      try { j = AD.load(); } catch (e) { j = null; }
      if (!j || j === last) return;
      last = j;
      S = parse(j);
      if (MB.onSync) MB.onSync();
    });
  }
  let lvT = 0;
  if (LVL) LVL.on(() => { clearTimeout(lvT); lvT = setTimeout(() => { if (MB.onSync) MB.onSync(); }, 60); });

  // 手元（127.0.0.1・localhost）で x2a.burst.devAll が '1' のときだけ、全員を持っていることにする（試し用）
  const LOCAL = /^(127\.0\.0\.1|localhost|[a-z0-9-]+\.localhost)$/.test(location.hostname);
  MB.devAll = LOCAL && localStorage.getItem('x2a.burst.devAll') === '1';
  // 見本（tools/demo.html・手元だけ）：全部のステージが開いていて、いつもそのステージの推奨Lvで戦う
  MB.demo = LOCAL && localStorage.getItem('x2a.burst.demo') === '1';
  MB.demoLv = 1;
  MB.owned = (id) => {
    if (MB.devAll) return true;
    try { return !!(window.X2 && X2.owned(id)); } catch (e) { return false; }
  };
  /** 凸（0〜3） */
  MB.awk = (id) => {
    let n = 0;
    try { n = window.X2 ? X2.copies(id) : 0; } catch (e) { n = 0; }
    return Math.max(0, Math.min(3, n - 1));
  };
  MB.lv = (id) => { if (MB.demo) return MB.demoLv; try { return LVL ? LVL.get(id).lv : 1; } catch (e) { return 1; } };
  MB.ownedChars = () => MB.CHARS.filter((c) => MB.owned(c.id));
  MB.statsOf = (id) => MB.stats(id, MB.lv(id), MB.awk(id));

  const now = () => { try { return new Date(X2.now()); } catch (e) { return new Date(); } };
  /** 日本の日付（'2026-12-18'） */
  const today = () => new Date(now().getTime() + 9 * 3600e3).toISOString().slice(0, 10);
  const uid = () => { try { return (X2.me() || {}).uid || ''; } catch (e) { return ''; } };

  MB.Save = {
    get: () => S,
    write,
    stars: (st) => S.stars[st] || 0,
    worldStars: (w) => MB.LIST[w].reduce((n, id) => n + (S.stars[id] || 0), 0),
    /** そのステージを遊べるか（作ってあって、1つ前をクリアしている・蓬莱は庭園の第3ノ園のあと） */
    open(st) {
      const d = MB.STAGES[st];
      if (!d) return false;
      if (MB.demo) return true;
      if (d.world === 'ex') return MB.Save.ex(st);
      if (d.world === 'hourai' && !S.stars[MB.HOURAI_KEY]) return false;
      const list = MB.LIST[d.world], i = list.indexOf(st);
      if (i <= 0 || d.no <= 1) return true;   // 練習と第1ノ園は、はじめから
      return (S.stars[list[i - 1]] || 0) > 0;
    },
    /** EX が現れたか（現れた EX は、消えない。印は first の '<id>:o'＝2台の記録は足しあわせ） */
    ex: (id) => MB.demo || !!S.first[id + ':o'],
    /** 蓬莱が開いているか */
    hourai: () => MB.demo || !!S.stars[MB.HOURAI_KEY],
    /** スキップ：★3 のステージを、1日3回まで */
    skipLeft: () => (S.skip.d === today() ? Math.max(0, MB.SKIP_MAX - S.skip.n) : MB.SKIP_MAX),
    useSkip() { if (MB.Save.skipLeft() <= 0) return false; S.skip = { d: today(), n: MB.SKIP_MAX - MB.Save.skipLeft() + 1 }; write(); return true; },
    party() {
      const p = S.party.filter((id) => MB.owned(id));
      return p;
    },
    setParty(p) { S.party = p.slice(0, 4); write(); },
    /** 勝ったときの記録とごほうび → { first, s3, xeva, gem, lvup, exp:[{ id, from, to }], best } */
    win(st, stars, turn, team) {
      const d = MB.STAGES[st], out = { first: false, s3: false, ex: '', ttl: '', xeva: 0, gem: 0, lvup: 0, exp: [], best: false };
      if (!S.first[st + ':c']) {
        S.first[st + ':c'] = 1;
        out.first = true;
        if (d.ttl) out.ttl = d.ttl;
        out.xeva += d.xeva;
        if (d.no > 0) { const f = MB.firstOf(d); out.gem += f.gem; out.lvup += f.lvup; }
      }
      if (stars >= 3 && d.no > 0 && !S.first[st + ':s']) { S.first[st + ':s'] = 1; out.s3 = true; out.gem += MB.STAR3.gem; }
      if (stars > (S.stars[st] || 0)) S.stars[st] = stars;
      // 最後のクエストをクリアすると、20%（イベントのあいだは 40%）で EX が現れる（スキップでは現れない）
      if (turn && d.ex) { const l = d.ex.filter((id) => !S.first[id + ':o']); if (l.length && Math.random() < MB.exRate().p) { out.ex = l[Math.floor(Math.random() * l.length)]; S.first[out.ex + ':o'] = 1; } }
      if (turn && (!S.best[st] || turn < S.best[st])) { out.best = !!S.best[st]; S.best[st] = turn; }
      write();
      const why = `MagiBurst II ${MB.WORLDS[d.world].n} ${MB.stageName(st)} クリア`;
      try { if (out.xeva || out.gem || out.lvup) X2.earn({ xeva: out.xeva, gem: out.gem, lvup: out.lvup }, why); } catch (e) { /* 手元 */ }
      out.exp = team.map((id) => { let r = { from: MB.lv(id), to: MB.lv(id) }; try { if (LVL) r = LVL.add(id, d.exp); } catch (e) { /* 手元 */ } return { id, from: r.from, to: r.to }; });
      return out;
    },
    // ── 途中から続き（この端末だけ・本人のものだけ）──
    keep(G) { try { localStorage.setItem(RES, JSON.stringify({ u: uid(), at: Date.now(), g: MB.Engine.save(G) })); } catch (e) { /* いっぱい */ } },
    drop() { localStorage.removeItem(RES); },
    /** 続きがあれば G を返す（1日まで） */
    resume() {
      try {
        const r = JSON.parse(localStorage.getItem(RES) || 'null');
        if (!r || r.u !== uid() || Date.now() - r.at > 864e5) return null;
        const G = MB.Engine.load(r.g);
        if (G.v !== MB.Engine.VER || !MB.STAGES[G.st] || G.phase !== 'aim' || !G.al.every((a) => MB.byId(a.id) && MB.owned(a.id))) return null;
        return G;
      } catch (e) { return null; }
    },
  };
})(window.MB);

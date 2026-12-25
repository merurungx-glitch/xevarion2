// MagiBurst II — 記録
// ・アカウントで同期する（橋の X2.appData＝core/appdata.js の burst。合わせ方は core/merge.js の mergeBurst＝
//   星は多いほう・最短ターンは小さいほう・はじめての印は両方・スキップは同じ日なら多いほう・編成や設定は新しいほう）
// ・★ 2026-12-21 ご指定「それぞれの星は、次から達成できなくても残す」：星は条件ごとの印（first の ':c' クリア・':h' HP 半分・':f' 目標のターン）。stars はその数
// ・レベルと経験値は共通のレベル（X2.level）。ここには持たない
// ・★ 2026-12-22 編成は名前つきで 10 組まで（teams＝[{ n, m:[4人] }]・tm＝いまえらんでいる組）
// ・★ 2026-12-22 毎月のごほうび（2027-01 から）：mc＝{ '2027-01': { 'garden-1':1 } }（その月にクリアしたか、パスで受け取った）・mt＝{ '2027-01':'hourai-12' }（前の月にクリアした、いちばん難しいクエスト）
// ・戦いの途中（続きから）は、この端末だけに残す（x2a.burst.resume）
(function (MB) {
  'use strict';
  const KEY = 'x2a.burst.v1', RES = 'x2a.burst.resume';
  const AD = window.X2 && window.X2.appData;
  const LVL = window.X2 && window.X2.level;
  const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});

  const TEAMS = 10, name = (n) => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 10) || '編成';
  function norm(s) {
    s = obj(s);
    s.v = 1;
    s.stars = obj(s.stars);   // { 'garden-1': 3 }
    s.best = obj(s.best);     // { 'garden-1': 最短のターン }
    s.first = obj(s.first);   // { 'garden-1:c': 1（はじめてのクリア）, 'garden-1:s': 1（はじめての★3）, 'ex-shion:o': 1（EX が現れた） }
    const pa = Array.isArray(s.party) ? s.party : Object.values(obj(s.party));   // Firebase は配列を {0:…} にすることがある
    s.party = pa.filter((id) => MB.byId(id)).slice(0, 4);
    const list = (v) => (Array.isArray(v) ? v : Object.values(obj(v)));
    s.teams = list(s.teams).map((t) => ({ n: name(obj(t).n), m: list(obj(t).m).filter((id) => MB.byId(id)).slice(0, 4) })).slice(0, TEAMS);
    if (!s.teams.length) s.teams = [{ n: '編成1', m: s.party.slice() }];
    s.tm = Math.max(0, Math.min(s.teams.length - 1, Math.floor(Number(s.tm)) || 0));
    s.mc = obj(s.mc); s.mt = obj(s.mt);
    s.snd = s.snd !== false;
    s.bgm = s.bgm !== false;
    s.fast = !!s.fast;
    // 前の記録（星の数だけ）から、条件ごとの印を作る：3＝ぜんぶ・最短ターンが目標より早い＝ターンの星・2つなのにターンがちがう＝HP の星
    Object.keys(s.stars).forEach((id) => {
      const d = MB.STAGES[id], n = s.stars[id], f = s.first;
      if (!d || !n) return;
      f[id + ':c'] = 1;
      if (n >= 3) { f[id + ':h'] = 1; f[id + ':f'] = 1; }
      if (s.best[id] && s.best[id] <= d.par) f[id + ':f'] = 1; else if (n === 2 && !f[id + ':f']) f[id + ':h'] = 1;
      s.stars[id] = Math.max(n, 1 + (f[id + ':h'] ? 1 : 0) + (f[id + ':f'] ? 1 : 0));
    });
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
  /** ★ 2026-12-21 スキルレベル（1〜5） */
  MB.sk = (id) => { try { return LVL && LVL.skill ? LVL.skill(id) : 1; } catch (e) { return 1; } };

  const now = () => { try { return new Date(X2.now()); } catch (e) { return new Date(); } };
  /** 日本の日付（'2026-12-18'） */
  const today = () => new Date(now().getTime() + 9 * 3600e3).toISOString().slice(0, 10);
  /** 持っている完凸（3凸）のキャラの数（WAVE CLEAR の回復がふえる） */
  MB.maxed = () => MB.CHARS.filter((c) => MB.owned(c.id) && MB.awk(c.id) >= 3).length;
  // ── 毎月のごほうび（★ 2026-12-22 ご提案）──
  //   月がかわると、はじめてのクリアのごほうびが、もう1回受け取れる。前の月にクリアした中で、いちばん難しいクエストから5つは、もう1回クリアする。
  //   それより前（やさしい）のクエストは、★3 なら「パス」で受け取れる（★3 でないものは、クリアすると受け取れる）
  const MON0 = '2027-01', MUST = 5;
  const month = () => today().slice(0, 7);
  const prevM = (m) => { const [y, k] = m.split('-').map(Number); return k > 1 ? `${y}-${String(k - 1).padStart(2, '0')}` : `${y - 1}-12`; };
  function topOf(m) {
    if (S.mt[m]) return S.mt[m];
    const now1 = obj(S.mc[m]), p = m === MON0 ? null : S.mc[prevM(m)];
    const l = MB.RANK.filter((id) => (p ? p[id] : S.first[id + ':c'] && !now1[id]));   // はじめの月と、前の月に遊んでいないときは、これまでの全部から
    if (l.length) S.mt[m] = l[l.length - 1];
    return S.mt[m] || '';
  }
  const uid = () => { try { return (X2.me() || {}).uid || ''; } catch (e) { return ''; } };

  /** ごほうびをわたす。橋の1回の上限にあわせて分ける */
  function pay(it, why) {
    const left = { ...it }, CAP = { xeva: 20000, gem: 50, lvup: 50, skup: 10, limsh: 5 };
    while (Object.values(left).some((n) => n > 0)) {
      const q = {};
      Object.keys(left).forEach((k) => { const n = Math.min(left[k], CAP[k] || 5); if (n > 0) { q[k] = n; left[k] -= n; } });
      try { X2.earn(q, why); } catch (e) { break; }
    }
  }
  /** 毎月の初クリアのごほうび（はじめてのクリアと同じ） */
  MB.monthOf = (id) => { const d = MB.STAGES[id], f = MB.firstOf(d); return { xeva: d.xeva, gem: f.gem || 0, lvup: f.lvup || 0 }; };

  MB.Save = {
    get: () => S,
    write,
    stars: (st) => S.stars[st] || 0,
    /** 条件ごとの星 [クリア, HP 半分以上, 目標のターンまで] */
    marks: (st) => ['c', 'h', 'f'].map((k) => !!S.first[`${st}:${k}`]),
    worldStars: (w) => MB.LIST[w].reduce((n, id) => n + (S.stars[id] || 0), 0),
    /** そのステージを遊べるか（作ってあって、1つ前をクリアしている・蓬莱は庭園の第3ノ園のあと） */
    open(st) {
      const d = MB.STAGES[st];
      if (!d) return false;
      if (MB.demo) return true;
      if (d.world === 'ex') return MB.Save.ex(st);
      if (d.world === 'judge') return MB.Save.judge();
      if (MB.WORLDS[d.world].pair && !S.stars[MB.JUDGE_KEY]) return false;   // ★ 2026-12-26 紅蓮の祭壇・深海の竜宮も、蓬莱天宮のあと
      if (d.world === 'hourai' && !S.stars[MB.HOURAI_KEY]) return false;
      const list = MB.LIST[d.world], i = list.indexOf(st);
      if (i <= 0 || d.no <= 1) return true;   // 練習と第1ノ園は、はじめから
      return (S.stars[list[i - 1]] || 0) > 0;
    },
    /** EX が現れたか（現れた EX は、消えない。印は first の '<id>:o'＝2台の記録は足しあわせ） */
    ex: (id) => MB.demo || !!S.first[id + ':o'],
    /** 天界の審判が開いているか */
    judge: () => MB.demo || !!S.stars[MB.JUDGE_KEY],
    /** 蓬莱が開いているか */
    hourai: () => MB.demo || !!S.stars[MB.HOURAI_KEY],
    /** スキップ：★3 のステージを、1日3回まで */
    skipLeft: () => (S.skip.d === today() ? Math.max(0, MB.SKIP_MAX - S.skip.n) : MB.SKIP_MAX),
    useSkip() { if (MB.Save.skipLeft() <= 0) return false; S.skip = { d: today(), n: MB.SKIP_MAX - MB.Save.skipLeft() + 1 }; write(); return true; },
    /** いまえらんでいる編成（持っている子だけ） */
    party: () => S.teams[S.tm].m.filter((id) => MB.owned(id)),
    setParty(p) { S.party = p.slice(0, 4); write(); },
    TEAMS,
    teams: () => S.teams,
    team: () => S.tm,
    setTeam(p) { const t = S.teams[S.tm]; if (t.m.join() === p.join()) return; t.m = p.slice(0, 4); write(); },
    useTeam(i) { if (!S.teams[i]) return; S.tm = i; write(); },
    addTeam() { if (S.teams.length >= TEAMS) return false; let k = S.teams.length + 1; while (S.teams.some((t) => t.n === `編成${k}`)) k++; S.teams.push({ n: `編成${k}`, m: [] }); S.tm = S.teams.length - 1; write(); return true; },
    nameTeam(n) { S.teams[S.tm].n = name(n); write(); },
    delTeam() { if (S.teams.length < 2) return; S.teams.splice(S.tm, 1); S.tm = Math.max(0, S.tm - 1); write(); },
    /** 今月のごほうび → { m, n:'1月', must（もう1回クリアする5つ）, pass（パスで受け取れる）, rest（★3 でないので、クリアする）, done, all } か null（始まる前） */
    month() {
      const m = month();
      if (m < MON0) return null;
      const t0 = S.mt[m], top = topOf(m), c = obj(S.mc[m]), k = MB.RANK.indexOf(top), ever = MB.RANK.filter((id) => S.first[id + ':c'] || c[id]);
      if (top && !t0) write();
      const base = ever.filter((id) => MB.RANK.indexOf(id) <= k), must = base.slice(-MUST), low = base.slice(0, -MUST);
      return { m, n: `${Number(m.slice(5))}月`, top, must, pass: low.filter((id) => !c[id] && (S.stars[id] || 0) >= 3), rest: ever.filter((id) => !c[id] && !must.includes(id) && !(low.includes(id) && (S.stars[id] || 0) >= 3)), done: (id) => !!c[id], all: ever, got: ever.filter((id) => c[id]).length };
    },
    /** 今月の初クリアのごほうびが、まだのクエストか（1度もクリアしていないクエストは、ふつうの「はじめてのクリア」） */
    monthly: (id) => { const q = MB.Save.month(); return !!q && !!S.first[id + ':c'] && !q.done(id) && MB.RANK.includes(id); },
    /** パスで、まとめて受け取る → { n, it } か null */
    pass() {
      const q = MB.Save.month();
      if (!q || !q.pass.length) return null;
      const it = { xeva: 0, gem: 0, lvup: 0 }, c = S.mc[q.m] = obj(S.mc[q.m]);
      q.pass.forEach((id) => { c[id] = 1; const g = MB.monthOf(id); Object.keys(it).forEach((k) => { it[k] += g[k]; }); });
      write();
      pay(it, `MagiBurst II ${q.n}のごほうび（パス ${q.pass.length}クエスト）`);
      return { n: q.pass.length, it };
    },
    /** ★ 2026-12-21 ご指定「すでにクリアした人にも、ふえた報酬を」：前にクリアしたクエストの宝を、まとめてわたす → { n（クエストの数）, it } か null */
    makeup() {
      const l = Object.keys(MB.STAGES).filter((id) => S.first[id + ':c'] && !S.first[id + ':k'] && MB.treasureOf(MB.STAGES[id]));
      if (!l.length) return null;
      const it = {};
      l.forEach((id) => { S.first[id + ':k'] = 1; Object.entries(MB.treasureOf(MB.STAGES[id])).forEach(([k, n]) => { it[k] = (it[k] || 0) + n; }); });
      write();
      pay(it, 'MagiBurst II クリアずみのクエストの宝');
      return { n: l.length, it };
    },
    /** ★ 2026-12-21 マルチプレイで、まだ開いていないクエストを手伝ったとき：経験値だけ */
    help(st, team, xm) {
      const d = MB.STAGES[st];
      try { if (X2.event && X2.event.count) X2.event.count(); } catch (e) { /* 手元 */ }
      return { first: false, s3: false, ex: '', ttl: '', xeva: 0, gem: 0, lvup: 0, tr: null, best: false, up: [], exp: team.map((id) => MB.Save.exp(id, d.exp * xm)) };
    },
    exp(id, n) { let r = { from: MB.lv(id), to: MB.lv(id) }; try { if (LVL) r = LVL.add(id, Math.round(n)); } catch (e) { /* 手元 */ } return { id, from: r.from, to: r.to }; },
    /** 勝ったときの記録とごほうび（mk＝{ h, f } この回に達成した条件・xm＝経験値の倍率：マルチプレイ 1.5倍）→ { marks, up,  first, s3, xeva, gem, lvup, tr（クエストの宝）, exp:[{ id, from, to }], best } */
    win(st, mk, turn, team, xm = 1) {
      const d = MB.STAGES[st], out = { first: false, s3: false, ex: '', ttl: '', xeva: 0, gem: 0, lvup: 0, tr: null, exp: [], best: false, up: [] };
      const mo = month(), list = turn && MB.RANK.includes(st);   // スキップは、月のクリアに数えない
      if (list) {
        if (mo >= MON0) topOf(mo);
        const c = S.mc[mo] = obj(S.mc[mo]);
        if (!c[st]) { c[st] = 1; if (mo >= MON0 && S.first[st + ':c']) { out.mon = `${Number(mo.slice(5))}月`; const g = MB.monthOf(st); out.xeva += g.xeva; out.gem += g.gem; out.lvup += g.lvup; } }
        Object.keys(S.mc).forEach((k) => { if (k < prevM(mo)) delete S.mc[k]; }); Object.keys(S.mt).forEach((k) => { if (k < mo) delete S.mt[k]; });
      }
      if (!S.first[st + ':c']) {
        S.first[st + ':c'] = 1;
        out.first = true;
        if (d.ttl) out.ttl = d.ttl;
        out.xeva += d.xeva;
        if (d.no > 0) { const f = MB.firstOf(d); out.gem += f.gem; out.lvup += f.lvup; }
      }
      ['h', 'f'].forEach((k) => { if (mk[k] && !S.first[`${st}:${k}`]) { S.first[`${st}:${k}`] = 1; out.up.push(k); } });
      const stars = 1 + (S.first[st + ':h'] ? 1 : 0) + (S.first[st + ':f'] ? 1 : 0);   // 前にとった星も、のこる
      if (stars >= 3 && d.no > 0 && !S.first[st + ':s']) { S.first[st + ':s'] = 1; out.s3 = true; out.gem += MB.STAR3.gem; }
      if (stars > (S.stars[st] || 0)) S.stars[st] = stars;
      // 最後のクエストをクリアすると、20%（イベントのあいだは 40%）で EX が現れる（スキップでは現れない）
      if (turn && d.ex) { const l = d.ex.filter((id) => !S.first[id + ':o']); if (l.length && Math.random() < MB.exRate().p) { out.ex = l[Math.floor(Math.random() * l.length)]; S.first[out.ex + ':o'] = 1; } }
      if (turn && (!S.best[st] || turn < S.best[st])) { out.best = !!S.best[st]; S.best[st] = turn; }
      const tr = turn ? MB.treasureOf(d) : null;
      if (tr && !S.first[st + ':k']) { S.first[st + ':k'] = 1; out.tr = tr; }
      write();
      const why = `MagiBurst II ${MB.WORLDS[d.world].n} ${MB.stageName(st)} クリア`;
      try { if (out.xeva || out.gem || out.lvup) X2.earn({ xeva: out.xeva, gem: out.gem, lvup: out.lvup }, why); } catch (e) { /* 手元 */ }
      try { if (out.tr) X2.earn(out.tr, why); if (turn && X2.event && X2.event.count) X2.event.count(); } catch (e) { /* 手元 */ }
      out.exp = team.map((id) => MB.Save.exp(id, d.exp * xm));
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

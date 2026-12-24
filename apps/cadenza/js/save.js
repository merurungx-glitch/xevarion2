// MagiCadenza — 記録
// ★ 2026-12-15 ご指摘「ゲームデータが同期されていない」：II のアカウントで同期する（橋の X2.appData＝core/appdata.js の cadenza・
//   合わせ方は core/merge.js の mergeCadenza＝Lv は高いほう・星は多いほう・ごほうびの印は両方）。
//   前の端末だけの記録（x2a.cadenza.v1）は、アカウントの記録がまだ無いときに1回だけ移して消す（同じ端末の別のアカウントへ混ざらない）
(function (MC) {
  'use strict';
  const KEY = 'x2a.cadenza.v1';
  const AD = window.X2 && window.X2.appData;
  // ★ 12-18 レベルはアプリで共通（core/level.js）。S.lv はこれまでの Lv の記録＝共通のレベルの土台になるので、消さない・書きたさない
  const LVL = window.X2 && window.X2.level;

  function norm(s) {
    s = s && typeof s === 'object' ? s : {};
    s.v = 1;
    s.lv = s.lv && typeof s.lv === 'object' ? s.lv : {};          // { id: { lv, exp } }
    s.clear = s.clear && typeof s.clear === 'object' ? s.clear : {}; // { '1-1': 星の数 }
    const pa = Array.isArray(s.party) ? s.party : (s.party && typeof s.party === 'object' ? Object.values(s.party) : []);   // Firebase は配列を {0:…} にすることがある
    s.party = pa.filter((id) => MC.byId(id)).slice(0, 4);
    s.snd = s.snd !== false;
    s.bgm = s.bgm !== false;   // ★ 12-15 BGM（効果音とは別）
    s.auto = !!s.auto;
    s.howto = !!s.howto;
    // ★ 12-16 自分で（AUTO なしで）勝った回数 { '1-1': 2 }（AUTO の開放）・手引きを見た戦いの数
    s.wins = s.wins && typeof s.wins === 'object' ? s.wins : {};
    s.helpN = Math.max(0, Number(s.helpN) || 0);
    s.ov = Math.max(0, Math.floor(Number(s.ov)) || 0);   // ★ 2026-12-25 クリスタルにする前の、はんぱの経験値
    s.starRw = s.starRw && typeof s.starRw === 'object' ? s.starRw : {};   // ★ 12-15 星のごほうびを受け取った印 { '1-5': 1 }（章-星の数）
    // ★ 12-15 所持キャラの並び替え・絞り込み（sort: lv/power/el/role/name・el/role/type: '' はすべて）
    const v = s.view && typeof s.view === 'object' ? s.view : {};
    s.view = { sort: ['lv', 'power', 'el', 'role', 'name'].includes(v.sort) ? v.sort : 'lv', el: MC.EL[v.el] ? v.el : '', role: MC.ROLE[v.role] ? v.role : '', type: MC.TYPE[v.type] ? v.type : '' };
    return s;
  }
  const parse = (j) => { try { return norm(JSON.parse(j || '{}')); } catch (e) { return norm({}); } };
  let last = '';
  function readAll() {
    let j = null;
    if (AD) { try { j = AD.load(); } catch (e) { j = null; } }
    if (!j) {
      const local = localStorage.getItem(KEY);
      if (local && AD) {
        // 前の端末だけの記録を、アカウントへ1回だけ移す
        let ok = false;
        try { ok = AD.save(local); } catch (e) { ok = false; }
        if (ok) localStorage.removeItem(KEY);
      }
      j = local;
    }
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
  // ほかの端末の記録が同期で入ったら、読みなおして画面を描きなおす（自分が書いたものは見送る）
  if (AD && AD.on) {
    AD.on(() => {
      let j = null;
      try { j = AD.load(); } catch (e) { j = null; }
      if (!j || j === last) return;
      last = j;
      S = parse(j);
      if (MC.onSync) MC.onSync();
    });
  }

  // ほかの端末・キャラ詳細でレベルが変わったとき
  let lvT = 0;
  if (LVL) LVL.on(() => { clearTimeout(lvT); lvT = setTimeout(() => { if (MC.onSync) MC.onSync(); }, 60); });

  // 手元（127.0.0.1・localhost）で x2a.cadenza.devAll が '1' のときだけ、全員を持っていることにする（試作の確かめ用）
  const LOCAL = /^(127\.0\.0\.1|localhost|[a-z0-9-]+\.localhost)$/.test(location.hostname);
  MC.devAll = LOCAL && localStorage.getItem('x2a.cadenza.devAll') === '1';

  MC.owned = (id) => {
    if (MC.devAll) return true;
    try { return !!(window.X2 && X2.owned(id)); } catch (e) { return false; }
  };
  /** 凸（0〜3） */
  MC.awk = (id) => {
    let n = 0;
    try { n = window.X2 && X2.copies ? X2.copies(id) : (MC.owned(id) ? 1 : 0); } catch (e) { n = 0; }
    if (MC.devAll && n < 1) n = 1;
    return Math.max(0, Math.min(3, n - 1));
  };
  /** ★ 2026-12-21 スキルレベル（1〜5・アプリで共通） */
  MC.sk = (id) => { try { return LVL && LVL.skill ? LVL.skill(id) : 1; } catch (e) { return 1; } };
  MC.ownedChars = () => MC.CHARS.filter((c) => MC.owned(c.id));

  MC.Save = {
    get: () => S,
    write,
    lv: (id) => LVL ? LVL.get(id).lv : (S.lv[id] && S.lv[id].lv) || 1,
    exp: (id) => LVL ? LVL.get(id).exp : (S.lv[id] && S.lv[id].exp) || 0,
    /** 経験値を足す → { from, to }（レベルの前とあと） */
    addExp(id, n) {
      if (LVL) return LVL.add(id, n);
      const r = S.lv[id] || (S.lv[id] = { lv: 1, exp: 0 });
      const from = r.lv;
      r.exp += n;
      while (r.lv < MC.LV_MAX && r.exp >= MC.expNeed(r.lv)) { r.exp -= MC.expNeed(r.lv); r.lv++; }
      if (r.lv >= MC.LV_MAX) r.exp = 0;
      return { from, to: r.lv };
    },
    /** ★ 2026-12-25 ご指定：Lv 最大の子が受け取る経験値は、レベルアップクリスタルに（OV_EXP で1個）。足す前によぶ → あふれる経験値 */
    over(id, n) {
      let left = 0;
      for (let l = MC.Save.lv(id); l < MC.LV_MAX; l++) left += MC.expNeed(l);
      return Math.max(0, n - Math.max(0, left - MC.Save.exp(id)));
    },
    /** あふれた経験値をためて、クリスタルにして渡す → { exp, n（もらった数）, rest（つぎの1個まで） }。はんぱは記録に残す（みんなのぶんを合わせる） */
    addOver(exp) {
      if (!(exp > 0) || !window.X2) return null;
      S.ov += exp;
      const n = Math.min(50, Math.floor(S.ov / MC.OV_EXP));   // 50＝橋の1回の上限
      let got = 0;
      if (n) { try { got = X2.earn({ lvup: n }, 'MagiCadenza Lv 最大の経験値').lvup || 0; } catch (e) { got = 0; } }
      S.ov -= got * MC.OV_EXP;
      return { exp, n: got, rest: Math.max(0, MC.OV_EXP - S.ov) };
    },
    stars: (st) => S.clear[st] || 0,
    /** 章の星の合計 */
    chStars: (ch) => ch.stages.reduce((s, id) => s + (S.clear[id] || 0), 0),
    /** ★ 12-15 星のごほうび：届いたのにまだ受け取っていないものを受け取る（お財布へ）→ 受け取ったもの [{ ch, n, items }] */
    claimStarRw() {
      const got = [];
      MC.CHAPTERS.forEach((ch) => {
        const have = MC.Save.chStars(ch);
        (ch.rw || []).forEach((r) => {
          const k = `${ch.id}-${r.n}`;
          if (have < r.n || S.starRw[k]) return;
          S.starRw[k] = 1;
          got.push({ ch: ch.id, n: r.n, items: r.items });
          try { if (window.X2) X2.earn(r.items, `MagiCadenza 第${ch.id}章 ★${r.n} のごほうび`); } catch (e) { /* 手元 */ }
        });
      });
      if (got.length) write();
      return got;
    },
    setStars(st, n) { if (n > (S.clear[st] || 0)) S.clear[st] = n; },
    /** ★ 12-16 自分で勝った回数・AUTO を使えるか */
    wins: (st) => Math.min(MC.AUTO_WINS, Number(S.wins[st]) || 0),
    autoOk: (st) => (Number(S.wins[st]) || 0) >= MC.AUTO_WINS,
    addWin(st) { S.wins[st] = Math.min(99, (Number(S.wins[st]) || 0) + 1); return S.wins[st]; },
    /** ★ 12-16 手引き（① 技をえらぶ・② 引っぱって、はなす）を出すか */
    showHelp: () => (S.helpN || 0) < 2,
    /** そのステージを遊べるか（前のステージをクリアしている） */
    open(st) {
      if (MC.STAGES[st] && MC.STAGES[st].event && !MC.eventOn()) return false;   // ★ 12-15 イベントのステージはイベントのあいだだけ
      const list = MC.listOf(st);
      const i = list.indexOf(st);
      return i <= 0 || (S.clear[list[i - 1]] || 0) > 0;
    },
    /** 編成（持っていない子は外す。空なら持っている子を前から） */
    party() {
      let p = S.party.filter((id) => MC.owned(id));
      if (!p.length) p = MC.ownedChars().slice(0, 4).map((c) => c.id);
      return p;
    },
    setParty(p) { S.party = p.slice(0, 4); write(); },
  };
  MC.statsOf = (id) => MC.stats(id, MC.Save.lv(id), MC.awk(id));
})(window.MC);

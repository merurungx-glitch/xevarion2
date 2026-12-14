// MagiCadenza — 記録（この端末だけ・x2a.cadenza.v1）
// ★ 試作のあいだは端末の中だけ。本番では II の同期（core/appdata.js＋merge.js）にのせる
(function (MC) {
  'use strict';
  const KEY = 'x2a.cadenza.v1';

  function norm(s) {
    s = s && typeof s === 'object' ? s : {};
    s.v = 1;
    s.lv = s.lv && typeof s.lv === 'object' ? s.lv : {};          // { id: { lv, exp } }
    s.clear = s.clear && typeof s.clear === 'object' ? s.clear : {}; // { '1-1': 星の数 }
    s.party = Array.isArray(s.party) ? s.party.filter((id) => MC.byId(id)).slice(0, 4) : [];
    s.snd = s.snd !== false;
    s.auto = !!s.auto;
    s.howto = !!s.howto;
    s.starRw = s.starRw && typeof s.starRw === 'object' ? s.starRw : {};   // ★ 12-15 星のごほうびを受け取った印 { '1-5': 1 }（章-星の数）
    return s;
  }
  let S;
  try { S = norm(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = norm({}); }
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* いっぱい */ } };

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
  MC.ownedChars = () => MC.CHARS.filter((c) => MC.owned(c.id));

  MC.Save = {
    get: () => S,
    write,
    lv: (id) => (S.lv[id] && S.lv[id].lv) || 1,
    exp: (id) => (S.lv[id] && S.lv[id].exp) || 0,
    /** 経験値を足す → { from, to }（レベルの前とあと） */
    addExp(id, n) {
      const r = S.lv[id] || (S.lv[id] = { lv: 1, exp: 0 });
      const from = r.lv;
      r.exp += n;
      while (r.lv < MC.LV_MAX && r.exp >= MC.expNeed(r.lv)) { r.exp -= MC.expNeed(r.lv); r.lv++; }
      if (r.lv >= MC.LV_MAX) r.exp = 0;
      return { from, to: r.lv };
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
    /** そのステージを遊べるか（前のステージをクリアしている） */
    open(st) {
      const list = MC.stageList();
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

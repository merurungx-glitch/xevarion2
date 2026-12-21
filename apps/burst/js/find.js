// MagiBurst II — キャラの絞り込みと並び替え（★ 2026-12-21 ご指定「絞り込みボタンから、複数選択・名前検索・並び替えも」）
// キャラ一覧（chars）と、編成・マルチプレイのキャラえらび（pick）の2つで使う。えらんだ条件は、アプリを開いているあいだだけおぼえる。
// 同じ段でいくつかえらぶと「どれかに合う子」・ちがう段をえらぶと「どの段にも合う子」
(function (MB) {
  'use strict';
  const UI = MB.UI, { esc, fmt, elIc, GI } = UI.parts, F = MB.Find = {}, $ = (id) => document.getElementById(id);
  const ELS = Object.keys(MB.EL), ROLES = Object.keys(MB.ROLE), KEYS = ['el', 'gim', 'role', 'type', 'have'];
  const SORT = { fit: 'おすすめ', power: '総合力', lv: 'Lv', atk: '攻撃', hp: 'HP', spd: 'スピード', awk: '凸', el: '属性', role: 'ROLE', name: '名前' };
  const HAVE = { own: '仲間の子', no: 'まだいない子', max: '完凸の子', fav: 'お気に入り' };
  const blank = (sort) => ({ q: '', el: [], gim: [], role: [], type: [], have: [], sort, rev: false });
  const base = (k) => (k === 'chars' ? 'power' : 'fit');   // はじめの並び
  const V = { chars: blank('power'), pick: blank('fit') };
  let D = null, at = '';   // 板の中でえらんでいる途中のもの

  // 名前：漢字・ひらがな・カタカナ・英字のどれでも
  const fold = (s) => String(s || '').normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60)).replace(/[\s:.・]/g, '');
  const KEY = {};
  const key = (id) => {
    if (!KEY.ok) { KEY.ok = 1; (window.X2 && X2.faces ? X2.faces() : []).forEach((f) => { KEY[f.id] = f; }); }
    return KEY[id] || {};
  };
  const names = (c) => [c.name, key(c.id).key, key(c.id).kana].map(fold);
  const kana = (c) => fold(key(c.id).kana || c.name);

  const st = (id) => MB.statsOf(id);
  const NUM = { power: (id) => MB.powerOf(st(id)), lv: (id) => MB.lv(id), atk: (id) => st(id).atk, hp: (id) => st(id).hp, spd: (id) => st(id).spd, awk: (id) => MB.awk(id) };
  const isIn = { el: (c, v) => c.el === v, gim: (c, v) => MB.hasAnti(c.id, v), role: (c, v) => c.role === v, type: (c, v) => c.type === v, have: (c, v) => (v === 'own' ? MB.owned(c.id) : v === 'no' ? !MB.owned(c.id) : v === 'fav' ? !!(X2.isFav && X2.isFav(c.id)) : X2.isMax(c.id)) };
  const ok = (c, v) => (!v.q || names(c).some((n) => n.includes(fold(v.q)))) && KEYS.every((g) => !v[g].length || v[g].some((x) => isIn[g](c, x)));
  /** 条件に合う子を、えらんだ順に。list は、はじめから「おすすめの順」（編成）で渡す */
  function view(k, list, v = V[k]) {
    const l = list.filter((c) => ok(c, v)).map((c, i) => ({ c, i, p: NUM.power(c.id), o: MB.owned(c.id) ? 1 : 0 }));
    const by = v.sort === 'fit' ? (a, b) => a.i - b.i : v.sort === 'name' ? (a, b) => (kana(a.c) < kana(b.c) ? -1 : kana(a.c) > kana(b.c) ? 1 : a.i - b.i)
      : v.sort === 'el' ? (a, b) => ELS.indexOf(a.c.el) - ELS.indexOf(b.c.el) || b.p - a.p : v.sort === 'role' ? (a, b) => ROLES.indexOf(a.c.role) - ROLES.indexOf(b.c.role) || b.p - a.p
        : (a, b) => NUM[v.sort](b.c.id) - NUM[v.sort](a.c.id) || b.p - a.p || a.i - b.i;
    return l.sort((a, b) => (k === 'chars' ? b.o - a.o : 0) || (v.rev ? by(b, a) : by(a, b))).map((x) => x.c);   // 一覧では、仲間の子がいつも先
  }
  F.view = (k, list) => view(k, list);
  F.count = (k) => KEYS.reduce((n, g) => n + V[k][g].length, V[k].q ? 1 : 0);

  // ── 画面に出すもの ──
  const T = { el: (v) => MB.EL[v].en, gim: (v) => `${MB.GIM[v].n}に強い`, role: (v) => MB.ROLE[v].en, type: (v) => MB.TYPE[v].en, have: (v) => HAVE[v] };
  const FUNNEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16l-6.2 7.3v5.4L10.2 20v-7.2z"/></svg>';
  /** 絞り込みのボタン */
  F.btn = (k, long) => { const n = F.count(k); return `<button class="fd-b${n ? ' on' : ''}" data-a="fd" data-k="${k}">${FUNNEL}${long ? '絞り込み・並び替え' : '絞り込み'}${n ? `<em>${n}</em>` : ''}</button>`; };
  /** いま効いている条件の札（押すと外れる） */
  F.chips = (k) => {
    const v = V[k], x = (g, q, t) => `<button class="fd-c" data-a="fdDel" data-k="${k}" data-g="${g}" data-v="${esc(q)}" aria-label="${esc(t)} を外す">${esc(t)}<i>×</i></button>`;
    const l = [...(v.q ? [x('q', '', `「${v.q}」`)] : []), ...KEYS.flatMap((g) => v[g].map((q) => x(g, q, T[g](q))))];
    if (v.sort !== base(k) || v.rev) l.unshift(x('sort', '', `${SORT[v.sort]}${v.rev ? '（逆）' : ''}順`));
    return l.length > 1 ? `${l.join('')}<button class="fd-c all" data-a="fdClr" data-k="${k}">すべて外す</button>` : l.join('');
  };
  /** カードの下の数字：並び替えている数（いつもは Lv） */
  F.num = (k, id) => { const s = V[k].sort; return NUM[s] && s !== 'lv' && s !== 'awk' && s !== base(k) ? `<b class="lvn n"><small>${s === 'power' ? '総合力' : s === 'spd' ? '時速' : SORT[s]}</small>${s === 'spd' ? MB.kmh(st(id).spd) : fmt(NUM[s](id))}</b>` : `<b class="lvn"><small>Lv</small>${MB.lv(id)}</b>`; };
  F.none = (k) => `<div class="ch-0"><p>この条件の子はいません</p><button class="bt2" data-a="fdClr" data-k="${k}">条件を外す</button></div>`;

  // ── 板 ──
  const pool = () => (at === 'chars' ? UI.parts.chAll() : MB.ownedChars());
  const cnt = () => { const e = $('fdN'); if (e) e.textContent = `（${view(at, pool(), D).length}人）`; };
  function sheet() {
    const chip = (g, q, h) => `<button class="fd-t" data-a="fdT" data-g="${g}" data-v="${q}" aria-pressed="${g === 'sort' ? D.sort === q : g === 'rev' ? D.rev : D[g].includes(q)}">${h}</button>`;
    const row = (t, h) => `<h3>${t}</h3><div class="fd-g">${h}</div>`;
    UI.sheet(`<h2 class="sh-t">絞り込み・並び替え</h2>
      <label class="fd-q"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg><input id="fdQ" type="search" enterkeyhint="search" autocomplete="off" placeholder="名前でさがす（例：みづき）" aria-label="名前でさがす" value="${esc(D.q)}" maxlength="20"></label>
      ${row('並び替え', Object.keys(SORT).filter((s) => s !== 'fit' || at === 'pick').map((s) => chip('sort', s, SORT[s])).join('') + chip('rev', '1', '⇅ 逆の順'))}
      ${row('属性', ELS.map((e) => chip('el', e, elIc(e) + MB.EL[e].en)).join(''))}
      ${row('アンチアビリティ', Object.keys(GI).filter((g) => MB.CHARS.some((c) => MB.hasAnti(c.id, g))).map((g) => chip('gim', g, `<span class="an an-${g}">${GI[g]}</span>${MB.GIM[g].n}`)).join(''))}
      ${row('ROLE', ROLES.map((r) => chip('role', r, `<u style="background:${MB.ROLE[r].col}"></u>${MB.ROLE[r].en}`)).join(''))}
      ${row('打ち方', Object.keys(MB.TYPE).map((t) => chip('type', t, MB.TYPE[t].en)).join(''))}
      ${row('仲間', Object.keys(HAVE).filter((h) => at === 'chars' || h === 'max' || h === 'fav').map((h) => chip('have', h, HAVE[h])).join(''))}
      <div class="sh-b fd-f"><button class="bt2" data-a="fdReset">もとにもどす</button><button class="bt1" data-a="fdOk">決定<small id="fdN"></small></button></div>`);
    $('fdQ').addEventListener('input', (e) => { D.q = e.target.value.trim(); cnt(); });
    $('fdQ').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) UI.act.fdOk(); });
    cnt();
  }
  const redraw = () => ({ chars: UI.parts.drawChars, party: UI.parts.drawParty, multi: () => MB.Multi.draw() }[UI.cur()] || (() => {}))();
  Object.assign(UI.act, {
    fd: (d) => { at = d.k; D = JSON.parse(JSON.stringify(V[at])); MB.Sound.tap(); sheet(); },
    fdT: (d) => {
      if (!D) return;
      if (d.g === 'sort') D.sort = d.v; else if (d.g === 'rev') D.rev = !D.rev; else { const l = D[d.g], i = l.indexOf(d.v); if (i >= 0) l.splice(i, 1); else l.push(d.v); }
      MB.Sound.tap();
      document.querySelectorAll('#shBox .fd-t').forEach((b) => { const { g, v } = b.dataset; b.setAttribute('aria-pressed', g === 'sort' ? D.sort === v : g === 'rev' ? D.rev : D[g].includes(v)); });   // 作り直さない（名前の入力をじゃましない）
      cnt();
    },
    fdReset: () => { D = blank(base(at)); MB.Sound.back(); sheet(); },
    fdOk: () => { if (!D) return; V[at] = D; D = null; MB.Sound.ok(); UI.closeSheet(); redraw(); },
    fdDel: (d) => { const v = V[d.k]; if (d.g === 'q') v.q = ''; else if (d.g === 'sort') { v.sort = base(d.k); v.rev = false; } else v[d.g] = v[d.g].filter((x) => x !== d.v); MB.Sound.back(); redraw(); },
    fdClr: (d) => { V[d.k] = blank(base(d.k)); MB.Sound.back(); redraw(); },
  });
})(window.MB);

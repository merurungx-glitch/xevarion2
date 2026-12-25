// MagiBurst II — 画面（前画面・世界・ステージ・編成・結果・板）と切りかえ
(function (MB) {
  'use strict';
  const UI = MB.UI = {};
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n || 0).toLocaleString('ja-JP');
  const TEAM = 4;   // 4人で固定
  let cur = 'title', wld = 'garden', stId = 'garden-0', party = [];

  UI.cur = () => cur;
  const mp = () => (MB.Multi && MB.Multi.run ? MB.Multi : null);   // マルチプレイの戦いのあいだだけ（multi.js）
  MB.onSync = () => { if (cur === 'world') drawWorld(); else if (cur === 'stage') drawStages(); else if (cur === 'party') drawParty(); else if (cur === 'title') drawTitle(); else if (cur === 'chars') drawChars(); else if (cur === 'multi') MB.Multi.draw(); };
  /** ★ 2026-12-21 ご指定：前にクリアしたクエストの宝を、あとから（1回だけ） */
  function makeup() {
    const r = MB.Save.makeup();
    if (!r) return;
    openSheet(`<h2 class="sh-t">クエストの宝が届きました</h2><p class="si-w">クリアのごほうびに「クエストの宝」がふえました。もうクリアしている <b>${r.n}クエスト</b> のぶんを、まとめてお渡しします。</p><div class="mk">${coin(r.it)}</div><p class="si-w">スキルレベルと限界突破は、キャラ詳細の「育成」から。</p><div class="sh-b"><button class="bt1" data-a="close">受け取る</button></div>`);
    MB.Sound.win();
  }
  UI.show = function (id) {
    document.querySelectorAll('.scr').forEach((s) => s.classList.toggle('on', s.id === id));
    cur = id;
    if (id === 'title' || id === 'world' || id === 'chars' || id === 'multi') MB.BGM.play('home');
    if (id === 'stage' || id === 'party') { const w = wld; MB.BGM.play(w === 'hourai' || MB.WORLDS[w].pair ? w : 'garden'); if (id === 'party') MB.BGM.prep(w + 'B'); }
    ({ title: drawTitle, world: drawWorld, stage: drawStages, party: drawParty, chars: drawChars, multi: () => MB.Multi.draw() }[id] || (() => {}))();
    if (MB.onScreen) MB.onScreen(id);
    if (id === 'world') makeup();
  };
  let toastT = 0;
  UI.toast = function (s) { const t = $('toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); };

  // ── 部品 ──
  const elIc = (el) => `<img class="eic" src="img/icon/el-${el}.webp" alt="${MB.EL[el].en}">`;
  const elTag = (el) => `<span class="eb">${elIc(el)}<b style="color:${MB.EL[el].col}">${MB.EL[el].en}</b></span>`;
  /** 星は、条件ごとの場所にともる（m＝[クリア, HP 半分, ターン]） */
  const stars = (m, big) => `<span class="stars${big ? ' big' : ''}" aria-label="星 ${m.filter(Boolean).length}">${m.map((x) => `<i class="${x ? 'on' : ''}">★</i>`).join('')}</span>`;
  const diaOn = (n, i) => (n === 2 ? i > 0 : i < n);   // L 字の凸（portal/chara.js と同じ決まり）
  const awkL = (n) => `<span class="awk" aria-label="凸 ${n}">${[0, 1, 2].map((i) => `<i class="${diaOn(n, i) ? 'on' : ''}"></i>`).join('')}</span>`;
  const mxC = (id) => (MB.awk(id) >= 3 ? ' mx' : '');
  const MXG = '<i class="mxg" aria-hidden="true"></i>';
  const coin = (it) => [it.xeva ? `<span><img src="${X2.asset('ui/xeva-64.webp')}" alt="XEVA">${fmt(it.xeva)}</span>` : '', it.gem ? `<span><img src="${X2.asset('ui/gem-64.webp')}" alt="ジェム">${it.gem}</span>` : '', it.lvup ? `<span><img src="${X2.asset('ui/lvup-64.webp')}" alt="レベルアップクリスタル">×${it.lvup}</span>` : '', it.skup ? `<span><img src="${X2.asset('ui/skup-64.webp')}" alt="スキルアップの書">×${it.skup}</span>` : '', it.limsh ? `<span><img src="${X2.asset('ui/limsh-64.webp')}" alt="限界突破のかけら">×${it.limsh}</span>` : ''].join('');
  // しかけの小さな絵
  const GI = {
    warp: '<svg viewBox="0 0 24 24"><path d="M12 12c3-5 8-3 8 1 0 5-6 8-11 5S4 8 9 5s10 0 11 3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    grav: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray="4 3"/><circle cx="12" cy="12" r="4" fill="currentColor"/></svg>',
    dw: '<svg viewBox="0 0 24 24"><path d="M4 3h4v18H4zM8 5l6 3.5L8 12zM8 12l6 3.5L8 19z" fill="currentColor"/></svg>',
    mine: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="6.5" fill="currentColor"/><path d="M12 2v4M3 13h3M18 13h3M5.5 6.5l2 2M18.5 6.5l-2 2M5.5 19.5l2-2M18.5 19.5l-2-2" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    slow: '<svg viewBox="0 0 24 24"><path d="M5 6l7 5 7-5M5 13l7 5 7-5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    block: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3.5" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M4 12h16" stroke="currentColor" stroke-width="2.2"/></svg>',
  };
  // ★ 2026-12-22 ご指摘「敵の詳細に、いつも出ている攻撃のアイコンもいっしょに出して」：盤の上の札（draw.js の atkIcon）と同じ形と色
  const AIC = (() => {
    const L = (d) => `<path d="${d}"/>`, C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}"${f ? ' class="f"' : ''}/>`, st = Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8 - Math.PI / 2, r = i % 2 ? 4.4 : 9.5; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join('L');
    return {
      shot: C(0, 0, 4.4, 1), spread: [0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; return C((Math.cos(a) * 6.4).toFixed(1), (Math.sin(a) * 6.4).toFixed(1), 2.2, 1); }).join(''),
      laser: L('M-7.2 5.2L7.2-5.2'), cross: L('M-7.6 0H7.6M0-7.6V7.6'), ring: C(0, 0, 6.2), call: L('M5.4 3A6.2 6.2 0 1 1 3.9-4.8') + '<path class="f" d="M9.6-5.6L2.6-5.2L7.6 1z"/>',
      blow: L('M-6.2-7.6V4M0-7.6V4M6.2-7.6V4') + '<path class="f" d="M-9 3L0 10L9 3z"/>', crush: L('M-8-7L-1-1L-3.5 2L7 8M1-8L7.6-1'), fbd: C(0, 0, 7.4) + L('M0-4.2V0L3.4 1.9'),
      judge: L('M0-8V8M-8-4.6H8M-9.5 2Q-6.5 6.6-3.5 2M3.5 2Q6.5 6.6 9.5 2'), end: L('M-6.5-6.5L6.5 6.5M6.5-6.5L-6.5 6.5'),
      blaze: '<path class="f" d="M0-9.4Q8.4-.9 5.4 5.4Q0 10.6-5.4 5.4Q-8.4 0-3.2-3.2Q-1.8-.4 0-9.4z"/>', flood: L('M-9-2.6Q-4.5-8.9 0-2.6T9-2.6M-9 4.2Q-4.5-2.1 0 4.2T9 4.2'), doom: `<path class="f" d="M${st}z"/>`,
    };
  })();
  const atkIc = (k, n, hot) => `<i class="ai ai-${['end', 'crush', 'judge', 'fbd', 'doom', 'blaze', 'flood'].includes(k) ? k : 'n'}${hot ? ' hot' : ''}" aria-hidden="true"><svg viewBox="-12 -12 24 24">${AIC[k] || ''}</svg>${n == null ? '' : `<b>${n}</b>`}</i>`;
  /** ウォールチェンジの絵：当たるたびに、子につく色と壁の色がどう変わるか */
  MB.flipPic = () => `<span class="fp">${[['r', '赤', 'じか'], ['b', '青', 'LINK'], ['r', '赤', 'じか']].map(([k, n], i) => `<span class="fp-c ${k}"><i></i><u></u><small>${i + 1}回目<br><b>${n}がつく</b></small></span>${i < 2 ? '<em>→</em>' : ''}`).join('')}</span>`;
  const gimTag = (g, need) => `<span class="gi gi-${g}${need ? ' need' : ''}">${GI[g]}${MB.GIM[g].n}</span>`;

  // ── 前画面 ──
  function drawTitle() {
    const own = MB.ownedChars(), need = $('ttNeed');
    need.hidden = own.length >= TEAM;
    need.textContent = `MagiBurst II は4人で戦います。キャラが4人そろうと遊べます（いま ${own.length}人）`;
    $('ttOrbs').innerHTML = own.slice(0, 5).map((c, i) => `<span style="--c:${MB.EL[c.el].col};--d:${(i * 0.31).toFixed(2)}s"><img src="${MB.faceUrl(c.id)}" alt=""></span>`).join('');
    drawSnd();
  }
  function drawSnd() {
    const b = $('ttBgm'), s = $('ttSnd'), on = MB.BGM.on(), so = MB.Save.get().snd;
    b.classList.toggle('off', !on); b.querySelector('b').textContent = on ? 'ON' : 'OFF';
    s.classList.toggle('off', !so); s.querySelector('b').textContent = so ? 'ON' : 'OFF';
  }

  // ── 世界 ──
  /** 対の2つをどちらもクリアした数（紅蓮の祭壇 ⇔ 深海の竜宮） */
  const both = (id) => !!(MB.Save.stars(id) && MB.pairOf(id) && MB.Save.stars(MB.pairOf(id)));
  /** ★ 2026-12-26 滅絶級：対の2つの世界を、1つの枠にならべる */
  function pairBox() {
    const S = MB.Save, lock = !S.judge(), l = MB.LIST.guren, n = l.filter(both).length;
    return `<div class="wd-pair${lock ? ' lock' : ''}"><p class="wp-h"><strong class="lv">滅絶級</strong><span>考えて解く、対になる5つずつ</span></p>
      <div class="wp-b">${['guren', 'ryugu'].map((w) => { const d = MB.WORLDS[w]; return `<button class="wp wp-${w}${lock ? ' lock' : ''}" data-a="world" data-w="${w}"><img class="wd-bn" src="img/bn/${w}.webp" alt=""><span class="wp-n"><b>${d.n}</b><em>★ ${S.worldStars(w)} / ${MB.LIST[w].length * 3}</em></span></button>`; }).join('')}<i class="wp-x" aria-hidden="true"></i></div>
      <p class="wp-f">${lock ? '蓬莱天宮 をクリアすると、2つとも開きます' : n === l.length ? '5つの対を、すべてクリアしました' : `対でクリア <b>${n}</b> / ${l.length}`}</p></div>`;
  }
  function drawWorld() {
    const S = MB.Save;
    const made = (w) => MB.LIST[w].filter((id) => MB.STAGES[id] && MB.STAGES[id].no > 0).length;
    const ord = S.hourai() ? ['hourai', 'garden', 'judge'] : ['garden', 'hourai', 'judge'];   // ★ 2026-12-26 ご提案：蓬莱を庭園の上に。まだ開いていないあいだは、すぐ遊べる庭園が先
    $('wdList').innerHTML = pairBox() + ord.map((w) => {   // ★ 2026-12-26 ご提案：滅絶級の2つは、いちばん上に大きく
      const d = MB.WORLDS[w], lock = (w === 'hourai' && !S.hourai()) || (w === 'judge' && !S.judge());
      return `<button class="wd wd-${w}${lock ? ' lock' : ''}" data-a="world" data-w="${w}">
        <img class="wd-bn" src="img/bn/${w}.webp" alt="${d.n}">
        <span class="wd-in"><b>${d.n}</b><small>${d.sub}</small><span class="wd-st">★ ${S.worldStars(w)} / ${(made(w) + (w === 'garden' ? 1 : 0)) * 3}</span></span>
        <span class="wd-ld">${lock ? (w === 'judge' ? '蓬莱天宮 をクリアすると開きます' : `庭園の ${MB.stageName(MB.HOURAI_KEY)} をクリアすると開きます`) : d.lead}</span></button>`;
    }).join('') + (() => {
      const d = MB.WORLDS.ex, l = MB.LIST.ex, n = l.filter((id) => S.ex(id)).length;
      return `<button class="wd wd-ex${n ? '' : ' lock'}" data-a="world" data-w="ex"><img class="wd-bn" src="img/bn/ex.webp" alt="EX クエスト">
        <span class="wd-in"><b>EX クエスト</b><small>${n ? `${n}つ現れている` : 'まだ現れていません'}</small><span class="wd-st">★ ${S.worldStars('ex')} / ${l.length * 3}</span></span>
        <span class="wd-ld">${d.sub}</span></button>`;
    })();
    const q = S.month();
    $('wdMon').innerHTML = q && q.all.length ? `<button class="wd-mon${q.pass.length ? ' on' : ''}" data-a="month"><span class="mo-i">${X2.asset ? `<img src="${X2.asset('ui/gem-64.webp')}" alt="">` : ''}</span><span class="mo-t"><b>${q.n}のごほうび</b><small>${q.pass.length ? `${q.pass.length}クエストぶん、パスで受け取れます` : q.got >= q.all.length ? '今月ぶんは、ぜんぶ受け取りました' : 'もう1回クリアすると受け取れます'}</small></span><em>${q.got}<small> / ${q.all.length}</small></em></button>` : '';
    const r = S.resume();
    $('wdRes').hidden = !r;
    if (r) $('wdRes').querySelector('span').textContent = `${MB.fullName(r.st)}（WAVE ${r.wave + 1}）のつづき`;
  }

  // ── ステージ ──
  const pct = () => `${Math.round(MB.exRate().p * 100)}%`, exEv = () => { const e = MB.exRate().ev; return e ? `<br><b>${esc(e)} のあいだは、ふだんの2倍の 40%</b>` : ''; };
  function drawStages() {
    const S = MB.Save, d = MB.WORLDS[wld], left = S.skipLeft();
    $('stage').dataset.w = wld;
    $('stTitle').textContent = d.n;
    $('stLead').innerHTML = `${d.lv ? `<strong class="lv">${d.lv}</strong>` : ''}${esc(d.lead)}${wld === 'ex' ? '' : `<span class="st-skl">スキップ 今日あと${left}回</span>`}`;
    $('stList').innerHTML = MB.LIST[wld].map((id) => {
      const s = MB.STAGES[id];
      const open = S.open(id), n = S.stars(id), boss = [...new Set(s.waves.flatMap((w) => w.en).filter((e) => MB.ENEMY[e.k].boss).map((e) => e.k))].slice(-3), ex = s.world === 'ex';
      return `<div class="sc${open ? '' : ' lock'}" style="--el:${MB.EL[s.el].col}">
        <button class="sc-b" data-a="stage" data-id="${id}">
          <span class="sc-pic n${boss.length}">${boss.length ? boss.map((k) => `<img src="img/boss/${MB.ENEMY[k].pic}-face.webp" alt="${MB.ENEMY[k].name}">`).join('') : `<img class="mob" src="img/enemy/bud-${s.el}.webp" alt="">`}</span>
          <span class="sc-m"><small>${ex ? `EX　${MB.ENEMY[boss[0]].name}` : d.unit(s.no)}${open && S.monthly(id) ? `<span class="mb">${S.month().n}のごほうび</span>` : ''}</small><b>${ex && !open ? '？？？' : esc(s.title)}</b>
            <span class="sc-t">${elIc(s.el)}${s.need ? gimTag(s.need, true) : '<em>ギミックなし</em>'}</span></span>
          <span class="sc-r">${open ? stars(S.marks(id)) : `<em class="lk">${ex ? 'まだ出ていない' : '前をクリア'}</em>`}</span></button>
        <span class="sc-f"><em>推奨 Lv.${s.rec}${d.pair ? `<i class="pr${both(id) ? ' on' : ''}">対 ${MB.stageName(MB.pairOf(id))}${both(id) ? ' ✓' : ''}</i>` : ''}</em><button data-a="stInfo" data-id="${id}">くわしく</button>${n >= 3 && s.no > 0 && !ex ? `<button class="skip" data-a="skip" data-id="${id}" ${left ? '' : 'disabled'}>スキップ</button>` : ''}</span></div>`;
    }).join('') + `<p class="st-more">${wld === 'ex' ? `庭園の 第10ノ園 か、蓬莱天宮 をクリアすると、${pct()}で1つ現れます${exEv()}<br>一度現れた EX は消えません。はじめてのクリアで、限定の称号がもらえます` : `${d.pair ? `<button class="bt2" data-a="world" data-w="${d.pair}">対の世界「${MB.WORLDS[d.pair].n}」へ</button><br>` : ''}★ クリア・★ HP を半分以上のこす・★ 目標のターンまで<br>★3 にすると、スキップ（経験値だけもらう）が1日3回まで使えます`}</p>`;
  }

  const ATKT = (at, st) => at.map(([k, n, , p]) => `<li class="${['doom', 'end', 'crush', 'judge', 'blaze', 'flood'].includes(k) ? 'doom' : ''}"><b>${atkIc(k)}${MB.ATK[k].n}</b><span>${k === 'end' ? `${n}ターンで` : `${n}ターンごと`}</span>${k === 'end' ? '<em>負け</em>' : k === 'crush' ? '<em>HP が2割に</em>' : k === 'fbd' ? '<em>FB +2ターン</em>' : st && st.dmg && p ? `<em>約${fmt(Math.round(st.dmg * p))}</em>` : '<em></em>'}</li>`).join('');
  /** ステージに出る敵（種類ごと・ボスは最後） */
  function foes(s) {
    const m = new Map();
    s.waves.forEach((w) => w.en.forEach((e) => { const k = e.k + e.el; const q = m.get(k) || { k: e.k, el: e.el, n: 0, at: new Map() }; q.n++; (e.at || MB.ENEMY[e.k].at).forEach((a) => { const o = q.at.get(a[0]); if (!o || a[3] >= o[3]) q.at.set(a[0], a); }); m.set(k, q); }));
    return [...m.values()].sort((a, b) => (MB.ENEMY[a.k].boss ? 1 : 0) - (MB.ENEMY[b.k].boss ? 1 : 0));
  }
  const antiWho = (g) => MB.CHARS.filter((c) => MB.hasAnti(c.id, g) && (!X2 || !X2.shown || X2.shown(c.id)));
  /** 対のクエスト（紅蓮の祭壇 ⇔ 深海の竜宮） */
  function pairLine(id, inParty) {
    const p = MB.pairOf(id);
    if (!p) return '';
    const s = MB.STAGES[p], q = `<span><small>対のクエスト${both(id) ? '・どちらもクリア' : ''}</small><b>${MB.areaName(p)}「${esc(s.title)}」</b></span>`, c = `si-pr p-${s.world}`;
    return inParty || cur === 'battle' ? `<p class="${c}">${q}</p>` : `<button class="${c}" data-a="stInfo" data-id="${p}">${q}<em>見る</em></button>`;
  }
  UI.stageSheet = function (id, inParty) {
    const s = MB.STAGES[id], first = !MB.Save.stars(id), d = MB.WORLDS[s.world], gm = MB.gimsOf(s), F = MB.firstOf(s), xt = Object.keys(MB.EXTRA).filter((k) => s.waves.some((w) => MB.extrasOf(w).includes(k)));
    openSheet(`<h2 class="sh-t">${d.lv ? `<strong class="lv">${d.lv}</strong>` : ''}${d.unit(s.no)}　${esc(s.title)}</h2>${s.ttl ? `<p class="si-w">はじめてのクリアで、称号「${s.ttl}」</p>` : ''}
      <div class="si-top"><span>推奨 Lv.${s.rec}</span><span>${s.waves.length} WAVE</span><span>有利：${MB.goodVs(s.el).map(elTag).join('')}</span></div>
      <p class="si-w">${esc(d.lead)}</p>
      ${s.think ? `<div class="si-th"><b>考えどころ</b><p>${esc(s.think)}</p></div>` : ''}${pairLine(id, inParty)}
      ${gm.length ? `<h3>ギミック</h3>${gm.map((g) => `<div class="si-g">${gimTag(g, g === s.need)}${g === s.need ? '<i>必須</i>' : ''}<p>${MB.gimText(g, s)}</p><div class="si-who">${antiWho(g).map((c) => `<span class="${MB.owned(c.id) ? '' : 'no'}"><img src="${MB.faceUrl(c.id)}" alt="">${esc(c.name)}</span>`).join('')}</div></div>`).join('')}` : ''}
      ${xt.length ? `<h3>ほかのしかけ</h3><ul class="si-x">${xt.map((k) => `<li><b>${MB.EXTRA[k].n}</b><span>${MB.EXTRA[k].text}${k === 'flip' ? MB.flipPic() : ''}</span></li>`).join('')}</ul>` : ''}
      <h3>出てくる敵</h3>
      ${foes(s).map((f) => { const E = MB.ENEMY[f.k]; return `<div class="si-e${E.boss ? ' boss' : ''}"><img src="${MB.enemyUrl({ k: f.k, el: f.el })}" alt="" loading="lazy"><div><b>${elIc(f.el)}${E.name}${f.n > 1 && !E.boss ? `<em>×${f.n}</em>` : ''}</b><ul>${ATKT([...f.at.values()], s)}</ul></div></div>`; }).join('')}
      <h3>ごほうび</h3>
      <div class="si-rw"><p><small>はじめてのクリア${first ? '' : '（受け取りずみ）'}</small>${coin({ xeva: s.xeva, gem: s.no ? F.gem : 0, lvup: s.no ? F.lvup : 0 })}</p>${MB.Save.monthly(id) ? `<p><small>${MB.Save.month().n}の初クリア</small>${coin(MB.monthOf(id))}</p>` : ''}${s.no ? `<p><small>はじめての★3${MB.Save.get().first[id + ':s'] ? '（受け取りずみ）' : ''}</small>${coin(MB.STAR3)}</p>` : ''}${MB.treasureOf(s) ? `<p><small>クエストの宝${MB.Save.get().first[id + ':k'] ? '（受け取りずみ）' : ''}</small>${coin(MB.treasureOf(s))}</p>` : ''}<p><small>毎回</small><span>4人に経験値 ${fmt(s.exp)}</span></p></div>
      <h3>★ の条件（1回達成した ★ は、ずっとのこる）</h3><ul class="si-s">${[ 'クリアする', 'HP を半分以上のこす', `${s.par}ターンまでにクリア${MB.Save.get().best[id] ? `（最短 ${MB.Save.get().best[id]}ターン）` : ''}`].map((x, i) => `<li class="${MB.Save.marks(id)[i] ? 'on' : ''}">${x}${MB.Save.marks(id)[i] ? '<small>達成ずみ</small>' : ''}</li>`).join('')}</ul>
      <div class="sh-b">${inParty || cur === 'battle' || !MB.Save.open(id) ? '' : `<button class="bt1" data-a="stage" data-id="${id}" data-close="1">編成へ</button>`}<button class="bt2" data-a="close">とじる</button></div>`);
  };

  // ── 毎月のごほうび（★ 2026-12-22 ご提案）──
  function monthSheet() {
    const S = MB.Save, q = S.month();
    if (!q) return;
    const sum = { xeva: 0, gem: 0, lvup: 0 };
    q.pass.forEach((id) => { const g = MB.monthOf(id); Object.keys(sum).forEach((k) => { sum[k] += g[k]; }); });
    const row = (id) => { const s = MB.STAGES[id], ok = q.done(id), op = S.open(id); return `<li class="${ok ? 'on' : ''}">${elIc(s.el)}<span><small>${MB.areaName(id)}</small><b>${esc(s.title)}</b></span>${ok ? '<em>受け取りずみ</em>' : op ? `<button data-a="stage" data-id="${id}" data-close="1">挑戦</button>` : ''}</li>`; };
    openSheet(`<h2 class="sh-t">${q.n}のごほうび</h2><p class="si-w">月がかわると、はじめてのクリアのごほうびが、もう1回受け取れます（${q.got} / ${q.all.length}）。</p>
      ${q.pass.length ? `<div class="mo-p"><b>★3 の ${q.pass.length}クエストは、パスで受け取れます</b><div class="mk">${coin(sum)}</div><button class="bt1" data-a="monPass">まとめて受け取る</button></div>` : ''}
      ${q.must.length ? `<h3>もう1回クリアするクエスト</h3><p class="si-w">先月クリアした中で、いちばん難しいクエストから5つ</p><ul class="mo-l">${q.must.slice().reverse().map(row).join('')}</ul>` : ''}
      ${q.rest.length ? `<h3>クリアすると受け取れるクエスト</h3><ul class="mo-l">${q.rest.slice().reverse().map(row).join('')}</ul>` : ''}
      <div class="sh-b"><button class="bt2" data-a="close">とじる</button></div>`);
  }

  // ── 編成 ──
  /** 合う子の順（必須のアンチ・有利な属性・総合力） */
  const pw = (id) => MB.powerOf(MB.statsOf(id));
  const ranked = (s) => MB.ownedChars().map((c) => ({ c, f: MB.fit(c.id, s), p: pw(c.id) })).sort((a, b) => b.f - a.f || b.p - a.p);
  function auto() {
    const s = MB.STAGES[stId], l = ranked(s), top = Math.max(...l.map((x) => x.p), 1);
    // 合う度合いと総合力の両方（Lv の差が大きいときは、育っている子を）
    party = l.sort((a, b) => (b.f + (b.p / top) * 5) - (a.f + (a.p / top) * 5)).slice(0, TEAM).map((x) => x.c.id);
  }
  const keep = () => MB.Save.setTeam(party);
  /** ★ 2026-12-22 ご指定「複数の編成を作成できるようにして、名前も付けられるように」 */
  function drawTeams() {
    const T = MB.Save.teams(), k = MB.Save.team();
    $('ptTm').innerHTML = T.map((t, i) => `<button class="tm${i === k ? ' on' : ''}" data-a="team" data-i="${i}" aria-pressed="${i === k}"><b>${esc(t.n)}</b><span>${[0, 1, 2, 3].map((j) => (t.m[j] && MB.owned(t.m[j]) ? `<img src="${MB.faceUrl(t.m[j])}" alt="" style="--el:${MB.EL[MB.byId(t.m[j]).el].col}">` : '<i></i>')).join('')}</span></button>${i === k ? '<button class="tm-e" data-a="teamName" aria-label="編成の名前を変える・消す"><svg viewBox="0 0 24 24"><path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19z"/></svg></button>' : ''}`).join('') + (T.length < MB.Save.TEAMS ? '<button class="tm add" data-a="teamAdd"><b>＋</b><small>編成をふやす</small></button>' : '');
    const on = $('ptTm').querySelector('.on'); if (on) $('ptTm').scrollLeft = Math.max(0, on.offsetLeft - 60);
  }
  function teamSheet() {
    const T = MB.Save.teams(), t = T[MB.Save.team()];
    openSheet(`<h2 class="sh-t">編成の名前</h2><label class="tm-in"><input id="tmIn" type="text" maxlength="10" value="${esc(t.n)}" placeholder="10文字まで" autocomplete="off" enterkeyhint="done"></label><div class="tm-q">${['蓬莱用', '庭園用', '火', '水', '木', '光', '闇', 'EX用'].map((x) => `<button data-a="teamPut" data-n="${x}">${x}</button>`).join('')}</div>
      <div class="sh-b"><button class="bt1" data-a="teamOk">決定</button><button class="bt2" data-a="close">やめる</button></div>${T.length > 1 ? '<button class="bt3 tm-d" data-a="teamDel">この編成を消す</button>' : ''}`);
    $('tmIn').addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); ACT.teamOk(); } });
  }
  function drawParty() {
    drawTeams();
    const s = MB.STAGES[stId];
    MB.demoLv = s.rec;
    $('party').dataset.w = s.world;
    $('ptName').textContent = MB.fullName(stId);
    party = party.filter((id) => MB.owned(id));
    $('ptSlots').innerHTML = [0, 1, 2, 3].map((i) => {
      const id = party[i];
      if (!id) return `<button class="ps empty" data-a="slot" data-i="${i}"><em>${i + 1}</em><span>＋</span></button>`;
      const c = MB.byId(id);
      return `<button class="ps${mxC(id)}" data-a="slot" data-i="${i}" style="--el:${MB.EL[c.el].col}"><img class="art" src="${X2.asset(`chara/${id}/banner-470.webp`)}" alt="${esc(c.name)}">${mxC(id) ? MXG : ''}<em>${i + 1}</em>${elIc(c.el)}<span class="nm">${esc(c.name.replace(':Christmas', ' Xmas'))}</span></button>`;
    }).join('');
    const tp = party.reduce((n, id) => n + pw(id), 0), nAnti = s.need ? party.filter((id) => MB.hasAnti(id, s.need)).length : 0;
    const al = party.length ? Math.round(party.reduce((n, id) => n + MB.lv(id), 0) / party.length) : 0;
    const hp = MB.healParts(party, MB.maxed()).map((x) => +(x * 100).toFixed(1));
    $('ptInfo').innerHTML = `<div class="pi-a"><span>総合力 <b>${fmt(tp)}</b></span><span class="${al >= s.rec ? 'ok' : 'ng'}">平均 Lv.${al} <small>/ 推奨 ${s.rec}</small></span><button data-a="stInfo" data-id="${stId}">くわしく</button></div>
      <div class="pi-b">${s.need ? `<span class="${nAnti ? 'ok' : 'ng'}">${gimTag(s.need, true)}に強い子 <b>${nAnti}人</b></span>` : '<span>ギミックなし</span>'}<span>有利 ${MB.goodVs(s.el).map(elTag).join('')}</span></div>
      <div class="pi-c"><span>WAVE CLEAR の回復 <b>${+(hp[0] + hp[1] + hp[2]).toFixed(1)}%</b></span><small>基本 ${hp[0]}${hp[1] ? `・HEALER +${hp[1]}` : ''}・完凸 ${MB.maxed()}人 +${hp[2]}</small></div>`;
    const l = ranked(s);
    $('ptFd').innerHTML = MB.Find.btn('pick');
    $('ptF').innerHTML = MB.Find.chips('pick');
    $('ptGrid').innerHTML = l.length ? MB.Find.view('pick', l.map((x) => x.c)).map((c) => {
      const k = party.indexOf(c.id), good = MB.elemMul(c.el, s.el) > 1, an = s.need && MB.hasAnti(c.id, s.need);
      return `<button class="rc${k >= 0 ? ' in' : ''}${mxC(c.id)}" data-a="pick" data-id="${c.id}" style="--el:${MB.EL[c.el].col}">
        <img class="art" src="${X2.asset(`chara/${c.id}/banner-470.webp`)}" alt="${esc(c.name)}" loading="lazy">${mxC(c.id) ? MXG : ''}
        ${elIc(c.el)}<span class="info" data-a="info" data-id="${c.id}" role="button" aria-label="${esc(c.name)} のくわしい情報">i</span>${k >= 0 ? `<span class="no">${k + 1}</span>` : ''}
        <span class="fit">${an ? `<i class="an">${GI[s.need]}</i>` : ''}${good ? '<i class="el">有利</i>' : ''}</span>
        ${awkL(MB.awk(c.id))}${MB.Find.num('pick', c.id)}</button>`;
    }).join('') || MB.Find.none('pick') : '';
    const lack = $('ptLack');
    lack.hidden = l.length >= TEAM;
    lack.textContent = `MagiBurst II は4人で戦います。いまは ${l.length}人。XEVARION II のガチャで仲間を迎えて、4人そろったら遊べます。`;
    const go = $('ptGo');
    go.disabled = party.length !== TEAM;
    go.textContent = party.length === TEAM ? '出発する' : l.length < TEAM ? `4人そろうと遊べます（いま${l.length}人）` : `あと${TEAM - party.length}人えらぶ`;
  }
  function pick(id) {
    const k = party.indexOf(id);
    if (k >= 0) { party.splice(k, 1); MB.Sound.back(); } else if (party.length < TEAM) { party.push(id); MB.Sound.tap(); } else { UI.toast('4人までです。外したい子を押してください'); MB.Sound.ng(); return; }
    keep(); drawParty();
  }

  // ── キャラの一覧（★ 2026-12-21 ご指定）── まだいない子も見られる（登場の前の子は出さない）。絞り込み・並び替えは find.js
  let chFrom = 'title';
  const chAll = () => MB.CHARS.filter((c) => !X2 || !X2.shown || X2.shown(c.id));
  const chList = () => MB.Find.view('chars', chAll());
  function drawChars() {
    const l = chList(), all = chAll();
    $('chF').innerHTML = `${MB.Find.btn('chars', true)}<div class="fd-r">${MB.Find.chips('chars')}</div>`;
    $('chN').textContent = MB.Find.count('chars') ? `${l.length}人` : `${all.filter((c) => MB.owned(c.id)).length} / ${all.length}人が仲間・押すと、技とアビリティが見られます`;
    $('chGrid').innerHTML = l.map((c) => {
      const o = MB.owned(c.id);
      return `<button class="cc${o ? '' : ' no'}" data-a="info" data-id="${c.id}" style="--el:${MB.EL[c.el].col}"><span class="rc${mxC(c.id)}"><img class="art" src="${X2.asset(`chara/${c.id}/banner-470.webp`)}" alt="" loading="lazy">${mxC(c.id) ? MXG : ''}${elIc(c.el)}${o ? `${awkL(MB.awk(c.id))}${MB.Find.num('chars', c.id)}` : '<em>まだいない</em>'}</span><b>${esc(c.name.replace(':Christmas', ' Xmas'))}</b>${MB.roleTag(c.id)}</button>`;
    }).join('') || MB.Find.none('chars');
  }

  // ── キャラの板 ──
  const elChip = (id, s) => { const q = MB.linkEl(id, s); return `<i class="elc" style="background:${q.col}">${q.t}</i>`; };
  const AK = { anti: 'アンチ', killer: 'キラー', other: 'アビリティ' };
  /** 性能の欄。atk＝いまの攻撃（威力の数字）・w＝世界（戦いのときは、その世界の倍率こみ） */
  MB.kitHTML = (id, lv, atk, w, sl = MB.sk(id)) => { const c = MB.byId(id), pow = (sk, k, s) => (sk.pw ? `<p class="pw">威力 ${MB.powText(sk, atk || MB.statsOf(id).atk, k * MB.skMul(sl) * (sk === c.link || sk === c.sub ? MB.linkUp(id) : 1))}${s || ''}</p>` : ''), wk = w && w.link !== 1 ? `<small>（${w.n} の ${w.link}倍こみ）</small>` : MB.linkUp(id) > 1 ? `<small>（${c.ab.some((k) => k.startsWith('fsboost')) ? 'リンクブースト' : '戦型'}こみ）</small>` : ''; return `
      <div class="ck-l">${c.ab.map((k) => `<p class="ab ${MB.AB[k].k}"><b>${MB.AB[k].n}</b><small>${AK[MB.AB[k].k]}</small><span>${MB.abText(k, lv, sl)}</span></p>`).join('')}</div>
      <p class="ab role"><b>${MB.roleTag(id)}</b><small>ROLE</small><span>${MB.ROLE[c.role].t}</span></p>
      <div class="ck-s link"><small>LINK SKILL（味方が当たると出る）${elChip(id, c.link)}</small><b>${MB.linkSvg(id)}${c.link.n}</b>${pow(c.link, w ? w.link : 1, wk)}<p>${MB.skText(c.link, lv, sl)}</p></div>
      <div class="ck-s link sub"><small>SUB LINK（LINK SKILL といっしょに出る）${elChip(id, c.sub)}</small><b>${c.sub.n}</b>${pow(c.sub, w ? w.link : 1, wk)}<p>${MB.skText(c.sub, lv, sl)}</p></div>
      <div class="ck-s fb"><small>FULL BURST（${c.fb.turn}ターンでたまる）</small><b>${c.fb.n}</b>${pow(c.fb, 1)}<p>${MB.skText(c.fb, lv, sl)}</p></div>${w ? '' : '<p class="pw-n">威力は、ふつうの相手に1回あたる数字。LINK SKILL と SUB LINK は、庭園では 1.5倍・蓬莱では半分になります</p>'}`; };
  UI.charSheet = function (id, live, i) {
    const c = MB.byId(id), lv = live ? live.lv : MB.lv(id), s = live || MB.statsOf(id), k = party.indexOf(id), G = live ? MB.Play.state() : null, sk = live ? live.sk || 1 : MB.sk(id);
    openSheet(`<div class="ck-h" style="--el:${MB.EL[c.el].col}"><img src="${X2.asset(`chara/${id}/banner-470.webp`)}" alt=""><div><b>${esc(c.name)}</b>
        <span class="ck-t">${elTag(c.el)}<span class="ty ${c.type}">${MB.TYPE[c.type].en}</span><small>${MB.TYPE[c.type].text}</small></span>
        <span class="ck-n"><span>Lv <b>${lv}</b></span><span>スキル <b>${sk}</b></span><span>HP <b>${fmt(s.hp)}</b></span><span>攻撃 <b>${fmt(s.atk)}</b></span><span>速さ <b>時速 ${MB.kmh(G ? MB.Engine.speedOf(G, i) : s.spd)}km</b></span></span>
        <p>${esc(c.aim)}</p></div></div>${MB.kitHTML(id, lv, s.atk, G ? MB.WORLDS[MB.STAGES[G.st].world] : null, sk)}
      <div class="sh-b">${live ? (MB.Play.canFb(i) ? `<button class="bt1" data-a="fb" data-close="1">${MB.Play.isArmed() ? 'FULL BURST をやめる' : 'FULL BURST を使う'}</button>` : '') : `<button class="bt1" data-a="pick" data-id="${id}" data-close="1" ${k < 0 && party.length >= TEAM ? 'disabled' : ''}>${k >= 0 ? '編成から外す' : '編成に入れる'}</button>`}<button class="bt2" data-a="close">とじる</button></div>`, !!live);
    if (cur === 'multi') $('shBox').querySelector('.sh-b').innerHTML = '<button class="bt2" data-a="close">とじる</button>';
    if (cur === 'chars') {   // 一覧から：前の子・次の子へ
      const l = chList(), n = l.findIndex((x) => x.id === id), go = (d) => l[(n + d + l.length) % l.length].id;
      $('shBox').querySelector('.sh-b').className = 'sh-b tri';
      $('shBox').querySelector('.sh-b').innerHTML = `${l.length > 1 ? `<button class="bt2 nx" data-a="info" data-id="${go(-1)}">‹ 前の子</button>` : ''}<button class="bt2" data-a="close">とじる</button>${l.length > 1 ? `<button class="bt2 nx" data-a="info" data-id="${go(1)}">次の子 ›</button>` : ''}`;
    }
  };
  // ── 敵の板 ──
  UI.enemySheet = function (G, i) {
    const e = G.en[i], E = MB.ENEMY[e.k], s = MB.STAGES[G.st];
    MB.Sound.tap();
    openSheet(`<div class="ck-h foe${e.boss ? ' big' : ''}" style="--el:${MB.EL[e.el].col}"><img src="${MB.enemyUrl(e)}" alt=""><div><b>${E.name}</b><span class="ck-t">${elTag(e.el)}${e.boss ? '<span class="ty boss">BOSS</span>' : ''}${e.race === 'nether' ? '<small>冥花種</small>' : e.race === 'hourai' ? '<small>蓬莱族</small>' : e.race === 'ex' ? '<small>EX</small>' : e.race === 'judge' ? '<small>天律族</small>' : e.race === 'guren' ? '<small>紅蓮の一族</small>' : e.race === 'ryugu' ? '<small>竜宮の一族</small>' : ''}</span>
        <span class="ck-n"><span>HP <b>${fmt(e.hp)}</b> / ${fmt(e.max)}</span></span><p>有利な属性：${MB.goodVs(e.el).map(elTag).join('')}</p></div></div>
      <h3>こうげき</h3><ul class="en-a">${e.at.map((q) => `<li class="${q.c <= 1 ? 'hot' : ''}">${atkIc(q.k, q.c, q.c <= 1)}<b>${MB.ATK[q.k].n}</b><span>${q.c <= 1 ? 'つぎに来る' : `あと${q.c}ターン`}${q.k === 'end' ? '・受けると負け' : q.p ? `・およそ ${fmt(Math.round(s.dmg * q.p))}` : ''}</span></li>`).join('')}</ul>
      ${e.grav ? `<div class="si-g">${gimTag('grav')}<p>${MB.GIM.grav.text}</p></div>` : ''}
      ${[e.sh || e.shM ? 'shield' : '', e.tw ? 'twin' : '', e.bt >= 0 ? 'beat' : '', e.mv ? 'move' : '', e.core ? 'core' : '', e.ch ? 'chain' : '', e.only ? 'only' : '', e.od ? 'order' : '', G.sc ? 'scale' : '', ...['blaze', 'flood', 'call', 'blow', 'crush', 'fbd', 'judge', 'end'].map((k) => (e.at.some((q) => q.k === k) ? k : ''))].filter(Boolean).map((k) => `<p class="si-w"><b>${MB.EXTRA[k].n}</b>　${MB.EXTRA[k].text}</p>`).join('')}
      ${e.w != null && !e.core ? `<p class="si-w">黄色い「弱」の所に当てると 2倍。${e.wk ? 'こうげきのあとに、場所が変わる' : '場所は変わらない'}</p>` : ''}
      <div class="sh-b"><button class="bt2" data-a="close">とじる</button></div>`, true);
  };

  // ── 板 ──
  let shPause = false;
  function openSheet(html, pause) {
    $('shBox').innerHTML = `<button class="sh-x" data-a="close" aria-label="とじる"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>${html}`;
    $('shBox').scrollTop = 0;
    $('sheet').classList.add('on');
    $('sheet').setAttribute('aria-hidden', 'false');
    if ((pause || cur === 'battle') && !mp()) { shPause = true;   // マルチプレイは止めない（ほかの人が待つので）
      MB.Play.pause(true); }
  }
  function closeSheet() {
    $('sheet').classList.remove('on');
    $('sheet').setAttribute('aria-hidden', 'true');
    if (shPause) { shPause = false; MB.Play.pause(false); }
  }
  UI.sheet = openSheet; UI.closeSheet = closeSheet;
  UI.parts = { esc, fmt, stars, elIc, elTag, gimTag, GI, awkL, mxC, MXG, ranked: (st) => ranked(MB.STAGES[st]), pct, chAll, drawChars, drawParty };
  UI.sheetOn = () => $('sheet').classList.contains('on');
  UI.howto = function () {
    openSheet(`<h2 class="sh-t">遊び方</h2><div class="ht">
      <div><b>はじく</b><p>盤のどこかを押して、飛ばしたい向きと反対に引っぱり、はなす。点の線は、1回目にはね返る所まで出る。押した所へもどすと、やめられる。</p></div>
      <div><b>BOUNCE と PIERCE</b><p><span class="ty bounce">BOUNCE</span> は敵ではね返る。すきまに入ると何度も当たる。<span class="ty pierce">PIERCE</span> は敵を通りぬける。一列に並んだ敵をまとめてねらえる。</p></div>
      <div><b>LINK SKILL と SUB LINK</b><p>味方に当たると、その子の技が2つ出る（1回のショットで1人1回）。どんな技かは、ボール絵の左上の印でわかる。</p></div>
      <div><b>属性つき・無属性</b><p>色のついた技は<b>属性つき</b>＝有利な相手に 1.5倍。白い技は<b>無属性</b>＝どの相手にも同じ強さ。ボール絵の印の色でもわかる。</p></div>
      <div><b>ROLE（役わり）</b><p>${Object.values(MB.ROLE).map((r) => `<b>${r.en}</b>…${r.t}`).join('<br>')}</p></div>
      <div><b>WAVE CLEAR</b><p>WAVE をクリアするたびに、HP が 6% 回復する。HEALER 1人につき +4%、持っている完凸のキャラ1人につき +0.5%（+6% まで・編成に入れなくてもよい）。</p></div>
      <div><b>★</b><p>クリア・HP 半分・目標のターンの3つ。べつべつの回に達成してもよい。1回とった ★ は、なくならない。</p></div>
      <div><b>FULL BURST</b><p>ターンがたまったら、光っているボール（か「FULL BURST」）を押して ON にしてから、はじく。もう1回押すと OFF。下の4人のカードを押すと、その子のことが、左上のクエスト名を押すと、しかけと敵のことが、いつでも見られる。</p></div>
      <div><b>敵の数字</b><p>0 になると、こうげきしてくる。赤い数字は、つぎに来る合図。赤くそまった所に当たる。敵を押すと、くわしく見られる。</p></div>
      <div><b>ボスの HP</b><p>盤の上の大きなゲージ。まん中の線が半分。四角いボスと壁のすきまに入ると、何度も当たる。</p></div>
      <div><b>はさまり</b><p>敵と敵・敵と壁のせまいすきまに BOUNCE の子が入ると、はさまって続けて当たる。どの向きから入ってもよい。</p></div>
      <div><b>毎月のごほうび</b><p>1月から、月がかわると、はじめてのクリアのごほうびがもう1回受け取れる。前の月にクリアした一番難しいクエストから5つは、もう1回クリア。それより前は、★3 ならパスで受け取れる。</p></div>
      <div><b>弱点</b><p>黄色い「弱」に当てると 2倍。敵の番のあとに、場所が変わる。</p></div>
      <div><b>ボスをたおすと</b><p>その WAVE のボスがみんなたおれると、のこりの小さな敵は引きあげる。</p></div>
      <div><b>属性</b><p>${elIc('flare')}→${elIc('terra')}→${elIc('tide')}→${elIc('flare')} の順に強い。${elIc('nova')} と ${elIc('void')} は、おたがいに強い（1.5倍）。</p></div>
      <div><b>マルチプレイ</b><p>2〜4人で、それぞれの端末から。4体を分けて受け持ち、順番にはじく。HP はみんなで1つ。1回は60秒まで（すぎると、その番は休みになり、敵のこうげきだけ受ける）。クリアのごほうびは、それぞれに入る。</p></div>
      <div><b>アンチアビリティ</b><p>ワープや重力バリアなどのじゃまを受けない力。クエストの「必須」に合う子を、1人は入れよう。</p></div>
      <div><b>2つの世界</b><p>庭園は LINK SKILL が 1.5倍＝味方に当ててつなぐ。蓬莱はじかに当てるダメージが 2倍＝どこへはじくかを考える。</p></div>
      <div><b>滅絶級の、対の世界</b><p>紅蓮の祭壇はじかに当てるダメージが 2倍、深海の竜宮は LINK SKILL が 2倍。同じ番号のクエストは、考え方が対になっている。<b>業火</b>は線より上、<b>大波</b>は線より下にいる味方だけが受ける。1回ごとに、線が進む。</p></div>
      </div><div class="sh-b"><button class="bt2" data-a="close">とじる</button></div>`);
  };
  UI.menu = function () {
    if (mp()) { mp().menu(); return; }
    openSheet(`<h2 class="sh-t">ひとやすみ</h2><div class="mn"><button class="bt1" data-a="close">つづける</button><div class="mn-r"><button class="bt2" data-a="stInfo" data-id="${MB.Play.state() ? MB.Play.state().st : stId}">クエスト情報</button><button class="bt2" data-a="howto">遊び方</button></div>
      <div class="mn-r"><button class="bt2" data-a="bgm">BGM <b id="mnBgm">${MB.BGM.on() ? 'ON' : 'OFF'}</b></button><button class="bt2" data-a="snd">効果音 <b id="mnSnd">${MB.Save.get().snd ? 'ON' : 'OFF'}</b></button></div>
      <button class="bt2" data-a="pausego">あとでつづける</button><button class="bt3" data-a="giveup">あきらめる</button>
      <p>「あとでつづける」は、この端末で、つぎに開いたときに続きから遊べます（1日まで）</p></div>`, true);
  };

  // ── 出発 ──
  UI.go = async function (G, resumed) {
    const st = MB.STAGES[G.st], ids = G.al.map((a) => a.id);
    if (!mp()) { wld = st.world; stId = G.st; party = ids; }
    $('load').classList.add('on');
    await MB.preload(MB.urlsOf(st, ids));
    if (!resumed) await Promise.race([MB.warmOpen(G.st), new Promise((r) => setTimeout(r, 1200))]);   // 始まりの演出の大きい絵（読めなければ小さい絵で始める）
    MB.preCut(ids);   // FULL BURST の絵は、裏で
    try { await Promise.race([document.fonts.load('900 30px "Noto Serif JP"', 'はじく弱0123456789'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* 字がなくても動く */ }
    closeSheet(); closeResult();
    UI.show('battle');
    MB.Play.start(G, resumed);
    MB.Play.fit();   // 下の4人のカードが入ったあとの高さで決める
    $('load').classList.remove('on');
  };
  function depart() {
    if (party.length !== TEAM) return;
    MB.Save.setParty(party);
    MB.Sound.ok();
    UI.go(MB.Engine.create(stId, party.map((id) => ({ id, lv: MB.lv(id), awk: MB.awk(id), sk: MB.sk(id) })), { mx: MB.maxed() }));
  }

  // ── 結果 ──
  const HK = { shot: '1人をねらうこうげき', spread: 'みんなへのこうげき', laser: 'レーザー', cross: '十字の光', ring: 'まわりへのこうげき', doom: '大わざ', blow: '吹きとばし', end: '終の一撃', crush: 'クラッシュ', judge: '判決', blaze: '業火', flood: '大波', dw: 'ダメージウォール', mine: '地雷' };
  function advice(G) {
    const s = MB.STAGES[G.st], ids = G.al.map((a) => a.id), h = Object.entries(G.stat.hurt).sort((a, b) => b[1] - a[1]);
    const lv = ids.reduce((n, id) => n + MB.lv(id), 0) / ids.length, top = h[0] && h[0][0];
    if (s.need && !ids.some((id) => MB.hasAnti(id, s.need))) { const w = antiWho(s.need).filter((c) => MB.owned(c.id)); return `${MB.GIM[s.need].n}に強い子がいません。${w.length ? `${w.map((c) => c.name).join('・')} を入れてみよう` : 'ガチャで仲間がふえると、楽になります'}`; }
    if (lv < s.rec - 1) return `平均 Lv.${Math.round(lv)}（推奨 ${s.rec}）。クリアしたクエストで経験値をためるか、キャラ詳細でレベルを上げよう`;
    if (G.stat.hurt.end) return `${MB.ENEMY[(G.en.find((e) => e.boss) || { k: 'youhi' }).k].name}の「終の一撃」までに、たおしきれませんでした。FULL BURST を最後のボスまで取っておこう`;
    if (top === 'judge') return '判決を受けています。皿の重い側から味方をはなすか、天秤をつりあわせて、ボスに返そう。BOUNCE は1、PIERCE は2の重りになります';
    if (top === 'crush') return 'クラッシュのあとは HP が2割です。回復の子を、そのすぐあとにはじけるように取っておこう';
    if (top === 'blaze') return '業火に焼かれています。数字が 1 の番は、線より下で止まる向きへはじこう。呼んでいる敵を先にたおすと、止まります';
    if (top === 'flood') return '大波にのまれています。数字が 1 の番は、線より上で止まる向きへはじこう。呼んでいる敵を先にたおすと、止まります';
    if (top === 'mine') return '地雷で HP がへっています。マインスイーパーの子は、地雷を拾って 1.5倍のこうげきに変えられます';
    if (top === 'dw') return 'とげの壁で HP がへっています。アンチダメージウォールのない子は、とげのない壁へはじこう';
    if (top === 'doom') return '大わざを受けています。数字が 0 になる前に、FULL BURST をボスに合わせよう';
    if (!ids.some((id) => MB.elemMul(MB.byId(id).el, s.el) > 1)) return `有利な属性（${MB.goodVs(s.el).map((e) => MB.EL[e].en).join('・')}）の子を入れると、楽になります`;
    if (top === 'laser' || top === 'cross') return '赤い線の上にいる味方に当たります。はじいた子が止まる場所も考えよう';
    return '赤い数字の敵から、先にたおそう。味方に当てると、LINK SKILL も出ます';
  }
  UI.result = function (G) {
    const s = MB.STAGES[G.st], win = G.phase === 'win', card = $('rsCard'), m = mp();
    MB.Play.quit();
    MB.BGM.stop(0.3);
    if (win) {
      const half = G.hp >= G.hpMax / 2, fast = G.turn <= s.par;
      const r = m ? m.reward(G, half, fast) : MB.Save.win(G.st, { h: half, f: fast }, G.turn, G.al.map((a) => a.id)), mk = MB.Save.marks(G.st), n = mk.filter(Boolean).length, kp = (now, i) => (now ? 'on' : mk[i] ? 'on kp' : '');
      const tot = Math.max(1, G.stat.by.reduce((a, b) => a + b, 0)), nx = m ? null : nextOf(G.st);
      card.innerHTML = `<div class="rs-t">CLEAR!</div><p class="rs-n">${MB.fullName(G.st)}</p>${stars(mk, true)}
        <ul class="rs-c"><li class="on"><i>★</i><span>クリア</span><small></small></li><li class="${kp(half, 1)}"><i>★</i><span>HP を半分以上のこす</span><small>${!half && mk[1] ? '<u>達成ずみ</u>' : ''}${Math.round((G.hp / G.hpMax) * 100)}%</small></li><li class="${kp(fast, 2)}"><i>★</i><span>${s.par}ターンまでにクリア</span><small>${!fast && mk[2] ? '<u>達成ずみ</u>' : ''}${G.turn}ターン</small></li></ul>
        ${r.xeva || r.gem || r.lvup ? `<div class="rs-rw"><small>${r.first ? 'はじめてのクリア' : r.mon ? `${r.mon}のごほうび${r.s3 ? '・はじめての★3' : ''}` : 'はじめての★3'}</small><div>${coin(r)}</div>${r.ttl ? `<p class="rs-tt">称号「${r.ttl}」を手に入れた</p>` : ''}</div>` : ''}
        ${r.tr ? `<div class="rs-rw"><small>クエストの宝</small><div>${coin(r.tr)}</div></div>` : ''}
        ${r.ex ? `<div class="rs-ex"><img src="img/boss/${MB.ENEMY[r.ex.slice(3)].pic}-face.webp" alt=""><div><small>${pct()}の出会い</small><b>EX クエスト出現！</b><span>${MB.ENEMY[r.ex.slice(3)].name}「${MB.STAGES[r.ex].title}」</span></div><button class="bt1" data-a="next" data-id="${r.ex}">挑戦</button></div>` : ''}
        ${r.first && G.st === MB.HOURAI_KEY ? '<p class="rs-op">「蓬莱の九重」が開きました</p>' : ''}${r.first && G.st === MB.JUDGE_KEY ? '<p class="rs-op">「蓬莱仙苑」「天界の審判」と、滅絶級の「紅蓮の祭壇」「深海の竜宮」が開きました</p>' : ''}
        ${m ? m.resultHTML(G, r, tot) : `<div class="rs-m">${r.exp.map((e, i) => `<div><span class="rf" style="--el:${MB.EL[G.al[i].el].col}"><img src="${MB.faceUrl(e.id)}" alt=""></span><b>Lv.${e.to}${e.to > e.from ? '<i>UP!</i>' : ''}</b><small>+${fmt(s.exp)}</small><span class="dm"><i style="width:${Math.round((G.stat.by[i] / tot) * 100)}%"></i></span><em>${Math.round((G.stat.by[i] / tot) * 100)}%</em></div>`).join('')}</div>`}
        <p class="rs-b">1回のショットの最大 <b>${fmt(G.stat.best)}</b>${r.best ? '・最短ターン更新！' : ''}</p>
        ${m ? m.resultBtns() : `<div class="sh-b">${nx ? `<button class="bt1" data-a="next" data-id="${nx}">つぎへ</button>` : ''}<button class="bt2" data-a="again">もう1回</button><button class="bt2" data-a="toList">ステージへ</button></div>`}`;
      card.className = 'rs-card win scroll';
      [0, 1, 2].slice(0, n).forEach((i) => setTimeout(() => MB.Sound.star(i), 420 + i * 260));
    } else {
      const h = Object.entries(G.stat.hurt).sort((a, b) => b[1] - a[1]).slice(0, 4), tot = Math.max(1, h.reduce((a, b) => a + b[1], 0));
      card.innerHTML = `<div class="rs-t lose">もう一度</div><p class="rs-n">${MB.fullName(G.st)}・WAVE ${G.wave + 1}</p>
        <div class="rs-h"><small>受けたダメージ</small>${h.map(([k, v]) => `<p><span>${HK[k] || k}</span><i><b style="width:${Math.round((v / tot) * 100)}%"></b></i><em>${fmt(v)}</em></p>`).join('')}</div>
        <p class="rs-ad"><b>つぎは</b>${esc(advice(G))}</p>
        ${m ? m.resultBtns() : '<div class="sh-b"><button class="bt1" data-a="again">もう1回</button><button class="bt2" data-a="toParty">編成を変える</button><button class="bt2" data-a="toList">ステージへ</button></div>'}`;
      card.className = 'rs-card lose scroll';
    }
    $('result').classList.add('on');
    $('result').setAttribute('aria-hidden', 'false');
  };
  const nextOf = (id) => { const l = MB.LIST[MB.STAGES[id].world], n = l[l.indexOf(id) + 1]; return n && MB.Save.open(n) ? n : null; };
  UI.closeResult = () => closeResult();
  function closeResult() { $('result').classList.remove('on'); $('result').setAttribute('aria-hidden', 'true'); }

  function skip(id) {
    if (MB.Save.stars(id) < 3 || !MB.Save.useSkip()) { UI.toast('今日のスキップは終わりました'); return; }
    const own = MB.Save.party(), p = own.length === TEAM ? own : ranked(MB.STAGES[id]).slice(0, TEAM).map((x) => x.c.id);
    const r = MB.Save.win(id, {}, 0, p), up = r.exp.filter((e) => e.to > e.from);
    MB.Sound.ok();
    UI.toast(`いまの編成の4人に経験値 +${fmt(MB.STAGES[id].exp)}${up.length ? `・${up.map((e) => `${MB.byId(e.id).name} Lv.${e.to}`).join('・')}` : ''}`);
    drawStages();
  }

  // ── 押したとき ──（multi.js も、ここに足す）
  const ACT = UI.act = {
    exit: () => { MB.Save.write(); X2.exit(); },
    play: () => { if (MB.ownedChars().length < TEAM) { UI.toast('キャラが4人そろうと遊べます'); MB.Sound.ng(); return; } MB.Sound.ok(); UI.show('world'); },
    chars: () => { MB.Sound.ok(); chFrom = cur; UI.show('chars'); },
    howto: () => UI.howto(),
    back: () => { MB.Sound.back(); UI.show({ world: 'title', stage: 'world', party: 'stage', chars: chFrom }[cur] || 'title'); },
    world: (d) => { if (d.w === 'hourai' && !MB.Save.hourai()) { UI.toast(`庭園の ${MB.stageName(MB.HOURAI_KEY)} をクリアすると開きます`); MB.Sound.ng(); return; } if ((d.w === 'judge' || MB.WORLDS[d.w].pair) && !MB.Save.judge()) { UI.toast('蓬莱天宮 をクリアすると開きます'); MB.Sound.ng(); return; } if (d.w === 'ex' && !MB.LIST.ex.some((id) => MB.Save.ex(id))) { UI.toast(`庭園と蓬莱の最後のクエストをクリアすると、${pct()}で現れます`); MB.Sound.ng(); return; } wld = d.w; MB.Sound.ok(); UI.show('stage'); },
    stage: (d) => { if (!MB.Save.open(d.id)) { UI.toast(d.id.startsWith('ex-') ? 'この EX は、まだ現れていません' : '1つ前をクリアすると開きます'); MB.Sound.ng(); return; } if (MB.warmOpen) MB.warmOpen(d.id); stId = d.id; wld = MB.STAGES[d.id].world; party = MB.Save.party(); if (!party.length) { auto(); keep(); } MB.Sound.ok(); UI.show('party'); },
    stInfo: (d) => { MB.Sound.tap(); UI.stageSheet(d.id, cur === 'party'); },
    skip: (d) => skip(d.id),
    team: (d) => { const i = Number(d.i); if (i === MB.Save.team()) { teamSheet(); MB.Sound.tap(); return; } MB.Save.useTeam(i); party = MB.Save.party(); MB.Sound.tap(); drawParty(); },
    teamAdd: () => { if (!MB.Save.addTeam()) return; party = []; MB.Sound.ok(); drawParty(); UI.toast('あたらしい編成です。キャラを4人えらんでください'); },
    teamName: () => { MB.Sound.tap(); teamSheet(); },
    teamPut: (d) => { $('tmIn').value = d.n; MB.Sound.tap(); },
    teamOk: () => { MB.Save.nameTeam($('tmIn').value); MB.Sound.ok(); closeSheet(); drawParty(); },
    teamDel: () => { const n = MB.Save.teams()[MB.Save.team()].n; openSheet(`<h2 class="sh-t">編成を消す</h2><p class="si-w">「${esc(n)}」を消します。もとには、もどせません（キャラはなくなりません）。</p><div class="sh-b"><button class="bt1" data-a="teamDel2">消す</button><button class="bt2" data-a="close">やめる</button></div>`); },
    teamDel2: () => { MB.Save.delTeam(); party = MB.Save.party(); MB.Sound.back(); closeSheet(); drawParty(); },
    month: () => { MB.Sound.tap(); monthSheet(); },
    monPass: () => { const r = MB.Save.pass(); if (!r) return; MB.Sound.win(); drawWorld(); openSheet(`<h2 class="sh-t">受け取りました</h2><p class="si-w">★3 の <b>${r.n}クエスト</b> のぶんを、まとめてお渡ししました。</p><div class="mk">${coin(r.it)}</div><div class="sh-b"><button class="bt1" data-a="month">つづける</button></div>`); },
    auto: () => { auto(); keep(); MB.Sound.ok(); drawParty(); UI.toast('クエストに合う子でそろえました'); },
    slot: (d) => { if (party[d.i]) { party.splice(Number(d.i), 1); keep(); MB.Sound.back(); drawParty(); } },
    pick: (d) => pick(d.id),
    info: (d) => { MB.Sound.tap(); UI.charSheet(d.id); },
    go: depart,
    resume: () => { const G = MB.Save.resume(); if (G) { MB.Sound.ok(); UI.go(G, true); } else drawWorld(); },
    drop: () => { MB.Save.drop(); drawWorld(); },
    menu: () => UI.menu(),
    fast: () => MB.Play.fast(),
    fb: () => MB.Play.arm(),
    ally: (d) => { const G = MB.Play.state(); if (!G) return; const i = Number(d.i); MB.Sound.tap(); UI.charSheet(G.al[i].id, G.al[i], i); },   // ★ 12-18「FB がたまった自分の番のときに詳細が見えない」→ カードはいつも詳細・使うのは右の FULL BURST か、板の中のボタン
    pausego: () => { closeSheet(); MB.Play.quit(); UI.show('world'); UI.toast('つぎは「つづきから」で再開できます'); },
    giveup: () => { closeSheet(); MB.Play.quit(); MB.Save.drop(); UI.show('stage'); },
    again: () => { closeResult(); depart(); },
    next: (d) => { closeResult(); stId = d.id; wld = MB.STAGES[d.id].world; party = MB.Save.party(); UI.show('party'); },
    toParty: () => { closeResult(); UI.show('party'); },
    toList: () => { closeResult(); UI.show('stage'); },
    bgm: () => { const on = MB.BGM.toggle(); drawSnd(); if ($('mnBgm')) $('mnBgm').textContent = on ? 'ON' : 'OFF'; },
    snd: () => { const on = MB.Sound.toggle(); drawSnd(); if ($('mnSnd')) $('mnSnd').textContent = on ? 'ON' : 'OFF'; if (on) MB.Sound.tap(); },
    close: () => { MB.Sound.back(); closeSheet(); },
  };
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-a]');
    if (!b || b.disabled) { if (ev.target.id === 'sheet') closeSheet(); return; }
    const d = { ...b.dataset };
    if (d.close) closeSheet();
    if (ACT[d.a]) ACT[d.a](d);
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { if (UI.sheetOn()) closeSheet(); else if (cur === 'battle') UI.menu(); }
    if (ev.key === ' ' && cur === 'battle' && !UI.sheetOn()) { ev.preventDefault(); MB.Play.arm(); }
  });
})(window.MB);

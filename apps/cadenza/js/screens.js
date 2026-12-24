// MagiCadenza — 画面（前画面・ステージ・編成・結果・板）と切りかえ
(function (MC) {
  'use strict';
  const UI = MC.UI = {};
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n || 0).toLocaleString('ja-JP');
  let cur = 'title';
  let stageId = '1-1';
  let party = [];

  UI.cur = () => cur;
  // ★ 12-15 ほかの端末の記録が同期で入った：ステージ・編成の画面なら描きなおす（戦いの最中はそのまま）
  MC.onSync = () => { if (cur === 'stage') drawStages(); else if (cur === 'party') drawParty(); else if (cur === 'chars') drawChars(); };
  UI.show = function (id) {
    document.querySelectorAll('.scr').forEach((s) => s.classList.toggle('on', s.id === id));
    cur = id;
    if (id === 'title' || id === 'stage' || id === 'party' || id === 'chars') MC.BGM.play('title');   // ★ 12-15 BGM（戦いの曲は battle.js がウェーブごとに）
    if (id === 'title') drawTitle();
    if (id === 'stage') drawStages();
    if (id === 'party') drawParty();
    if (id === 'chars') drawChars();
    if (MC.onScreen) MC.onScreen(id);
  };

  // ★ 12-15 前画面の音の切りかえ（BGM・効果音）
  function drawSnd() {
    const b = $('ttBgm'), s = $('ttSnd');
    if (!b) return;
    const on = MC.BGM.on(), so = MC.Save.get().snd;
    b.classList.toggle('off', !on); b.querySelector('b').textContent = on ? 'ON' : 'OFF';
    s.classList.toggle('off', !so); s.querySelector('b').textContent = so ? 'ON' : 'OFF';
  }

  // ── 小さな部品 ──
  let toastT = 0;
  UI.toast = function (s) {
    const t = $('toast');
    t.textContent = s;
    t.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('on'), 2000);
  };
  // ★ 12-18 ご指定「1凸は左下・2凸は左下をあけて斜め」：L 字の凸でどれが光るか（0＝左下・1＝右下・2＝左上。portal/chara.js の diaOn と同じ決まり）
  const diaOn = (n, i) => (n === 2 ? i > 0 : i < n);
  const dias = (n) => `<span class="dias">${[0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  // ★ 12-15 ご指定：凸のダイヤは左下に L 字（縦2＋横2・角は共通）。左下の角→右→上の順に光る
  // ★ 12-17 ご指定「完凸で光るように」：完凸（凸3）の子のカードに mx と光の板（cadenza.css の .mxg）
  const mxC = (id) => (MC.awk(id) >= 3 ? ' mx' : '');
  const MXG = '<i class="mxg" aria-hidden="true"></i>';
  const awkL = (n) => `<span class="awk" aria-label="凸 ${n}">${[0, 1, 2].map((i) => `<i class="${diaOn(n, i) ? 'on' : ''}"></i>`).join('')}</span>`;
  const stars = (n, big) => `<span class="stars${big ? ' big' : ''}">${[0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('')}</span>`;
  const elIc = (el) => `<img class="eic" src="img/icon/el-${el}.webp" alt="${MC.EL[el].en}">`;

  // ── 前画面 ──
  // ★ 12-15 ご指定：編成は4人で固定（4人そろうまでは遊べない）
  const TEAM = 4;
  function drawTitle() {
    drawSnd();
    const own = MC.ownedChars();
    const need = $('ttNeed');
    need.hidden = own.length >= TEAM;
    need.textContent = `MagiCadenza は4人で演奏します。キャラが4人そろうと遊べます（いま ${own.length}人）`;
    $('ttChibi').innerHTML = own.slice(0, 6).map((c, i) => `<img src="img/chibi/${c.id}-win.webp" alt="" style="--d:${(i * 0.37).toFixed(2)}s">`).join('');
  }

  // ── ステージ ──
  const rwText = (it) => [it.xeva ? `${fmt(it.xeva)} XEVA` : '', it.gem ? `💎${it.gem}` : ''].filter(Boolean).join('＋');
  const rwHTML = (it) => (it.xeva ? `<img src="${X2.asset('ui/xeva-64.webp')}" alt="">${fmt(it.xeva)}` : '') + (it.gem ? `<img src="${X2.asset('ui/gem-64.webp')}" alt="">${it.gem}` : '');
  function drawStages() {
    const S = MC.Save;
    const got = S.claimStarRw();   // 前に届いていたごほうび（12-15 より前の記録など）もここで受け取る
    if (got.length) setTimeout(() => UI.toast(`星のごほうびを受け取りました：${got.map((g) => rwText(g.items)).join('・')}`), 400);
    const card = (id) => {
      const s = MC.STAGES[id];
      const open = S.open(id);
      const foes = foesOf(s);
      return `<button class="st-card${open ? '' : ' lock'}${s.waves.some((w) => w.boss) ? ' boss' : ''}${s.event ? ' ev' : ''}" data-a="stage" data-id="${id}" ${open ? '' : 'aria-disabled="true"'}>
          <span class="st-no">${id}</span>
          <span class="st-mid"><b>${esc(s.name)}</b><small>推奨 Lv.${s.rec}・${s.waves.length > 1 ? s.waves.length + 'ウェーブ' : '1ウェーブ'}${s.waves.some((w) => w.boss) ? '・ボス' : ''}</small>
            <span class="st-cond">★3：${s.par}小節以内</span>
            <span class="st-foes">${foes.map(([k, el]) => `<span class="st-fo"><img src="img/${MC.ENEMY[k].img}-n.webp" alt="${esc(MC.ENEMY[k].name)}">${elIc(el)}</span>`).join('')}</span></span>
          <span class="st-r">${open ? stars(S.stars(id)) : '<em>🔒</em>'}<span class="st-info" data-a="stageInfo" data-id="${id}" role="button" aria-label="${id} のくわしい情報">くわしく</span></span>
        </button>`;
    };
    // ★ 12-15 ポータルのイベント（Starlit Christmas）のあいだだけ、聖夜の章をいちばん上に
    const E = MC.EVENT_CH, evi = MC.eventOn() && window.X2.event.info();
    const evHTML = evi ? `
      <div class="st-ch ev"><small>イベント</small><b>${esc(E.name)}</b><span class="st-sum">${esc(E.sub)}</span></div>
      <p class="st-evn"><img src="${esc(evi.coinSrc || '')}" alt="">はじめてのクリアと ★3 で${esc(evi.coin)}がもらえる（ホームの「イベント」のルーレットで使う）</p>
      ${E.stages.map(card).join('')}` : '';
    $('stList').innerHTML = evHTML + MC.CHAPTERS.map((ch) => {
      const have = S.chStars(ch), max = ch.stages.length * 3;
      return `
      <div class="st-ch"><small>第${ch.id}章</small><b>${esc(ch.name)}</b><span class="st-sum">★ ${have} / ${max}</span></div>
      ${ch.rw ? `<div class="st-rw">${ch.rw.map((r) => {
        const done = !!S.get().starRw[`${ch.id}-${r.n}`];
        return `<span class="${done ? 'done' : have >= r.n ? 'on' : ''}"><i>★${r.n}</i>${rwHTML(r.items)}${done ? '<em>受け取りずみ</em>' : ''}</span>`;
      }).join('')}</div>` : ''}
      ${ch.stages.map(card).join('')}`; }).join('') + `<p class="st-more">★1 クリア・★2 HP を半分より多く残す・★3 目標の小節以内<br>はじめてクリアすると 💎${MC.FIRST_GEM}・章の星を集めるとごほうび</p>`;
  }

  // ★ 12-15 ご指定「ギミックの一覧・敵の属性」：ステージに出てくる敵（種類×属性）としかけ
  const GIMMICK = {
    warp: { ja: 'ワープの輪', text: '入ると、同じ色のもう1つの輪から出てくる' },
    wall: { ja: '不協和音の壁', text: 'はね返るが、当たるたびに HP が少し減る（1回に3度まで）' },
    call: { ja: 'ザコの増援', text: '戦いの途中で、新しいザコが出てくる' },
    summon: { ja: '仲間を呼ぶボス', text: 'ボスが何小節かごとにザコを呼ぶ' },
  };
  // ★ 12-15 ご指定「ステージ詳細でキャラの表示順がバラバラ」：属性の順（FLARE→TIDE→TERRA→NOVA→VOID）→ 敵の種類の順（MC.ENEMY の順）。ボスは最後。
  //   途中で出てくるザコ（call）も [種類, 属性, 0, true]（0 体＝増援だけ）として入れる
  function foesOf(s) {
    const seen = new Map();
    s.waves.forEach((w) => {
      w.enemies.forEach(([k, el]) => { const key = k + ':' + el; seen.set(key, [k, el, (seen.get(key) || [0, 0, 0])[2] + 1]); });
      ((w.call && w.call.list) || []).forEach(([k, el]) => { const key = k + ':' + el; if (!seen.has(key)) seen.set(key, [k, el, 0, true]); });
    });
    const EO = Object.keys(MC.EL), KO = Object.keys(MC.ENEMY);
    return [...seen.values()].sort((a, b) => (MC.ENEMY[a[0]].boss ? 1 : 0) - (MC.ENEMY[b[0]].boss ? 1 : 0) || EO.indexOf(a[1]) - EO.indexOf(b[1]) || KO.indexOf(a[0]) - KO.indexOf(b[0]));
  }
  function gimmicksOf(s) {
    const out = [];
    if (s.waves.some((w) => w.warps && w.warps.length)) out.push({ k: 'warp', ...GIMMICK.warp });
    if (s.waves.some((w) => w.walls && w.walls.length)) out.push({ k: 'wall', ...GIMMICK.wall });
    if (s.waves.some((w) => w.call)) out.push({ k: 'call', ...GIMMICK.call });
    if (s.waves.some((w) => w.enemies.some(([k]) => MC.ENEMY[k].summon))) out.push({ k: 'summon', ...GIMMICK.summon });
    return out;
  }

  // ★ 12-15 ご指定「ステージのボタンは同じ大きさに・詳細ボタンで敵や敵の特性を」：ステージのくわしい板
  UI.stageInfo = function (id, fromParty) {
    const s = MC.STAGES[id];
    const fo = foesOf(s);
    const gm = gimmicksOf(s);
    const first = MC.Save.stars(id) === 0;
    const hitT = (E) => (E.hit === 'all' ? '全員に攻撃' : '1人に攻撃');
    openSheet(`
      <h2 class="sh-ttl">${id} ${esc(s.name)}</h2>
      <div class="si">
        <div class="si-top"><span>推奨 Lv.${s.rec}</span><span>${s.waves.length}ウェーブ${s.waves.some((w) => w.boss) ? '・ボス' : ''}</span><span>★3：${s.par}小節以内</span></div>
        <small class="si-h">出てくる敵</small>
        ${fo.map(([k, el, n, call], i) => {
          const E = MC.ENEMY[k], v = MC.enemyStats(k, s.lv);
          const prev = fo[i - 1];
          const head = E.boss ? `<div class="si-elh boss">${elIc(el)}<b>BOSS</b><small class="si-good">有利：${MC.goodVs(el).map((g) => `${elIc(g)}${MC.EL[g].en}`).join('・')}</small></div>`
            : !prev || prev[1] !== el ? `<div class="si-elh" style="--c:${MC.EL[el].col}">${elIc(el)}<b>${MC.EL[el].en} の敵</b><small class="si-good">有利：${MC.goodVs(el).map((g) => `${elIc(g)}${MC.EL[g].en}`).join('・')}</small></div>` : '';
          return `${head}<div class="si-fo${E.boss ? ' boss' : ''}"><span class="si-pic"><img src="img/${E.img}-n.webp" alt="">${elIc(el)}</span>
            <div><b>${esc(E.name)}${n > 1 ? `<em>×${n}</em>` : ''}${call ? '<em>増援</em>' : ''}${E.boss ? '<i>BOSS</i>' : ''}</b>
            <p><span style="color:${MC.EL[el].col}">${MC.EL[el].en}</span>・HP ${fmt(v.hp)}・攻撃 ${fmt(v.atk)}<br>${E.cd}回はじくごとに${hitT(E)}</p>
            ${E.note ? `<small>${esc(E.note)}</small>` : ''}</div></div>`;
        }).join('')}
        ${gm.length ? `<small class="si-h">しかけ</small>${gm.map((g) => `<p class="si-gm"><i class="gm-${g.k}">${g.ja}</i>${g.text}</p>`).join('')}` : ''}
        <small class="si-h">ごほうび</small>
        <p class="si-rw">${first ? `はじめてのクリア：${fmt(s.xeva)} XEVA・💎${MC.FIRST_GEM}・` : '2回目から：'}経験値 +${fmt(s.exp)}（4人とも）</p>
        <p class="si-auto${MC.Save.autoOk(id) ? ' ok' : ''}">${MC.Save.autoOk(id) ? 'AUTO が使えます' : `AUTO：このクエストを自分で${MC.AUTO_WINS}回勝つと使えます（あと${MC.AUTO_WINS - MC.Save.wins(id)}回）`}</p>
        ${s.event ? (() => { const i = MC.eventOn() && X2.event.info(); return i ? `<p class="si-rw ev"><img src="${esc(i.coinSrc)}" alt="">イベント：はじめてのクリアと ★3 で${esc(i.coin)}</p>` : ''; })() : ''}
      </div>
      <div class="sh-btns">${MC.Save.open(id) && !fromParty ? `<button class="btn-gold" data-a="stage" data-id="${id}" data-close="1"><span>編成へ</span></button>` : ''}<button class="btn-sub" data-a="close">とじる</button></div>`);
  };

  // ── 編成 ──
  function stageFoesEl(s) {
    const boss = s.waves.flatMap((w) => w.enemies).find((e) => MC.ENEMY[e[0]].boss);
    if (boss) return boss[1];
    const cnt = {};
    s.waves.flatMap((w) => w.enemies).forEach((e) => { cnt[e[1]] = (cnt[e[1]] || 0) + 1; });
    return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
  }
  function drawParty() {
    const s = MC.STAGES[stageId];
    $('ptName').textContent = `${stageId} ${s.name}`;
    $('ptRec').textContent = `推奨 Lv.${s.rec}`;
    party = party.filter((id) => MC.owned(id));
    // 4つの枠
    $('ptSlots').innerHTML = [0, 1, 2, 3].map((i) => {
      const id = party[i];
      if (!id) return `<button class="pc empty" data-a="slot" data-i="${i}"><span>＋</span></button>`;
      const c = MC.byId(id);
      return `<button class="pc${mxC(id)}" data-a="slot" data-i="${i}" style="--el:${MC.EL[c.el].col}">
        <img class="art" src="${X2.asset(`chara/${id}/banner-470.webp`)}" alt="">${mxC(id) ? MXG : ''}
        ${elIc(c.el)}<img class="rl" src="img/icon/${MC.ROLE[c.role].icon}.webp" alt="${MC.ROLE[c.role].en}"><span class="nm">${esc(c.name)}</span>${awkL(MC.awk(id))}<b class="lvn"><small>Lv</small>${MC.Save.lv(id)}</b></button>`;
    }).join('');
    // 総合力・ヒント
    const pw = party.reduce((t, id) => t + MC.powerOf(MC.statsOf(id)), 0);
    $('ptPower').textContent = fmt(pw);
    const d = stageFoesEl(s);
    const good = MC.goodVs(d);
    // ★ 12-15 ご指摘「最初の属性にしかアイコンがない」：有利な属性にもアイコン
    const elB = (e) => `<span class="eb">${elIc(e)}<b style="color:${MC.EL[e].col}">${MC.EL[e].en}</b></span>`;
    const fo = foesOf(s);
    const els = [...new Set(fo.map((f) => f[1]))];
    const gm = gimmicksOf(s);
    // ★ 12-15 ご指摘「編成画面で常にステージ詳細があると編成しづらい」→ 1行（多い敵の属性と有利な属性・出てくる属性の数・しかけの数）＋「ステージの詳細」で板を開く
    $('ptHint').innerHTML = `<span class="pt-h1">${elB(d)} の敵には ${good.map(elB).join('・')} が有利！${els.length > 1 ? `<small>ほか ${els.filter((e) => e !== d).map((e) => elIc(e)).join('')}</small>` : ''}${gm.length ? `<small>しかけ ${gm.length}つ</small>` : ''}</span>
      <button class="st-info" data-a="stageInfo" data-id="${stageId}">ステージの詳細</button>`;
    // 持っている子（★ 12-15 ご指定：大きなカード・並び替えと絞り込みは板で選んで「決定」）
    const all = MC.ownedChars();
    const own = viewList(all);
    const v = MC.Save.get().view;
    const on = [v.el && MC.EL[v.el].en, v.role && MC.ROLE[v.role].en, v.type && MC.TYPE[v.type].en].filter(Boolean);
    $('ptView').innerHTML = `<span>${SORTS[v.sort]}順${on.length ? '・' + on.join('・') : ''}</span><i>並び替え・絞り込み</i>`;
    $('ptView').classList.toggle('on', on.length > 0);
    $('ptCount').textContent = on.length ? `${own.length} / ${all.length}人` : `${all.length}人`;
    $('ptGrid').innerHTML = own.length ? own.map((c) => {
      const k = party.indexOf(c.id);
      return `<button class="rc${k >= 0 ? ' in' : ''}${mxC(c.id)}" data-a="pick" data-id="${c.id}" style="--el:${MC.EL[c.el].col}">
        <img class="art" src="${X2.asset(`chara/${c.id}/banner-470.webp`)}" alt="" loading="lazy">${mxC(c.id) ? MXG : ''}
        <span class="info" data-a="info" data-id="${c.id}" aria-label="くわしく">i</span>
        ${elIc(c.el)}<img class="rl" src="img/icon/${MC.ROLE[c.role].icon}.webp" alt="${MC.ROLE[c.role].en}">
        ${k >= 0 ? `<span class="no">${k + 1}</span>` : ''}
        ${awkL(MC.awk(c.id))}<b class="lvn"><small>Lv</small>${MC.Save.lv(c.id)}</b></button>`;
    }).join('') : (all.length ? '<p class="pt-none">この条件の子はいません。「並び替え・絞り込み」で条件を変えてね。</p>' : '<p class="pt-none">まだキャラがいません。XEVARION II のガチャで仲間を迎えると、ここに並びます。</p>');
    const lack = $('ptLack');
    lack.hidden = all.length >= TEAM;
    lack.textContent = `MagiCadenza は4人で演奏します。いまは ${all.length}人。XEVARION II のガチャで仲間を迎えて、4人そろったら遊べます。`;
    $('ptGo').disabled = party.length !== TEAM;
    $('ptGoT').textContent = party.length === TEAM ? '演奏開始' : (all.length < TEAM ? `4人そろうと遊べます（いま${all.length}人）` : `あと${TEAM - party.length}人えらぶ`);
    $('ptGo').classList.toggle('need', party.length !== TEAM);
  }
  const SORTS = { lv: 'Lv', power: '総合力', el: '属性', role: 'ROLE', name: '名前' };
  const EL_ORDER = ['flare', 'terra', 'tide', 'nova', 'void'];
  const ROLE_ORDER = Object.keys(MC.ROLE);
  function viewList(list) {
    const v = MC.Save.get().view;
    const pw = (c) => MC.powerOf(MC.statsOf(c.id));
    const out = list.filter((c) => (!v.el || c.el === v.el) && (!v.role || c.role === v.role) && (!v.type || c.type === v.type));
    const by = {
      lv: (a, b) => MC.Save.lv(b.id) - MC.Save.lv(a.id) || pw(b) - pw(a),
      power: (a, b) => pw(b) - pw(a),
      el: (a, b) => EL_ORDER.indexOf(a.el) - EL_ORDER.indexOf(b.el) || pw(b) - pw(a),
      role: (a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) || pw(b) - pw(a),
      name: (a, b) => a.name.localeCompare(b.name, 'ja'),
    }[v.sort];
    return out.sort(by);
  }
  // 並び替え・絞り込みの板：押しても、すぐには変わらない（「決定」で反映）
  let draft = null;
  function viewSheet() {
    if (!draft) draft = { ...MC.Save.get().view };
    const chip = (grp, val, label, ic) => `<button class="vw-c${draft[grp] === val ? ' on' : ''}" data-a="vw" data-g="${grp}" data-v="${val}">${ic || ''}<span>${label}</span></button>`;
    openSheet(`
      <h2 class="sh-ttl">並び替え・絞り込み</h2>
      <div class="vw">
        <small>並び替え</small>
        <div class="vw-row">${Object.entries(SORTS).map(([k, t]) => chip('sort', k, t + '順')).join('')}</div>
        <small>属性</small>
        <div class="vw-row">${chip('el', '', 'すべて')}${EL_ORDER.map((e) => chip('el', e, MC.EL[e].en, elIc(e))).join('')}</div>
        <small>ROLE（役わり）</small>
        <div class="vw-row">${chip('role', '', 'すべて')}${ROLE_ORDER.map((r) => chip('role', r, MC.ROLE[r].en, `<img src="img/icon/${MC.ROLE[r].icon}.webp" alt="">`)).join('')}</div>
        <small>打ち方</small>
        <div class="vw-row">${chip('type', '', 'すべて')}${Object.keys(MC.TYPE).map((t) => chip('type', t, MC.TYPE[t].en, `<img src="img/icon/${MC.TYPE[t].icon}.webp" alt="">`)).join('')}</div>
        <p class="vw-n">この条件：${viewCount()}人</p>
      </div>
      <div class="sh-btns">
        <button class="btn-sub" data-a="vwReset">もとにもどす</button>
        <button class="btn-gold" data-a="vwOk"><span>決定</span></button>
      </div>`);
  }
  function viewCount() {
    const v = draft;
    return MC.ownedChars().filter((c) => (!v.el || c.el === v.el) && (!v.role || c.role === v.role) && (!v.type || c.type === v.type)).length;
  }
  function pick(id) {
    const k = party.indexOf(id);
    if (k >= 0) party.splice(k, 1);
    else if (party.length < TEAM) party.push(id);
    else { UI.toast('編成は4人までです（外したい子を押してね）'); return; }
    MC.Sound.tap();
    drawParty();
  }

  // ── キャラの一覧（★ 2026-12-21 ご指定）── 属性と ROLE で絞りこめる。まだいない子も見られる（登場の前の子は出さない）
  const chF = { el: '', role: '' };
  const chAll = () => MC.CHARS.filter((c) => !window.X2 || !X2.shown || X2.shown(c.id));
  const chList = () => chAll().filter((c) => (!chF.el || c.el === chF.el) && (!chF.role || c.role === chF.role))
    .map((c) => ({ c, o: MC.owned(c.id), p: MC.powerOf(MC.statsOf(c.id)) })).sort((a, b) => b.o - a.o || b.p - a.p).map((x) => x.c);
  function drawChars() {
    const chip = (g, k, h, t) => `<button class="vw-c${chF[g] === k ? ' on' : ''}" aria-pressed="${chF[g] === k}" data-a="chf" data-g="${g}" data-v="${k}" aria-label="${t}">${h}</button>`;
    $('chF').innerHTML = `<div>${EL_ORDER.map((e) => chip('el', e, elIc(e), MC.EL[e].en)).join('')}</div><div>${ROLE_ORDER.map((r) => chip('role', r, `<img src="img/icon/${MC.ROLE[r].icon}.webp" alt=""><span>${MC.ROLE[r].en}</span>`, MC.ROLE[r].en)).join('')}</div>`;
    const l = chList(), f = [chF.el && MC.EL[chF.el].en, chF.role && MC.ROLE[chF.role].en].filter(Boolean);
    $('chN').textContent = f.length ? `${f.join('・')}：${l.length}人` : `${chAll().filter((c) => MC.owned(c.id)).length} / ${chAll().length}人が仲間・押すと、必殺技や技が見られます`;
    $('chGrid').innerHTML = l.map((c) => {
      const o = MC.owned(c.id);
      return `<button class="rc${mxC(c.id)}${o ? '' : ' none'}" data-a="info" data-id="${c.id}" style="--el:${MC.EL[c.el].col}">
        <img class="art" src="${X2.asset(`chara/${c.id}/banner-470.webp`)}" alt="" loading="lazy">${mxC(c.id) ? MXG : ''}
        ${elIc(c.el)}<img class="rl" src="img/icon/${MC.ROLE[c.role].icon}.webp" alt="${MC.ROLE[c.role].en}">
        <span class="cnm">${esc(c.name.replace(':Christmas', ' Xmas'))}</span>${o ? `${awkL(MC.awk(c.id))}<b class="lvn"><small>Lv</small>${MC.Save.lv(c.id)}</b>` : '<em class="yet">まだいない</em>'}</button>`;
    }).join('') || '<p class="pt-none">この条件の子はいません</p>';
  }

  // ── キャラの板 ──
  UI.charSheet = function (id, opts) {
    const o = opts || {};
    const c = MC.skilled(id, MC.sk(id));
    const s = MC.statsOf(id);
    const lv = MC.Save.lv(id), exp = MC.Save.exp(id);
    const k = party.indexOf(id);
    const R = MC.ROLE[c.role], T = MC.TYPE[c.type];
    const st = MC.Battle.state();
    const live = o.battle && st ? st.allies.find((a) => a.id === id) : null;
    openSheet(`
      <div class="cs" style="--el:${MC.EL[c.el].col}">
        <img class="cs-art" src="${X2.asset(`chara/${id}/banner-470.webp`)}" alt="">
        <div class="cs-head">
          <b>${esc(c.name)}</b>
          <span class="cs-tags"><span>${elIc(c.el)}<em>${MC.EL[c.el].en}</em></span><span><img src="img/icon/${R.icon}.webp" alt=""><em>${R.en}</em></span><span><img src="img/icon/${T.icon}.webp" alt=""><em>${T.en}</em></span></span>
          <span class="cs-lv"><b>Lv.${lv}</b>${dias(MC.awk(id))}<small>凸 ${MC.awk(id)}（ステータス +${MC.awk(id) * 10}%）・スキル ${MC.sk(id)}</small></span>
          ${lv < MC.LV_MAX ? `<span class="cs-exp"><i style="width:${(100 * exp / MC.expNeed(lv)).toFixed(0)}%"></i></span><small class="cs-expn">つぎの Lv まで ${MC.expNeed(lv) - exp}</small>` : ''}
        </div>
      </div>
      <div class="cs-stats">
        <span><small>HP</small><b>${fmt(s.hp)}</b></span><span><small>攻撃</small><b>${fmt(s.atk)}</b></span>
        <span><small>防御</small><b>${fmt(s.def)}</b></span><span><small>速さ</small><b>${s.spd}</b></span><span><small>会心</small><b>${s.crit}%</b></span>
      </div>
      <div class="cs-sk"><small>必殺技（ノーツ ${MC.needTotal(c)}つ）</small><span class="cs-nt">${MC.needList(c).map((k, j) => `<i class="n-${k}${!live || j - MC.needList(c).indexOf(k) < MC.Battle.pool()[k] ? ' on' : ''}"></i>`).join('')}</span>
        <b>${esc(c.skill.name)}</b><p>${esc(c.skill.text)}</p></div>
      <div class="cs-tc"><small>技（使うと、その色のノーツが みんなの入れ物に${MC.NOTE_GAIN}つ入る）</small>
        ${c.techs.map((t) => { const K = MC.TECH[t.t]; return `<p><span class="tg n-${K.note}">${K.ja}</span><em>${t.ct ? `待ち${t.ct}` : 'いつでも'}</em>${esc(t.text)}</p>`; }).join('')}
        <p><span class="tg n-w">${MC.ATTACK.ja}</span><em>いつでも</em>${esc(MC.ATTACK.text)}</p></div>
      <div class="cs-tr cs-rl"><small>ROLE の力（${R.en}）</small><p>${esc(R.pass)}</p></div>
      <div class="cs-tr"><small>特性</small>${c.traits.map((t) => `<p>・${esc(t.text)}</p>`).join('')}</div>
      <p class="cs-note">${esc(T.note)}・HP は編成した子の合計（みんなで1つ）</p>
      ${o.battle ? '<div class="sh-btns"><button class="btn-sub" data-a="close">とじる</button></div>' : `
      <div class="sh-btns">
        ${k >= 0 ? `<div class="cs-mv"><button class="btn-sub" data-a="mv" data-id="${id}" data-d="-1" ${k === 0 ? 'disabled' : ''}>← 前へ</button>
          <button class="btn-sub warn" data-a="pick" data-id="${id}" data-close="1">外す</button>
          <button class="btn-sub" data-a="mv" data-id="${id}" data-d="1" ${k === party.length - 1 ? 'disabled' : ''}>後ろへ →</button></div>`
        : `<button class="btn-gold" data-a="pick" data-id="${id}" data-close="1" ${party.length >= 4 ? 'disabled' : ''}><span>編成に入れる</span></button>`}
        <button class="btn-sub" data-a="close">とじる</button>
      </div>`}`, o.battle);
    if (cur === 'chars') {   // 一覧から：前の子・次の子へ
      const l = chList(), n = l.findIndex((x) => x.id === id), go = (d) => l[(n + d + l.length) % l.length].id, nx = (d, t) => (l.length > 1 ? `<button class="btn-sub" data-a="info" data-id="${go(d)}">${t}</button>` : '');
      $('shBox').querySelector('.sh-btns').innerHTML = `<div class="cs-mv">${nx(-1, '← 前の子')}<button class="btn-sub" data-a="close">とじる</button>${nx(1, '次の子 →')}</div>`;
    }
  };

  // ── 板 ──
  let sheetPause = false;
  function openSheet(html, pause) {
    // ★ 12-15 ご指定「閉じるボタンは常に表示して、常に押せる状態に」：右上の ✕ はスクロールしても上に残る（下の「とじる」の段も下に貼りつく＝CSS）
    $('shBox').innerHTML = `<div class="sh-xw"><button class="sh-x" data-a="close" aria-label="とじる"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>` + html;
    $('shBox').scrollTop = 0;
    $('sheet').classList.add('on');
    $('sheet').setAttribute('aria-hidden', 'false');
    sheetPause = !!pause;
    if (pause) MC.Battle.pause(true);
  }
  function closeSheet() {
    $('sheet').classList.remove('on');
    $('sheet').setAttribute('aria-hidden', 'true');
    if (sheetPause) MC.Battle.pause(false);
    sheetPause = false;
  }
  UI.closeSheet = closeSheet;
  UI.howto = function (pause) {
    openSheet(`
      <h2 class="sh-ttl">あそび方</h2>
      <div class="ht">
        <div><b>0 編成</b><p>4人で演奏します（4人そろうと遊べます）。4人が1回ずつ順にはじき、HP は4人の合計です。</p></div>
        <div><b>1 はじく</b><p>技を選んだら、盤のどこかを押して、飛ばしたい向きと反対に引っぱり、はなします。キャラは壁・ブロック・敵ではね返りながらダメージを与えます。押したところの近くまでもどしてからはなすと、はじくのをやめられます（技も選びなおせます）。</p></div>
        <div><b>2 拍と小節</b><p>1回はじくと1拍。4拍で1小節です。敵の上の「あと○回」は、攻撃してくるまでに、はじける回数です。「つぎ攻撃!」の敵は、次の1回のあとに攻撃してきます。ボス戦は、ボスを倒せばザコが残っていてもクリアです。</p></div>
        <div><b>3 HP はみんなで1つ</b><p>盤の下の緑の帯が、編成した子の HP の合計です。敵の攻撃は、当たった子の防御でへらしてから、この HP から引きます。0 になると演奏失敗。その下の札は、いま効いている強化（攻撃・防御・結界・盾）と、あと何回続くかです（札を押すと、くわしく）。</p></div>
        <div><b>4 技とノーツ</b><p>はじく前に、かならず右下（PC では右）から技を1つ選びます（選ぶまではじけません）。<span class="tg n-r">赤</span><span class="tg n-b">青</span><span class="tg n-g">緑</span>の技を使うと、その色のノーツが、みんなで1つの入れ物（HP の下の NOTES・色ごとに${MC.POOL_MAX}つまで）に${MC.NOTE_GAIN}つ入ります。使った技は、その子の番を何回か休みます（数字）。白い「攻撃」はいつでも使えますが、ノーツは出ません。</p></div>
        <div><b>5 必殺技</b><p>顔の下の、うすい色の印が その子の必殺技に要るノーツです（1人 3〜6つ・多い子ほど必殺技が強い）。入れ物にそろうと濃くなり、その子の番に、まん中の丸い「必殺技」を選んでからはじくと発動します。使うと、その子のぶんだけ入れ物から減ります。だれに使わせるか・どの色をためるかが作戦です。</p></div>
        <div><b>6 ブロックとハーモニー</b><p>音符のブロックを壊すたびに、その1回の威力が +5%（はじいた子に有利な属性のブロックは +8%・最大 +40%）。はじいた子が止まっている仲間にふれると「ハーモニー」で、その1回の威力が +10% です（1回に1人1度）。壊れたブロックは、4回はじいたあとに もとの所にもどります。新しいウェーブになると、残ったブロックは消えます。</p></div>
        <div><b>★ カノン（分身）</b><p>はじいた子が、自分と同じ属性の音符ブロックを壊すと、ブロック1つで分身が2体生まれて ななめに飛んでいきます（威力 0.6倍・1回はじくあいだに6体まで）。分身も敵やブロックに当たります。ひとりひとりの「固有の力」は、この分身を強くします（キャラを長押しで見られます）。</p></div>
        <div><b>7 ROLE（役わり）</b><p>${Object.values(MC.ROLE).map((r) => `<img class="eic" src="img/icon/${r.icon}.webp" alt=""><b>${r.en}</b>：${esc(r.pass)}`).join('<br>')}</p></div>
        <div><b>8 しかけ（第3章から）</b><p>光る輪は<b>ワープの輪</b>。入ると、同じ色のもう1つの輪から出てきます。むらさきのギザギザは<b>不協和音の壁</b>。はね返りますが、当たるたびに HP が少し減ります。戦いの途中で、新しいザコが出てくることもあります。</p></div>
        <div><b>9 属性と打ち方</b><p>打ち方は2つ。<b>STACCATO</b> は敵やブロックに当たるとはね返り、<b>LEGATO</b> は敵をつきぬけて進みます。${['flare', 'terra', 'tide'].map((e) => elIc(e)).join('→')} の順に有利（FLARE は TERRA に・TERRA は TIDE に・TIDE は FLARE に強い）。${elIc('nova')}NOVA と ${elIc('void')}VOID はおたがいに有利です。</p></div>
        <div><b>10 星</b><p>★1 クリア・★2 HP を半分より多く残してクリア・★3 目標の小節までにクリア。</p></div>
      </div>
      <div class="sh-btns"><button class="btn-gold" data-a="close"><span>わかった</span></button></div>`, pause);
    MC.Save.get().howto = true; MC.Save.write();
  };
  UI.menu = function () {
    const snd = MC.Save.get().snd;
    const bgm = MC.BGM.on();
    openSheet(`
      <h2 class="sh-ttl">メニュー</h2>
      <div class="mn">
        <button class="btn-gold" data-a="close"><span>つづける</span></button>
        <button class="btn-sub" data-a="howtoIn">あそび方</button>
        <div class="mn-row"><button class="btn-sub" data-a="bgm">BGM：${bgm ? 'ON' : 'OFF'}</button><button class="btn-sub" data-a="snd">効果音：${snd ? 'ON' : 'OFF'}</button></div>
        <button class="btn-sub" data-a="retry">はじめからやりなおす</button>
        <button class="btn-sub warn" data-a="retire">リタイア</button>
      </div>`, true);
  };

  // ── 戦い ──
  UI.startBattle = async function () {
    const ids = party.slice();
    if (ids.length !== TEAM) { UI.toast('編成は4人で固定です（4人えらんでね）'); return; }
    MC.Save.setParty(ids);
    const s = MC.STAGES[stageId];
    const list = ['floor-pop', 'floor-boss'];
    ids.forEach((id) => ['ready', 'fly', 'ko', 'win'].forEach((p) => list.push(`chibi/${id}-${p}`)));
    s.waves.forEach((w) => w.enemies.forEach((e) => ['n', 'a', 'ko'].forEach((p) => list.push(`${MC.ENEMY[e[0]].img}-${p}`))));
    if (s.waves.some((w) => w.boss)) ['n', 'a', 'ko'].forEach((p) => list.push(`enemy/onpu-${p}`));
    Object.values(MC.BLOCK_EL).forEach((el) => [0, 1, 2].forEach((k) => list.push(`block/${el}-${k}`)));
    Object.keys(MC.EL).forEach((el) => list.push(`icon/el-${el}`));
    $('ptGo').disabled = true;
    await MC.preload(list);
    $('ptGo').disabled = false;
    UI.show('battle');
    MC.Draw.clear();
    MC.Hud.fit();
    const st = MC.Battle.start(stageId, ids, {
      banner: (t, k) => MC.Hud.banner(t, k),
      refresh: () => MC.Hud.refresh(),
      notes: () => MC.Hud.refresh(),
      float: (x, y, t, c, big) => MC.Draw.float(x, y, t, c, big),
      dmg: (x, y, n, crit, rel) => MC.Draw.dmg(x, y, n, crit, rel),
      skill: (a) => MC.Hud.cut(a),
      hurt: (a, d) => MC.Hud.hurt(a, d),
      heal: () => MC.Hud.heal(),
      measure: (m) => MC.Hud.banner('小節 ' + String(m).padStart(2, '0'), 'meas'),
      result: (r) => setTimeout(() => UI.result(r), r.win ? 1000 : 800),
    });
    MC.Hud.build(st);
    if (!MC.Save.get().howto) setTimeout(() => UI.howto(true), 300);
  };

  // ── 結果 ──
  UI.result = function (r) {
    const s = MC.STAGES[r.stageId];
    const list = MC.listOf(r.stageId);
    const next = list[list.indexOf(r.stageId) + 1];
    const mvp = MC.byId(r.mvp);
    const card = $('rsCard');
    if (r.win) {
      card.className = 'rs-card win';
      card.innerHTML = `
        <div class="rs-ttl">CLEAR!</div>
        ${stars(r.stars, true)}
        <div class="rs-mid">
          <img class="rs-mvp" src="img/chibi/${r.mvp}-win.webp" alt="">
          <div class="rs-info">
            <small>MVP</small><b>${esc(mvp.name)}</b>
            <p>${r.measure}小節でクリア（目標 ${r.par}小節）</p>
            <ul class="rs-st">
              <li class="on">クリア</li><li class="${r.hpRate > 0.5 ? 'on' : ''}">HP を半分より多く（${Math.round(r.hpRate * 100)}%）</li><li class="${r.measure <= r.par ? 'on' : ''}">${r.par}小節まで</li>
            </ul>
          </div>
        </div>
        <div class="rs-exp">${r.exp.map((e) => `<span><img src="${X2.faceSrc(e.id)}" alt=""><b>Lv.${e.to}</b>${e.to > e.from ? '<em>LvUP!</em>' : ''}</span>`).join('')}<small>経験値 +${s.exp}</small></div>
        ${r.over ? `<div class="rs-ov"><img src="${X2.asset('ui/lvup-64.webp')}" alt=""><p>${r.over.n ? `<b>レベルアップクリスタル +${r.over.n}</b>` : '<b>経験値をためました</b>'}<small>Lv 最大の子から ${fmt(r.over.exp)}・つぎのクリスタルまで ${fmt(r.over.rest)}</small></p></div>` : ''}
        ${r.xeva ? `<div class="rs-rw"><img src="${X2.asset('ui/xeva-64.webp')}" alt="">+${fmt(r.xeva)} XEVA${r.gem ? `<img src="${X2.asset('ui/gem-64.webp')}" alt="">+${r.gem}` : ''}${r.first ? '<small>はじめてのクリア</small>' : ''}</div>` : ''}
        ${(r.starRw || []).map((g) => `<div class="rs-srw">第${g.ch}章 ★${g.n} 達成！ ${rwHTML(g.items)}</div>`).join('')}
        ${r.autoNew ? '<div class="rs-srw auto">このクエストで AUTO が使えるようになりました</div>' : ''}
        ${r.evCoin ? (() => { const i = MC.eventOn() && X2.event.info(); return `<div class="rs-srw ev">${i ? `<img src="${esc(i.coinSrc)}" alt="">` : ''}${esc(i ? i.coin : 'イベントのコイン')} +${r.evCoin}</div>`; })() : ''}
        <div class="rs-btns">
          <button class="btn-sub" data-a="toStage">ステージ</button>
          <button class="btn-sub" data-a="retry">もう一度</button>
          ${next ? `<button class="btn-gold" data-a="next" data-id="${next}"><span>次へ</span></button>` : ''}
        </div>`;
    } else {
      card.className = 'rs-card lose';
      card.innerHTML = `
        <div class="rs-ttl">演奏失敗…</div>
        <img class="rs-mvp ko" src="img/chibi/${r.mvp}-ko.webp" alt="">
        <p class="rs-tip">ヒント：有利な属性の子を入れる・「つぎ攻撃!」の敵がいたら「防御」や「回復」の技を使う・DEFENDER や HEALER を入れる・Lv を上げてから挑む</p>
        <div class="rs-btns">
          <button class="btn-sub" data-a="toStage">ステージ</button>
          <button class="btn-gold" data-a="retry"><span>もう一度</span></button>
        </div>`;
    }
    $('result').classList.add('on');
    $('result').setAttribute('aria-hidden', 'false');
  };
  function closeResult() { $('result').classList.remove('on'); $('result').setAttribute('aria-hidden', 'true'); }
  function leaveBattle() { MC.Battle.stop(); closeResult(); closeSheet(); }

  // ── 押したもの ──
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-a]');
    if (!t || t.disabled || t.getAttribute('aria-disabled') === 'true') {
      if (t && t.classList.contains('lock')) UI.toast('前のステージをクリアすると開きます');
      return;
    }
    const a = t.dataset.a;
    MC.Sound.unlock();
    switch (a) {
      case 'exit': X2.exit(); break;
      case 'play': MC.Sound.tap(); UI.show('stage'); break;
      case 'howto': UI.howto(false); break;
      case 'chars': MC.Sound.tap(); UI.show('chars'); break;
      case 'chf': chF[t.dataset.g] = chF[t.dataset.g] === t.dataset.v ? '' : t.dataset.v; MC.Sound.tap(); drawChars(); break;
      case 'howtoIn': UI.howto(true); break;
      case 'back': MC.Sound.tap(); UI.show(cur === 'party' ? 'stage' : 'title'); break;
      case 'stageInfo': MC.Sound.tap(); UI.stageInfo(t.dataset.id, cur === 'party'); break;
      case 'stage':
        if (t.dataset.close) closeSheet();
        stageId = t.dataset.id;
        party = MC.Save.party();
        MC.Sound.tap();
        UI.show('party');
        break;
      case 'slot': { const id = party[+t.dataset.i]; if (id) UI.charSheet(id); else UI.toast('下の「所持キャラ」から選んでね'); break; }
      case 'pick':
        if (e.target.closest('.info')) { UI.charSheet(e.target.closest('.info').dataset.id); break; }
        pick(t.dataset.id);
        if (t.dataset.close) closeSheet();
        break;
      case 'info': e.stopPropagation(); UI.charSheet(t.dataset.id); break;
      case 'view': draft = null; MC.Sound.tap(); viewSheet(); break;
      case 'vw': draft[t.dataset.g] = t.dataset.v; MC.Sound.tap(); viewSheet(); break;
      case 'vwReset': draft = { sort: 'lv', el: '', role: '', type: '' }; MC.Sound.tap(); viewSheet(); break;
      case 'vwOk': MC.Save.get().view = { ...draft }; MC.Save.write(); draft = null; MC.Sound.tap(); closeSheet(); drawParty(); break;
      case 'mv': {
        const id = t.dataset.id, k = party.indexOf(id), j = k + Number(t.dataset.d);
        if (k < 0 || j < 0 || j >= party.length) break;
        party.splice(k, 1); party.splice(j, 0, id);
        drawParty(); UI.charSheet(id);
        break;
      }
      case 'go': MC.Sound.tap(); UI.startBattle(); break;
      case 'close': closeSheet(); break;
      case 'auto': { const st = MC.Battle.state(); if (st) MC.Battle.setAuto(!st.auto); break; }
      case 'menu': UI.menu(); break;
      case 'snd': MC.Save.get().snd = !MC.Save.get().snd; MC.Save.write(); if (cur === 'battle') UI.menu(); else drawSnd(); break;
      case 'bgm': MC.BGM.toggle(); if (cur === 'battle') UI.menu(); else drawSnd(); break;
      case 'retry': leaveBattle(); UI.startBattle(); break;
      case 'retire': closeSheet(); MC.Battle.retire(); break;
      case 'toStage': leaveBattle(); UI.show('stage'); break;
      case 'next': leaveBattle(); stageId = t.dataset.id; party = MC.Save.party(); UI.show('party'); break;
      default: break;
    }
  });
  // ★ 12-15 ご指定「長押しで性能や、スキルや技の詳細」：編成の一覧のカード・枠を長押し＝キャラの板（押すのは、いままでどおり入れる／外す）
  let lpT = 0, lpAt = null, lpSwallow = false;
  const lpStart = (e) => {
    const c = e.target.closest('.rc, .pc:not(.empty)');
    if (!c) return;
    const id = c.dataset.id || party[+c.dataset.i];
    if (!id) return;
    lpAt = { x: e.clientX, y: e.clientY };
    clearTimeout(lpT);
    lpT = setTimeout(() => { lpSwallow = true; lpAt = null; try { navigator.vibrate && navigator.vibrate(12); } catch (err) { /* なし */ } UI.charSheet(id); }, 450);
  };
  const lpStop = () => { clearTimeout(lpT); lpAt = null; };
  ['ptGrid', 'ptSlots'].forEach((k) => {
    const el = $(k);
    el.addEventListener('pointerdown', lpStart);
    el.addEventListener('pointerup', lpStop);
    el.addEventListener('pointercancel', lpStop);
    el.addEventListener('pointerleave', lpStop);
    el.addEventListener('pointermove', (e) => { if (lpAt && Math.hypot(e.clientX - lpAt.x, e.clientY - lpAt.y) > 10) lpStop(); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  document.addEventListener('click', (e) => { if (lpSwallow) { lpSwallow = false; e.stopPropagation(); e.preventDefault(); } }, true);   // 長押しのあとの「押した」は数えない
  // 板の外を押したら閉じる
  $('sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') closeSheet(); });
})(window.MC);

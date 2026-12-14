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
  UI.show = function (id) {
    document.querySelectorAll('.scr').forEach((s) => s.classList.toggle('on', s.id === id));
    cur = id;
    if (id === 'title') drawTitle();
    if (id === 'stage') drawStages();
    if (id === 'party') drawParty();
    if (MC.onScreen) MC.onScreen(id);
  };

  // ── 小さな部品 ──
  let toastT = 0;
  UI.toast = function (s) {
    const t = $('toast');
    t.textContent = s;
    t.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('on'), 2000);
  };
  const dias = (n) => `<span class="dias">${[0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  const stars = (n, big) => `<span class="stars${big ? ' big' : ''}">${[0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('')}</span>`;
  const elIc = (el) => `<img class="eic" src="img/icon/el-${el}.webp" alt="${MC.EL[el].en}">`;

  // ── 前画面 ──
  function drawTitle() {
    const own = MC.ownedChars();
    $('ttChibi').innerHTML = own.slice(0, 6).map((c, i) => `<img src="img/chibi/${c.id}-win.webp" alt="" style="--d:${(i * 0.37).toFixed(2)}s">`).join('');
  }

  // ── ステージ ──
  const rwText = (it) => [it.xeva ? `${fmt(it.xeva)} XEVA` : '', it.gem ? `💎${it.gem}` : ''].filter(Boolean).join('＋');
  const rwHTML = (it) => (it.xeva ? `<img src="${X2.asset('ui/xeva-64.webp')}" alt="">${fmt(it.xeva)}` : '') + (it.gem ? `<img src="${X2.asset('ui/gem-64.webp')}" alt="">${it.gem}` : '');
  function drawStages() {
    const S = MC.Save;
    const got = S.claimStarRw();   // 前に届いていたごほうび（12-15 より前の記録など）もここで受け取る
    if (got.length) setTimeout(() => UI.toast(`星のごほうびを受け取りました：${got.map((g) => rwText(g.items)).join('・')}`), 400);
    $('stList').innerHTML = MC.CHAPTERS.map((ch) => {
      const have = S.chStars(ch), max = ch.stages.length * 3;
      return `
      <div class="st-ch"><small>第${ch.id}章</small><b>${esc(ch.name)}</b><span class="st-sum">★ ${have} / ${max}</span></div>
      ${ch.rw ? `<div class="st-rw">${ch.rw.map((r) => {
        const done = !!S.get().starRw[`${ch.id}-${r.n}`];
        return `<span class="${done ? 'done' : have >= r.n ? 'on' : ''}"><i>★${r.n}</i>${rwHTML(r.items)}${done ? '<em>受け取りずみ</em>' : ''}</span>`;
      }).join('')}</div>` : ''}
      ${ch.stages.map((id) => {
        const s = MC.STAGES[id];
        const open = S.open(id);
        const foes = [...new Set(s.waves.flatMap((w) => w.enemies.map((e) => e[0])))];
        return `<button class="st-card${open ? '' : ' lock'}${s.waves.some((w) => w.boss) ? ' boss' : ''}" data-a="stage" data-id="${id}" ${open ? '' : 'aria-disabled="true"'}>
          <span class="st-no">${id}</span>
          <span class="st-mid"><b>${esc(s.name)}</b><small>推奨 Lv.${s.rec}・${s.waves.length > 1 ? s.waves.length + 'ウェーブ' : '1ウェーブ'}${s.waves.some((w) => w.boss) ? '・ボス' : ''}</small>
            <span class="st-cond">★3：${s.par}小節以内</span>
            <span class="st-foes">${foes.map((k) => `<img src="img/${MC.ENEMY[k].img}-n.webp" alt="">`).join('')}</span></span>
          <span class="st-r">${open ? stars(S.stars(id)) : '<em>🔒</em>'}</span>
        </button>`;
      }).join('')}`; }).join('') + `<p class="st-more">★1 クリア・★2 だれも倒れない・★3 目標の小節以内<br>はじめてクリアすると 💎${MC.FIRST_GEM}・章の星を集めるとごほうび</p>`;
  }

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
      return `<button class="pc" data-a="slot" data-i="${i}" style="--el:${MC.EL[c.el].col}">
        <img class="art" src="${X2.asset(`chara/${id}/banner-470.webp`)}" alt="">
        ${elIc(c.el)}<span class="lvb">${dias(MC.awk(id))}<b>Lv.${MC.Save.lv(id)}</b></span><span class="nm">${esc(c.name)}</span></button>`;
    }).join('');
    // 総合力・ヒント
    const pw = party.reduce((t, id) => t + MC.powerOf(MC.statsOf(id)), 0);
    $('ptPower').textContent = fmt(pw);
    const d = stageFoesEl(s);
    const good = MC.goodVs(d);
    $('ptHint').innerHTML = `${elIc(d)}<span><b style="color:${MC.EL[d].col}">${MC.EL[d].en}</b> の敵には ${good.map((g) => `<b style="color:${MC.EL[g].col}">${MC.EL[g].en}</b>`).join('・')} が有利！</span>`;
    // 持っている子
    const own = MC.ownedChars();
    $('ptGrid').innerHTML = own.length ? own.map((c) => {
      const k = party.indexOf(c.id);
      return `<button class="rc${k >= 0 ? ' in' : ''}" data-a="pick" data-id="${c.id}" style="--el:${MC.EL[c.el].col}">
        <img class="art" src="${X2.faceSrc(c.id)}" alt="">${elIc(c.el)}
        ${k >= 0 ? `<span class="no">${k + 1}</span>` : ''}
        <span class="lvb">${dias(MC.awk(c.id))}<b>Lv.${MC.Save.lv(c.id)}</b></span>
        <span class="info" data-a="info" data-id="${c.id}" aria-label="くわしく">i</span></button>`;
    }).join('') : '<p class="pt-none">まだキャラがいません。XEVARION II のガチャで仲間を迎えると、ここに並びます。</p>';
    $('ptGo').disabled = !party.length;
  }
  function pick(id) {
    const k = party.indexOf(id);
    if (k >= 0) party.splice(k, 1);
    else if (party.length < 4) party.push(id);
    else { UI.toast('編成は4人までです（外したい子を押してね）'); return; }
    MC.Sound.tap();
    drawParty();
  }

  // ── キャラの板 ──
  UI.charSheet = function (id, opts) {
    const o = opts || {};
    const c = MC.byId(id);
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
          <span class="cs-tags">${elIc(c.el)}<em>${MC.EL[c.el].en}</em><img src="img/icon/${R.icon}.webp" alt=""><em>${R.ja}</em><img src="img/icon/${T.icon}.webp" alt=""><em>${T.en}</em></span>
          <span class="cs-lv"><b>Lv.${lv}</b>${dias(MC.awk(id))}<small>凸 ${MC.awk(id)}（ステータス +${MC.awk(id) * 10}%）</small></span>
          ${lv < MC.LV_MAX ? `<span class="cs-exp"><i style="width:${(100 * exp / MC.expNeed(lv)).toFixed(0)}%"></i></span><small class="cs-expn">つぎの Lv まで ${MC.expNeed(lv) - exp}</small>` : ''}
        </div>
      </div>
      <div class="cs-stats">
        <span><small>HP</small><b>${live ? `${fmt(live.hp)}/` : ''}${fmt(s.hp)}</b></span><span><small>攻撃</small><b>${fmt(s.atk)}</b></span>
        <span><small>防御</small><b>${fmt(s.def)}</b></span><span><small>速さ</small><b>${s.spd}</b></span><span><small>会心</small><b>${s.crit}%</b></span>
      </div>
      <div class="cs-sk"><small>必殺技（ノーツ ${MC.needTotal(c)}つ）</small><span class="cs-nt">${MC.needList(c).map((k, j) => `<i class="n-${k}${!live || j - MC.needList(c).indexOf(k) < live.notes[k] ? ' on' : ''}"></i>`).join('')}</span>
        <b>${esc(c.skill.name)}</b><p>${esc(c.skill.text)}</p></div>
      <div class="cs-tc"><small>技（使うと、その色のノーツが全員に1つ入る）</small>
        ${c.techs.map((t) => { const K = MC.TECH[t.t]; return `<p><span class="tg n-${K.note}">${K.ja}</span><em>${t.ct ? `待ち${t.ct}` : 'いつでも'}</em>${esc(t.text)}</p>`; }).join('')}
        <p><span class="tg n-w">${MC.ATTACK.ja}</span><em>いつでも</em>${esc(MC.ATTACK.text)}</p></div>
      <div class="cs-tr"><small>特性</small>${c.traits.map((t) => `<p>・${esc(t.text)}</p>`).join('')}</div>
      <p class="cs-note">${esc(T.note)}${R.note ? '・' + esc(R.note) : ''}</p>
      ${o.battle ? '<div class="sh-btns"><button class="btn-sub" data-a="close">とじる</button></div>' : `
      <div class="sh-btns">
        ${k >= 0 ? `<div class="cs-mv"><button class="btn-sub" data-a="mv" data-id="${id}" data-d="-1" ${k === 0 ? 'disabled' : ''}>← 前へ</button>
          <button class="btn-sub warn" data-a="pick" data-id="${id}" data-close="1">外す</button>
          <button class="btn-sub" data-a="mv" data-id="${id}" data-d="1" ${k === party.length - 1 ? 'disabled' : ''}>後ろへ →</button></div>`
        : `<button class="btn-gold" data-a="pick" data-id="${id}" data-close="1" ${party.length >= 4 ? 'disabled' : ''}><span>編成に入れる</span></button>`}
        <button class="btn-sub" data-a="close">とじる</button>
      </div>`}`, o.battle);
  };

  // ── 板 ──
  let sheetPause = false;
  function openSheet(html, pause) {
    $('shBox').innerHTML = html;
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
        <div><b>1 はじく</b><p>技を選んだら、盤のどこかを押して、飛ばしたい向きと反対に引っぱり、はなします。キャラは壁・ブロック・敵ではね返りながらダメージを与えます。</p></div>
        <div><b>2 拍と小節</b><p>1回はじくと1拍。4拍で1小節です。小節の終わりに、敵の「あと○小節」が減り、0 になった敵が攻撃してきます。ボス戦は、ボスを倒せばザコが残っていてもクリアです。</p></div>
        <div><b>3 技とノーツ</b><p>はじく前に、かならず右下から技を1つ選びます（選ぶまではじけません）。<span class="tg n-r">赤</span><span class="tg n-b">青</span><span class="tg n-g">緑</span>の技を使うと、その色のノーツが全員に1つ入ります。使った技は、その子の番を何回か休みます（数字）。白い「攻撃」はいつでも使えますが、ノーツは出ません。</p></div>
        <div><b>4 必殺技</b><p>顔の下の、うすい色の印が必殺技に要るノーツです（1人 5〜6つ）。全部濃くなった子の番に、まん中の丸い「必殺技」を選んでからはじくと発動します。仲間の足りない色の技を選ぶのが作戦です。</p></div>
        <div><b>5 ブロックと仲間</b><p>音符のブロックを壊すたびに、その1回の威力が +5%（はじいた子に有利な属性のブロックは +8%・最大 +40%）。はじいた子が仲間にふれると「ハーモニー」で +10% です。</p></div>
        <div><b>6 属性と打ち方</b><p>打ち方は2つ。<b>STACCATO</b> は敵やブロックに当たるとはね返り、<b>LEGATO</b> は敵をつきぬけて進みます。${['flare', 'terra', 'tide'].map((e) => elIc(e)).join('→')} の順に有利（FLARE は TERRA に・TERRA は TIDE に・TIDE は FLARE に強い）。${elIc('nova')}NOVA と ${elIc('void')}VOID はおたがいに有利です。</p></div>
        <div><b>7 星</b><p>★1 クリア・★2 だれも倒れない・★3 目標の小節までにクリア。</p></div>
      </div>
      <div class="sh-btns"><button class="btn-gold" data-a="close"><span>わかった</span></button></div>`, pause);
    MC.Save.get().howto = true; MC.Save.write();
  };
  UI.menu = function () {
    const snd = MC.Save.get().snd;
    openSheet(`
      <h2 class="sh-ttl">メニュー</h2>
      <div class="mn">
        <button class="btn-gold" data-a="close"><span>つづける</span></button>
        <button class="btn-sub" data-a="howtoIn">あそび方</button>
        <button class="btn-sub" data-a="snd">効果音：${snd ? 'ON' : 'OFF'}</button>
        <button class="btn-sub" data-a="retry">はじめからやりなおす</button>
        <button class="btn-sub warn" data-a="retire">リタイア</button>
      </div>`, true);
  };

  // ── 戦い ──
  UI.startBattle = async function () {
    const ids = party.slice();
    if (!ids.length) return;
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
      measure: (m) => MC.Hud.banner('小節 ' + String(m).padStart(2, '0'), 'meas'),
      result: (r) => setTimeout(() => UI.result(r), r.win ? 1000 : 800),
    });
    MC.Hud.build(st);
    if (!MC.Save.get().howto) setTimeout(() => UI.howto(true), 300);
  };

  // ── 結果 ──
  UI.result = function (r) {
    const s = MC.STAGES[r.stageId];
    const list = MC.stageList();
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
              <li class="on">クリア</li><li class="${r.ko ? '' : 'on'}">だれも倒れない</li><li class="${r.measure <= r.par ? 'on' : ''}">${r.par}小節まで</li>
            </ul>
          </div>
        </div>
        <div class="rs-exp">${r.exp.map((e) => `<span><img src="${X2.faceSrc(e.id)}" alt=""><b>Lv.${e.to}</b>${e.to > e.from ? '<em>LvUP!</em>' : ''}</span>`).join('')}<small>経験値 +${s.exp}</small></div>
        ${r.xeva ? `<div class="rs-rw"><img src="${X2.asset('ui/xeva-64.webp')}" alt="">+${fmt(r.xeva)} XEVA${r.gem ? `<img src="${X2.asset('ui/gem-64.webp')}" alt="">+${r.gem}` : ''}${r.first ? '<small>はじめてのクリア</small>' : ''}</div>` : ''}
        ${(r.starRw || []).map((g) => `<div class="rs-srw">第${g.ch}章 ★${g.n} 達成！ ${rwHTML(g.items)}</div>`).join('')}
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
        <p class="rs-tip">ヒント：有利な属性の子を入れる・敵の攻撃の前に「防御」や「回復」の技を使う・Lv を上げてから挑む</p>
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
      case 'howtoIn': UI.howto(true); break;
      case 'back': MC.Sound.tap(); UI.show(cur === 'party' ? 'stage' : 'title'); break;
      case 'stage':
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
      case 'snd': MC.Save.get().snd = !MC.Save.get().snd; MC.Save.write(); UI.menu(); break;
      case 'retry': leaveBattle(); UI.startBattle(); break;
      case 'retire': closeSheet(); MC.Battle.retire(); break;
      case 'toStage': leaveBattle(); UI.show('stage'); break;
      case 'next': leaveBattle(); stageId = t.dataset.id; party = MC.Save.party(); UI.show('party'); break;
      default: break;
    }
  });
  // 板の外を押したら閉じる
  $('sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') closeSheet(); });
})(window.MC);

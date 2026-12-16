// MagiCadenza — 戦闘の画面（上の帯・みんなの HP と強化の札・顔のカードとノーツ・技と必殺技のボタン・盤の操作・字幕）
(function (MC) {
  'use strict';
  const H = MC.Hud = {};
  const $ = (id) => document.getElementById(id);
  const B = MC.Battle;
  let faces = [];
  let had = [];      // 前に表示したノーツ（新しく入ったものを光らせる）

  /** ★ 12-16 PC など横に広い画面（左に盤・右に操作）？ css の @media と同じ条件 */
  H.wide = () => window.matchMedia('(min-width: 900px) and (min-aspect-ratio: 5/4)').matches;
  /** 盤の枠を 360:600 で入るいちばん大きな大きさに */
  H.fit = function () {
    const box = $('btBoard'), fr = $('btFrame');
    const cw = box.clientWidth - 16, ch = box.clientHeight - 8;
    let w = Math.min(cw, ch * MC.W / MC.H);
    w = Math.max(200, Math.floor(w));
    fr.style.width = w + 'px';
    fr.style.height = Math.floor(w * MC.H / MC.W) + 'px';
    MC.Draw.resize();
  };

  H.build = function (st) {
    const wrap = $('btFaces');
    wrap.innerHTML = '';
    faces = st.allies.map((a) => {
      const el = document.createElement('div');
      el.className = MC.awk(a.id) >= 3 ? 'fc mx' : 'fc';   // ★ 12-17 ご指定「完凸で光るように」
      el.style.setProperty('--el', MC.EL[a.c.el].col);
      // 必殺技に要るノーツを、色だけうすく全部ならべる（入ると濃くなる）
      const slots = MC.needList(a.c).map((k) => `<i class="n-${k}"></i>`).join('');
      el.innerHTML = `<div class="ph"><img src="${X2.faceSrc(a.id)}" alt=""><img class="ei" src="img/icon/el-${a.c.el}.webp" alt="">${MC.awk(a.id) >= 3 ? '<i class="mxg" aria-hidden="true"></i>' : ''}</div>
        <div class="nts">${slots}</div><em class="dn"></em>`;
      el.addEventListener('click', () => MC.UI.charSheet(a.id, { battle: true }));
      wrap.appendChild(el);
      return el;
    });
    had = st.allies.map(() => null);
    for (let i = st.allies.length; i < 4; i++) {
      const el = document.createElement('div');
      el.className = 'fc empty';
      wrap.appendChild(el);
    }
    flicked = false;
    // ★ 12-15 ご指摘「1ターン目に、必殺技を打っていないのにカットインが出る」：前の戦いの show が残り、画面を出しなおすとアニメが最初から動いていた
    $('btCut').classList.remove('show');
    $('btBanner').classList.remove('show');
    lastHp = st.hp;
    H.refresh();
  };
  let lastHp = 0;
  const BUFF = {
    atk: (b) => [`攻撃 +${b.pct}%`, b.left === Infinity ? 'ずっと' : `あと${b.left}回`, 'atk'],
    def: (b) => [`防御 +${b.pct}%`, b.left === Infinity ? 'ずっと' : `あと${b.left}回`, 'def'],
    barrier: (b) => [`結界 ×${b.n}`, `敵 −${b.cut}%`, 'bar'],
    guard: (b) => [`盾 ×${b.n}`, '敵 −20%', 'grd'],
    lowhp: () => ['ピンチ', '攻撃↑', 'low'],
  };

  H.refresh = function () {
    const st = B.state();
    if (!st) return;
    $('btMeas').textContent = String(st.measure).padStart(2, '0');
    const beat = st.beat % MC.BEATS;
    [...$('btBeats').children].forEach((d, i) => d.classList.toggle('on', i === beat));
    $('btAuto').classList.toggle('on', st.auto);
    $('btAuto').classList.toggle('lock', !MC.Save.autoOk(st.stageId));   // ★ 12-16 自分で2回勝つまでは鍵
    st.allies.forEach((a, i) => {
      const el = faces[i];
      if (!el) return;
      el.classList.toggle('cur', st.cur === a && (st.phase === 'aim' || st.phase === 'move'));
      el.classList.toggle('dead', !a.alive);
      el.classList.toggle('ready', B.ultReady(a));
      // ノーツ：その子の必殺技に要る色ごとに、入れ物にある数だけ濃く（★ 12-16 ノーツはみんなで1つ）
      const seen = {};
      [...el.querySelectorAll('.nts i')].forEach((b) => {
        const k = b.className.match(/n-(\w)/)[1];
        seen[k] = (seen[k] || 0) + 1;
        const on = seen[k] <= st.pool[k];
        if (on && had[i] && seen[k] > had[i][k]) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
        b.classList.toggle('on', on);
      });
      had[i] = { ...st.pool };
    });
    // ★ 12-16 みんなのノーツの入れ物（色ごとに POOL_MAX）
    const pool = $('btPool');
    if (pool) {
      const v = MC.NOTE_ORDER.map((k) => st.pool[k]).join(',');
      if (pool.dataset.v !== v) {
        const old = (pool.dataset.v || '0,0,0').split(',').map(Number);
        pool.dataset.v = v;
        pool.innerHTML = '<i class="pl-t">NOTES</i>' + MC.NOTE_ORDER.map((k, j) => `<span class="pl n-${k}">${Array.from({ length: MC.POOL_MAX }, (_, n) => `<b class="${n < st.pool[k] ? 'on' : ''}${n >= old[j] && n < st.pool[k] ? ' pop' : ''}"></b>`).join('')}</span>`).join('');
      }
    }
    // ★ 12-15 みんなの HP（1つ）と、いま効いている強化（ご指摘「結界・バリア・バフの表示がない」）
    const hpr = Math.max(0, st.hp / st.maxHp);
    const bar = $('btHpBar');
    bar.style.width = (hpr * 100).toFixed(1) + '%';
    bar.classList.toggle('mid', hpr <= 0.5 && hpr > 0.25);
    bar.classList.toggle('low', hpr <= 0.25);
    $('btHpNum').textContent = `${Math.ceil(st.hp).toLocaleString('ja-JP')} / ${st.maxHp.toLocaleString('ja-JP')}`;
    MC.BGM.tension(st.phase !== 'end' && st.enemies.some((e) => e.alive && B.beatsLeft(e) <= 1));   // ★ 12-15「つぎ攻撃!」の敵がいると BGM の刻みが細かく
    const bf = B.buffs().map((b, i) => { const [t, s, k] = BUFF[b.k](b); return `<span class="bf bf-${k}" data-i="${i}"><b>${t}</b><small>${s}</small></span>`; }).join('');
    const bw = $('btBuffs');
    if (bw.dataset.v !== bf) { bw.dataset.v = bf; bw.innerHTML = bf; }
    // 右下：番の子の技（色つき3つ＋白い攻撃）と必殺技
    const a = st.cur;
    const aim = st.phase === 'aim';
    // 手引き：① 技をえらぶ → ② 引っぱって、はなす
    const manual = aim && !st.auto && !!a;
    const help = $('btHelp');
    const tip = manual && MC.Save.showHelp();   // ★ 12-16 手引きは、自分ではじいた戦いが2回になるまで
    if (tip && st.sel == null) { help.textContent = `① ${H.wide() ? '右' : '右下'}から技をえらぶ`; help.classList.add('on'); }
    else if (tip && !flicked) { help.textContent = '② 引っぱって、はなす'; help.classList.add('on'); }
    else help.classList.remove('on');
    $('btCmds').classList.toggle('pick', manual && st.sel == null);
    document.querySelectorAll('#btCmds .cmd').forEach((b) => {
      const k = b.dataset.k;
      if (!a) return;
      let K = MC.ATTACK, note = 'w', cd = 0;
      if (k !== 'atk') {
        const T = a.c.techs[+k];
        K = MC.TECH[T.t];
        note = K.note;
        cd = a.cds[+k];
      }
      b.className = `cmd p${k === 'atk' ? 3 : k} n-${note}`;
      const img = b.querySelector('img');
      const src = `img/icon/${K.icon}.webp`;
      if (img.getAttribute('src') !== src) img.setAttribute('src', src);
      b.querySelector('span').textContent = K.ja;
      b.querySelector('em').textContent = cd > 0 ? cd : '';
      b.classList.toggle('cool', cd > 0);
      b.classList.toggle('sel', aim && st.sel === (k === 'atk' ? 'atk' : +k));
      b.classList.toggle('off', !aim);
    });
    const sk = $('btSkill');
    if (a) {
      const need = MC.needTotal(a.c), have = B.noteCount(a);
      sk.style.setProperty('--p', (have / need * 360).toFixed(0) + 'deg');
      sk.style.setProperty('--el', MC.EL[a.c.el].col);
      $('btSkName').textContent = B.ultReady(a) ? '必殺技' : `ノーツ ${have}/${need}`;
      sk.classList.toggle('full', B.ultReady(a));
      sk.classList.toggle('ready', B.ultReady(a) && aim);
      sk.classList.toggle('sel', aim && st.sel === 'ult');
    }
  };

  H.banner = function (text, kind) {
    const b = $('btBanner');
    b.className = 'bt-banner ' + (kind || '');
    b.textContent = text;
    void b.offsetWidth;
    b.classList.add('show');
  };
  H.cut = function (a) {
    const c = $('btCut');
    c.querySelector('img').src = X2.asset(`chara/${a.id}/wide-800.webp`);   // ★ 12-15 ご指摘「カットインの絵の下が切れる」→ 横長の絵を帯いっぱいに
    c.querySelector('small').textContent = a.c.name + ' の必殺技';
    c.querySelector('b').textContent = a.c.skill.name;
    c.style.setProperty('--el', MC.EL[a.c.el].col);
    c.classList.remove('show');
    void c.offsetWidth;
    c.classList.add('show');
  };
  // カットインは終わったら外す（★ 残っていると、次に戦いの画面を出したときにまた流れる）
  document.addEventListener('animationend', (e) => {
    if (e.target.id === 'btCut' || e.target.id === 'btBanner') e.target.classList.remove('show');
  });
  /** 敵の攻撃・壁で HP が減った（a＝当たった子・壁は null） */
  H.hurt = function (a, d) {
    const st = B.state();
    if (!st) return;
    const el = a ? faces[st.allies.indexOf(a)] : null;
    if (el) {
      const dn = el.querySelector('.dn');
      dn.textContent = '-' + d;
      el.classList.remove('hit');
      void el.offsetWidth;
      el.classList.add('hit');
    }
    pulse('hit');
    H.refresh();
  };
  H.heal = function () { pulse('heal'); H.refresh(); };
  function pulse(k) {
    const w = $('btHp');
    w.classList.remove('hit', 'heal');
    void w.offsetWidth;
    w.classList.add(k);
  }
  H.help = (on) => $('btHelp').classList.toggle('on', !!on);

  // ── ★ 12-15 ご指定「長押しで性能や、スキルや技の詳細」：押しているあいだ小さな板を出す（はなすと消える） ──
  const LP_MS = 420;
  let tipEl = null;
  const escH = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function showTip(html, x, y) {
    if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'lp'; document.body.appendChild(tipEl); }
    tipEl.innerHTML = html;
    tipEl.classList.add('on');
    const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    const vw = innerWidth, vh = innerHeight;
    let left = Math.max(8, Math.min(vw - w - 8, x - w / 2));
    let top = y - h - 18;
    if (top < 8) top = Math.min(vh - h - 8, y + 24);
    tipEl.style.left = left + 'px';
    tipEl.style.top = top + 'px';
    try { navigator.vibrate && navigator.vibrate(12); } catch (e) { /* なし */ }
  }
  function hideTip() { if (tipEl) tipEl.classList.remove('on'); }
  H.hideTip = hideTip;
  const elB = (el) => `<span class="lp-el"><img src="img/icon/el-${el}.webp" alt="">${MC.EL[el].en}</span>`;
  function techTip(a, k) {
    if (k === 'atk') return `<b class="lp-t"><span class="tg n-w">${MC.ATTACK.ja}</span></b><p>${escH(MC.ATTACK.text)}</p><small>いつでも使える・ノーツは入らない</small>`;
    if (k === 'ult') {
      const need = MC.needTotal(a.c), have = B.noteCount(a);
      return `<b class="lp-t">必殺技　${escH(a.c.skill.name)}</b><p>${escH(a.c.skill.text)}</p><small>ノーツ ${have} / ${need}${B.ultReady(a) ? '・使えます' : `・あと ${need - have}つ`}</small>`;
    }
    const T = a.c.techs[+k], K = MC.TECH[T.t];
    const cd = a.cds[+k];
    return `<b class="lp-t"><span class="tg n-${K.note}">${K.ja}</span></b><p>${escH(T.text)}</p>
      <small>使うと ${MC.NOTE[K.note].ja}のノーツが ${MC.NOTE_GAIN}つ入る・${T.ct ? `${a.c.name}の番を ${T.ct}回 休む` : '休まない'}${cd > 0 ? `（あと ${cd}回）` : ''}</small>`;
  }
  function enemyTip(e) {
    const n = B.beatsLeft(e);
    return `<b class="lp-t">${escH(e.E.name)}${e.E.boss ? '<em>BOSS</em>' : ''}</b>
      <div class="lp-row">${elB(e.el)}<span>HP ${Math.max(0, Math.ceil(e.hp)).toLocaleString('ja-JP')} / ${e.maxHp.toLocaleString('ja-JP')}</span></div>
      <div class="lp-row"><span>攻撃 ${Math.round(e.atk * (1 + 0.15 * e.rage)).toLocaleString('ja-JP')}${e.rage ? `（↑×${e.rage}）` : ''}</span><span>${e.E.hit === 'all' ? '全員に攻撃' : '1人に攻撃'}</span></div>
      <p>${n <= 1 ? '次の1回のあとに攻撃してくる' : `あと ${n}回 はじくと攻撃してくる`}</p>${e.E.note ? `<small>${escH(e.E.note)}</small>` : ''}`;
  }
  function allyTip(a) {
    const R = MC.ROLE[a.c.role];
    return `<b class="lp-t">${escH(a.c.name)}</b>
      <div class="lp-row">${elB(a.c.el)}<span class="lp-el"><img src="img/icon/${R.icon}.webp" alt="">${R.en}</span><span>${MC.TYPE[a.c.type].en}</span></div>
      <div class="lp-row"><span>攻撃 ${a.s.atk.toLocaleString('ja-JP')}</span><span>防御 ${a.s.def.toLocaleString('ja-JP')}</span><span>速さ ${a.s.spd}</span></div>
      <small>${escH(R.pass)}</small>`;
  }
  /** 盤の上で、押したところにいる敵・仲間 */
  function hitAt(st, cx, cy) {
    const p = MC.Draw.toBoard(cx, cy);
    const e = st.enemies.find((o) => o.alive && Math.hypot(o.x - p.x, o.y - p.y) < o.r + 8);
    if (e) return { k: 'enemy', o: e };
    const a = st.allies.find((o) => (!st.mover || st.mover.a !== o) && Math.hypot(o.x - p.x, o.y - p.y) < o.r + 8);
    return a ? { k: 'ally', o: a } : null;
  }

  // ── 盤の操作：どこでも押して引っぱり、はなすと飛ぶ ──
  let drag = null;
  let flicked = false;   // 1回はじいたら「引っぱって、はなす」は出さない
  let lp = null;         // 長押しの待ち { id, x, y, t, fired, after }
  H.bindInput = function () {
    const box = $('btBoard');
    box.addEventListener('contextmenu', (e) => e.preventDefault());
    box.addEventListener('pointerdown', (e) => {
      const st = B.state();
      MC.Sound.unlock();
      if (!st || st.paused || drag || lp) return;
      // 敵・仲間の上を押した：長押しなら、その子のくわしい板
      const hit = hitAt(st, e.clientX, e.clientY);
      let after = null;
      if (hit) {
        lp = { id: e.pointerId, x: e.clientX, y: e.clientY, fired: false };
        lp.t = setTimeout(() => {
          if (!lp) return;
          lp.fired = true;
          if (drag) { drag = null; B.aimEnd(false); }
          const s2 = B.state();
          if (s2) showTip(hit.k === 'enemy' ? enemyTip(hit.o) : allyTip(hit.o), lp.x, lp.y);
        }, LP_MS);
        try { box.setPointerCapture(e.pointerId); } catch (err) { /* 古い端末 */ }
      }
      if (st.phase !== 'aim') return;
      if (st.auto) after = () => MC.UI.toast('AUTO 中です（上の「手動」で切りかえ）');
      else if (st.sel == null) {
        // 技を選ぶまではじけない：ボタンを光らせて知らせる
        after = () => {
          MC.UI.toast('先に、右下から技をえらんでね');
          const c = $('btCmds');
          c.classList.remove('nudge'); void c.offsetWidth; c.classList.add('nudge');
        };
      }
      if (after) { if (lp) lp.after = after; else after(); return; }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try { box.setPointerCapture(e.pointerId); } catch (err) { /* 古い端末 */ }
      B.aimStart();
      e.preventDefault();
    });
    const lpEnd = (e) => {
      if (!lp || e.pointerId !== lp.id) return false;
      clearTimeout(lp.t);
      const was = lp;
      lp = null;
      hideTip();
      if (!was.fired && was.after && e.type === 'pointerup') was.after();
      return was.fired;
    };
    box.addEventListener('pointermove', (e) => {
      if (lp && e.pointerId === lp.id && !lp.fired && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) { clearTimeout(lp.t); if (!drag) { lp = null; return; } lp = null; }
      if (!drag || e.pointerId !== drag.id) return;
      const dx = drag.x - e.clientX, dy = drag.y - e.clientY;
      const len = Math.hypot(dx, dy);
      const full = Math.max(110, Math.min(170, box.clientHeight * 0.26));
      const p = Math.min(1, len / full);
      drag.max = Math.max(drag.max || 0, p);
      // ★ 12-15 ご指定「ショットのキャンセル」：押したところの近くまでもどすと「はなすと、やめる」（技は選びなおせる）
      const back = p <= 0.12;
      if (len < 6) { B.aimMove(0, -1, 0, true); return; }
      B.aimMove(dx / len, dy / len, p, back);
    });
    const end = (e, ok) => {
      if (lpEnd(e)) return;
      if (!drag || e.pointerId !== drag.id) return;
      const was = drag.max || 0;
      drag = null;
      const st = B.state();
      const go = ok && st && st.aim && !st.aim.cancel && st.aim.p > 0.12;
      B.aimEnd(go);
      if (go) flicked = true;
      else if (ok && was > 0.2) MC.UI.toast('はじくのを、やめました（技を選びなおせます）');
    };
    box.addEventListener('pointerup', (e) => end(e, true));
    box.addEventListener('pointercancel', (e) => end(e, false));
    // ★ 12-15 技・必殺技のボタンを長押し：その技のくわしい説明（はなすと消える・選びはしない）
    let cmdLp = null, swallow = false;
    const cmds = $('btCmds');
    cmds.addEventListener('contextmenu', (e) => e.preventDefault());
    cmds.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-k]');
      const st = B.state();
      if (!b || !st || !st.cur) return;
      const r = b.getBoundingClientRect();
      cmdLp = { id: e.pointerId, x: e.clientX, y: e.clientY, t: setTimeout(() => {
        const s2 = B.state();
        if (!cmdLp || !s2 || !s2.cur) return;
        cmdLp.fired = true;
        swallow = true;
        showTip(techTip(s2.cur, b.dataset.k), r.left + r.width / 2, r.top);
      }, LP_MS) };
    });
    const cmdEnd = (e) => {
      if (!cmdLp || e.pointerId !== cmdLp.id) return;
      clearTimeout(cmdLp.t);
      if (cmdLp.fired) hideTip();
      cmdLp = null;
    };
    cmds.addEventListener('pointerup', cmdEnd);
    cmds.addEventListener('pointercancel', cmdEnd);
    cmds.addEventListener('pointerleave', cmdEnd);
    cmds.addEventListener('pointermove', (e) => { if (cmdLp && !cmdLp.fired && Math.hypot(e.clientX - cmdLp.x, e.clientY - cmdLp.y) > 12) { clearTimeout(cmdLp.t); cmdLp = null; } });
    // ★ 12-15 効果の札を長押し（または押す）：くわしい説明
    const BUFF_TXT = {
      atk: (b) => `全員の攻撃 +${b.pct}%（あと ${b.left === Infinity ? '∞' : b.left}回 はじくあいだ）`,
      def: (b) => `全員の防御 +${b.pct}%（${b.left === Infinity ? 'ずっと' : `あと ${b.left}回 はじくあいだ`}）`,
      barrier: (b) => `敵の攻撃を ${b.cut}% へらす。攻撃を受けるたびに1つ減る（のこり ${b.n}）`,
      guard: (b) => `DEFENDER の盾。1枚で敵の攻撃を 20% へらし、攻撃を受けると1枚減る（のこり ${b.n}枚・最大3枚）`,
      lowhp: () => 'HP が半分より少ないので、「ピンチで攻撃↑」の特性の子が強くなっている',
    };
    const bfw = $('btBuffs');
    const bfShow = (e) => {
      const c = e.target.closest('.bf');
      if (!c) return;
      const b = B.buffs()[+c.dataset.i];
      if (!b) return;
      const r = c.getBoundingClientRect();
      showTip(`<b class="lp-t">${c.querySelector('b').textContent}</b><p>${BUFF_TXT[b.k](b)}</p>`, r.left + r.width / 2, r.top);
    };
    bfw.addEventListener('pointerdown', bfShow);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((k) => bfw.addEventListener(k, hideTip));
    bfw.addEventListener('contextmenu', (e) => e.preventDefault());
    // 顔のカードを長押し＝押したのと同じ（キャラの板）
    // 技を選ぶ（はじく前だけ）
    cmds.addEventListener('click', (e) => {
      if (swallow) { swallow = false; return; }   // 長押しのあとの「押した」は選ばない
      const b = e.target.closest('[data-k]');
      if (!b) return;
      const st = B.state();
      if (!st || !st.cur) return;
      MC.Sound.unlock();
      const k = b.dataset.k;
      if (st.auto && st.phase === 'aim') { MC.UI.toast('AUTO 中は、技も自動で選びます'); return; }
      if (B.select(k)) return;
      if (st.phase !== 'aim') return;
      const a = st.cur;
      if (k === 'ult') MC.UI.toast(`必殺技には、ノーツがあと ${MC.needTotal(a.c) - B.noteCount(a)} つ いります`);
      else if (k !== 'atk') MC.UI.toast(`${MC.TECH[a.c.techs[+k]].ja}は、${a.c.name}の番をあと ${a.cds[+k]} 回 待つと使えます`);
    });
  };
})(window.MC);

// MagiCadenza — 戦闘の画面（上の帯・顔のカードとノーツ・技と必殺技のボタン・盤の操作・字幕）
(function (MC) {
  'use strict';
  const H = MC.Hud = {};
  const $ = (id) => document.getElementById(id);
  const B = MC.Battle;
  let faces = [];
  let had = [];      // 前に表示したノーツ（新しく入ったものを光らせる）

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
      el.className = 'fc';
      el.style.setProperty('--el', MC.EL[a.c.el].col);
      // 必殺技に要るノーツを、色だけうすく全部ならべる（入ると濃くなる）
      const slots = MC.needList(a.c).map((k) => `<i class="n-${k}"></i>`).join('');
      el.innerHTML = `<div class="ph"><img src="${X2.faceSrc(a.id)}" alt=""><img class="ei" src="img/icon/el-${a.c.el}.webp" alt=""></div>
        <div class="nts">${slots}</div><div class="hp"><b></b></div><em class="dn"></em>`;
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
    H.refresh();
  };

  H.refresh = function () {
    const st = B.state();
    if (!st) return;
    $('btMeas').textContent = String(st.measure).padStart(2, '0');
    const beat = st.beat % MC.BEATS;
    [...$('btBeats').children].forEach((d, i) => d.classList.toggle('on', i === beat));
    $('btAuto').classList.toggle('on', st.auto);
    st.allies.forEach((a, i) => {
      const el = faces[i];
      if (!el) return;
      el.classList.toggle('cur', st.cur === a && (st.phase === 'aim' || st.phase === 'move'));
      el.classList.toggle('dead', !a.alive);
      el.classList.toggle('ready', B.ultReady(a));
      el.querySelector('.hp b').style.width = (100 * a.hp / a.maxHp).toFixed(1) + '%';
      el.querySelector('.hp b').classList.toggle('low', a.hp < a.maxHp * 0.3);
      // ノーツ：色ごとに、持っている数だけ濃く（新しく入ったものははねる）
      const seen = {};
      [...el.querySelectorAll('.nts i')].forEach((b) => {
        const k = b.className.match(/n-(\w)/)[1];
        seen[k] = (seen[k] || 0) + 1;
        const on = seen[k] <= a.notes[k];
        if (on && had[i] && seen[k] > had[i][k]) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
        b.classList.toggle('on', on);
      });
      had[i] = { ...a.notes };
    });
    // 右下：番の子の技（色つき3つ＋白い攻撃）と必殺技
    const a = st.cur;
    const aim = st.phase === 'aim';
    // 手引き：① 技をえらぶ → ② 引っぱって、はなす
    const manual = aim && !st.auto && !!a;
    const help = $('btHelp');
    if (manual && st.sel == null) { help.textContent = '① 右下から技をえらぶ'; help.classList.add('on'); }
    else if (manual && !flicked) { help.textContent = '② 引っぱって、はなす'; help.classList.add('on'); }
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
  H.hurt = function (a, d) {
    const st = B.state();
    const i = st.allies.indexOf(a);
    const el = faces[i];
    if (!el) return;
    const dn = el.querySelector('.dn');
    dn.textContent = '-' + d;
    el.classList.remove('hit');
    void el.offsetWidth;
    el.classList.add('hit');
  };
  H.help = (on) => $('btHelp').classList.toggle('on', !!on);

  // ── 盤の操作：どこでも押して引っぱり、はなすと飛ぶ ──
  let drag = null;
  let flicked = false;   // 1回はじいたら「引っぱって、はなす」は出さない
  H.bindInput = function () {
    const box = $('btBoard');
    box.addEventListener('pointerdown', (e) => {
      const st = B.state();
      MC.Sound.unlock();
      if (!st || st.phase !== 'aim' || st.paused || drag) return;
      if (st.auto) { MC.UI.toast('AUTO 中です（上の「手動」で切りかえ）'); return; }
      if (st.sel == null) {
        // 技を選ぶまではじけない：ボタンを光らせて知らせる
        MC.UI.toast('先に、右下から技をえらんでね');
        const c = $('btCmds');
        c.classList.remove('nudge'); void c.offsetWidth; c.classList.add('nudge');
        return;
      }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try { box.setPointerCapture(e.pointerId); } catch (err) { /* 古い端末 */ }
      B.aimStart();
      e.preventDefault();
    });
    box.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = drag.x - e.clientX, dy = drag.y - e.clientY;
      const len = Math.hypot(dx, dy);
      const full = Math.max(110, Math.min(170, box.clientHeight * 0.26));
      if (len < 6) { B.aimMove(0, -1, 0); return; }
      B.aimMove(dx / len, dy / len, Math.min(1, len / full));
    });
    const end = (e, ok) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      const st = B.state();
      const go = ok && st && st.aim && st.aim.p > 0.12;
      B.aimEnd(go);
      if (go) flicked = true;
    };
    box.addEventListener('pointerup', (e) => end(e, true));
    box.addEventListener('pointercancel', (e) => end(e, false));
    // 技を選ぶ（はじく前だけ）
    $('btCmds').addEventListener('click', (e) => {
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

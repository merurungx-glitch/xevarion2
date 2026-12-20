// MagiBurst II — 戦いの画面（引っぱる操作・時間を進める・まわりの札）
//   Play.start(G) ／ Play.pause(bool) ／ Play.state() ／ Play.quit()
(function (MB) {
  'use strict';
  const Play = MB.Play = {};
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Number(n || 0).toLocaleString('ja-JP');
  const DT = 1 / 120;   // しくみの1コマ（いつも同じ長さ＝同じ向きなら同じ結果）
  let G = null, acc = 0, paused = false, aim = null, arm = false, over = 0, slow = 0, hitN = 0, hitD = 0, snap = false;

  Play.state = () => G;
  Play.pause = (on) => { paused = !!on; if (on) { aim = null; } };
  Play.quit = () => { G = null; aim = null; over = 0; };

  // ── はじまり ──
  Play.start = function (g, resumed) {
    G = g; acc = 0; paused = false; aim = null; arm = false; over = 0; slow = 0; hitN = hitD = 0;
    MB.Draw.clear();
    MB.Draw.enter(G);
    const st = MB.STAGES[G.st];
    $('battle').dataset.w = st.world;
    $('battle').style.setProperty('--bgi', `url("${new URL(MB.boardUrl(st), location.href).href}")`);   // PC の左右のあき
    $('btName').textContent = MB.fullName(G.st);
    $('btInfo').dataset.id = G.st;
    $('btWaves').innerHTML = st.waves.map(() => '<i></i>').join('');
    $('btTip').classList.remove('on');
    $('btCards').innerHTML = G.al.map((a, i) => `<button class="ac" data-a="ally" data-i="${i}" style="--el:${MB.EL[a.el].col};--lt:${MB.EL[a.el].lt}">
      <span class="ac-f"><img src="${MB.faceUrl(a.id)}" alt="${MB.byId(a.id).name}"><img class="el" src="img/icon/el-${a.el}.webp" alt=""></span>
      <span class="ac-n">${MB.byId(a.id).name.replace(':Christmas', '<i>Xmas</i>')}</span>
      <span class="ac-fb"><i></i><b></b></span><em class="ac-st"></em></button>`).join('');
    gauge(true);
    speedBtn();
    if (resumed) { banner('つづきから', '', 800); snap = true; music(); turnTo(); }
    refresh();
  };
  function music() {
    const st = MB.STAGES[G.st], boss = G.en.some((e) => e.boss && (MB.Engine.alive(e) || e.late)) && !G.en.some((e) => e.late);
    MB.BGM.play(st.world + (boss ? 'Boss' : 'B'));
  }

  // ── 大きさ ──
  Play.fit = function () {
    const box = $('btBoard'), w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    const k = Math.min(w / MB.BOARD.W, h / MB.BOARD.H);
    const cw = Math.floor(MB.BOARD.W * k), ch = Math.floor(MB.BOARD.H * k);
    $('btFrame').style.width = cw + 'px'; $('btFrame').style.height = ch + 'px';
    $('btFrame').style.setProperty('--k', k.toFixed(4));
    $('battle').style.setProperty('--bw', cw + 'px');
    MB.Draw.fit(cw, ch);
    if (G) MB.Draw.enter(G);
  };

  // ── まわりの札 ──
  let bnT = 0;
  function banner(big, small, ms, cls) {
    const b = $('btBanner');
    b.className = 'bt-banner ' + (cls || '');
    b.innerHTML = `<b>${big}</b>${small ? `<small>${small}</small>` : ''}`;
    void b.offsetWidth;
    b.classList.add('on');
    clearTimeout(bnT);
    bnT = setTimeout(() => b.classList.remove('on'), ms || 1000);
  }
  // ── 盤の上：ボスの HP（★ 12-18 ご指定「ボスのゲージは上に」）。小さな敵だけの WAVE は、のこりの数 ──
  let gk = '';
  function gauge(force) {
    const el = $('btBoss'), st = MB.STAGES[G.st], w = st.waves[G.wave], bs = G.en.map((e, i) => ({ e, i })).filter((x) => x.e.boss && !x.e.late);
    const key = G.wave + ':' + bs.map((x) => x.i).join('.');
    if (force || key !== gk) {
      gk = key;
      el.className = 'bt-boss n' + bs.length;
      el.innerHTML = bs.length ? bs.map(({ e, i }) => `<div class="bg" data-i="${i}" style="--el:${MB.EL[e.el].col}"><p><img src="img/icon/el-${e.el}.webp" alt="${MB.EL[e.el].en}"><b>${MB.ENEMY[e.k].name}</b><em></em><span></span></p><div class="bg-b"><u></u><i></i><s></s></div></div>`).join('')
        : `<div class="bg-m"><b>WAVE ${G.wave + 1}</b><small></small><span></span></div>`;
    }
    if (!bs.length) {
      const on = G.en.filter((e) => e.hp > 0 && !e.late).length, all = G.en.filter((e) => !e.late).length;
      el.querySelector('small').textContent = `のこり ${on}体`;
      el.querySelector('span').innerHTML = '<i class="on"></i>'.repeat(on) + '<i></i>'.repeat(all - on);
      return;
    }
    bs.forEach(({ e, i }) => {
      const q = el.querySelector(`[data-i="${i}"]`), r = Math.max(0, e.hp / e.max);
      q.querySelector('.bg-b i').style.transform = q.querySelector('.bg-b u').style.transform = `scaleX(${r.toFixed(4)})`;
      q.classList.toggle('half', r <= 0.5); q.classList.toggle('ko', e.hp <= 0); q.classList.toggle('grd', !!e.sh);   // ★ 12-21 直し：印の名前が板（.sh）と同じで、守りのあいだゲージが消えていた
     
      // 大わざ・終の一撃まで（ボスが2体・3体のときは短く書く）
      const d = e.hp > 0 ? e.at.filter((a) => a.k === 'end' || (a.k === 'doom' && a.c <= 3)).sort((a, b) => a.c - b.c)[0] : null, nb = bs.length;
      const m = q.querySelector('em'); m.className = d ? d.k : e.sh && e.hp > 0 ? 'grd' : ''; m.textContent = !d ? (e.sh && e.hp > 0 ? (nb > 1 ? '守' : '光の守り') : '') : (nb > 2 ? `${d.k === 'end' ? '終' : '大'} ${d.c}` : `${d.k === 'end' ? '終の一撃' : '大わざ'}${nb > 1 ? '' : 'まで'} ${d.c}`);
      q.querySelector('span').innerHTML = e.hp > 0 ? `${nb < 2 || (nb < 3 && !d) ? `<small>${fmt(e.hp)}</small>` : ''}<b>${Math.ceil(r * 100)}</b>%` : w.en[i].tw && bs.some((x) => x.e.hp > 0) ? 'もどる' : 'KO';
    });
  }
  let gd = false;   // ゲージを描き直す印（1コマに1回だけ）

  function refresh() {
    if (!G) return;
    gauge();
    const st = MB.STAGES[G.st];
    [...$('btWaves').children].forEach((x, i) => { x.className = i < G.wave ? 'done' : i === G.wave ? 'on' : ''; });
    $('btTurn').innerHTML = `<b>${G.turn}</b><small>ターン</small>`;
    $('btTurn').classList.toggle('late', !st.tut && G.turn > st.par);
    const r = Math.max(0, G.hp / G.hpMax);
    $('btHpBar').style.transform = `scaleX(${r.toFixed(4)})`;
    $('btHp').dataset.s = r <= 0.25 ? 'low' : r < 0.5 ? 'mid' : '';
    $('btHpNum').textContent = `${fmt(G.hp)} / ${fmt(G.hpMax)}`;
    const me = G.al[G.who], aiming = G.phase === 'aim';
    [...$('btCards').children].forEach((el, i) => {
      const a = G.al[i];
      el.classList.toggle('now', i === G.who);
      el.classList.toggle('ready', a.fb <= 0);
      el.querySelector('.ac-fb i').style.transform = `scaleX(${((a.fbM - a.fb) / a.fbM).toFixed(3)})`;
      el.querySelector('.ac-fb b').textContent = a.fb <= 0 ? 'FULL BURST' : `あと${a.fb}`;
      el.querySelector('.ac-st').textContent = a.bar > 0 ? `盾 ${fmt(a.bar)}` : a.chg > 0 ? '攻撃 1.5倍' : '';
    });
    const c = MB.byId(me.id), T = MB.TYPE[me.ty];
    $('btWho').innerHTML = `<b>${c.name.replace(':Christmas', '<i>Xmas</i>')}</b><span class="ty ${me.ty}">${T.en}</span><small>${arm ? `<em>${c.fb.n}</em>${MB.skText(c.fb, me.lv)}` : `時速 ${MB.kmh(MB.Engine.speedOf(G, G.who))}km・${T.text}`}</small>`;
    $('btWho').classList.toggle('arm', arm);
    const fb = $('btFb');
    fb.disabled = !aiming || me.fb > 0;
    fb.classList.toggle('ok', me.fb <= 0);
    fb.classList.toggle('arm', arm);
    fb.innerHTML = me.fb <= 0 ? (arm ? '<b>FULL BURST</b><small>はじくと発動・押すと取り消し</small>' : '<b>FULL BURST</b><small>押してから、はじく</small>') : `<b>FULL BURST</b><small>あと${me.fb}ターン</small>`;
  }
  Play.refresh = refresh;
  function combo() {
    const c = $('btCombo');
    if (!hitN) { c.classList.remove('on'); return; }
    c.innerHTML = `<b>${hitN}</b><small>HIT</small><em>${fmt(hitD)}</em>`;
    c.classList.add('on');
  }
  function cutIn(i) {
    const a = G.al[i], c = MB.byId(a.id), el = $('btCut');
    el.style.setProperty('--el', MB.EL[a.el].col);
    el.innerHTML = `<div class="ct-bg"></div><img src="${X2.asset(`chara/${a.id}/banner-940.webp`)}" alt=""><div class="ct-t"><small>FULL BURST</small><b>${c.fb.n}</b></div>`;
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    setTimeout(() => el.classList.remove('on'), 1050);
  }

  // ── 手引き（練習と、はじめて見るギミック）──
  const TIPS = {
    pull: ['はじく', '盤のどこかを押して、飛ばしたい向きと<br><b>反対に引っぱって、はなす</b>'],
    link: ['味方に当てる', '味方に当たると、その子の<b>LINK SKILL</b>が出る<br>味方を通って、敵へ当てよう'],
    fb: ['FULL BURST', '下の<b>「FULL BURST」を押してから</b>、はじく<br>黄色い<b>「弱」</b>に当てると 2倍'],
    warp: ['ワープ', 'ふれると、<b>べつのうず</b>から出てくる。ねらうと、出る先が光る<br>アンチワープの子は、そのまま進める'],
    grav: ['重力バリア', '紫の輪の中では<b>とてもおそくなる</b><br>アンチ重力バリアの子で飛びこもう'],
    dw: ['ダメージウォール', 'とげの壁に当たると、<b>HP がへる</b><br>その向きをさけるか、アンチの子で'],
    doom: ['大わざ', 'とげの星の印は<b>大わざ</b><br>数字が 0 になる前に、ボスをたおそう'],
  };
  function tip(k) {
    const g = MB.GIM[k] || MB.EXTRA[k], t = $('btTip'), x = TIPS[k] || (g && [g.n, g.text]);
    if (!x) return;
    t.innerHTML = `<b>${x[0]}</b><p>${x[1]}</p>${k === 'pull' ? '<i class="hand"></i>' : ''}`;
    // 敵と味方に重ならない高さ（上・まん中・下）に出す
    const at = [0.13, 0.36, 0.52, 0.68, 0.87].map((y) => ({ y, n: G.al.reduce((s, a, i) => s + (Math.abs(a.y / 960 - y) < 0.14 ? (i === G.who ? 5 : 2) : 0), 0) + G.en.reduce((s, e) => s + (MB.Engine.alive(e) && Math.abs(e.y / 960 - y) < 0.1 + e.r / 960 ? 2 : 0), 0) }));
    t.style.top = at.reduce((a, b) => (b.n < a.n ? b : a), at[2]).y * 100 + '%';
    t.classList.add('on');
    t.dataset.k = k;
  }
  function tipFor() {
    const w = MB.STAGES[G.st].waves[G.wave], seen = MB.Save.get().tips;
    if (w.tip) { tip(w.tip); return; }
    const gim = Object.keys(w.gim || {}).map((k) => ({ warps: 'warp', dw: 'dw', mines: 'mine', slow: 'slow', blocks: 'block' }[k])).filter(Boolean);
    if (w.en.some((e) => e.grav)) gim.push('grav');
    gim.push(...MB.extrasOf(w));
    if (w.en.some((e) => (e.at || MB.ENEMY[e.k].at).some((a) => a[0] === 'doom'))) gim.push('doom');
    const k = gim.find((q) => !seen[q]);
    if (k) { seen[k] = 1; MB.Save.write(); tip(k); }
  }
  const tipOff = () => $('btTip').classList.remove('on');

  function turnTo() {
    arm = false;
    hitN = hitD = 0;
    setTimeout(() => { if (G && G.phase === 'aim') combo(); }, 500);
    MB.Save.keep(G);
    refresh();
    if (!$('btTip').classList.contains('on')) tipFor();
  }

  // ── できごと ──
  function onEv(e) {
    const S = MB.Sound;
    MB.Draw.on(G, e);
    switch (e.t) {
      case 'wave':
        { const w = MB.STAGES[G.st].waves[G.wave], bl = G.en.filter((q) => q.boss && !q.late); banner(bl.length ? (w.b === w.bn && w.bn > 1 ? 'FINAL' : 'BOSS') : `WAVE ${e.n}`, bl.length ? bl.map((q) => MB.ENEMY[q.k].name).join('・') : `${e.n} / ${e.max}`, bl.length ? 1200 : 700, bl.length ? 'boss' : ''); S.wave(bl.length > 0); }
        music(); refresh(); break;
      case 'swap': refresh(); break;
      case 'join': if (e.boss) { banner('BOSS', G.en.filter((q) => q.boss).map((q) => MB.ENEMY[q.k].name).join('・'), 1200, 'boss'); S.wave(true); } else { banner('増援', 'あらたな敵が現れた', 800, 'join'); S.wave(false); } music(); refresh(); break;
      case 'turn': turnTo(); break;
      case 'cut': cutIn(e.i); S.cut(); break;
      case 'launch': S.launch(e.fb); tipOff(); break;
      case 'hit': hitN++; hitD += e.n; gd = true; combo(); S.hit(e.kind, e.weak); break;
      case 'ptick': case 'back': case 'call': case 'beat': case 'flee': gd = true; break;
      case 'break': gd = true; S.barrier(); break;
      case 'guardup': gd = true; break;
      case 'bubbly': S.heal(); break;
      case 'box': case 'orb': S.pick(); break;
      case 'tint': S.link(); break;
      case 'ko': gd = true; S.ko(e.boss); if (e.boss && !G.en.some(MB.Engine.alive)) slow = 0.9; break;
      case 'wall': case 'block': S.wall(); break;
      case 'link': S.link(); break;
      case 'heal': if (e.n > 0) S.heal(); refresh(); break;
      case 'barrier': S.barrier(); refresh(); break;
      case 'hurt': S.hurt(e.kind === 'doom' || e.kind === 'end' || e.kind === 'blow'); refresh(); $('btHp').classList.remove('bad'); void $('btHp').offsetWidth; $('btHp').classList.add('bad'); break;
      case 'beam': S.beam(); break;
      case 'eatk': if (e.k === 'laser' || e.k === 'cross') S.beam(); break;
      case 'warp': S.warp(); break;
      case 'mine': S.mine(); break;
      case 'pick': S.pick(); break;
      case 'fbup': S.pick(); refresh(); break;
      case 'fbready': S.ready(); refresh(); break;
      case 'shotend': refresh(); break;
      case 'win': MB.Sound.win(); banner('CLEAR!', '', 1600, 'clear'); over = 1.5; MB.Save.drop(); break;
      case 'lose': MB.Sound.lose(); over = 1.1; MB.Save.drop(); break;
      default: break;
    }
  }

  /** 画面の1コマ */
  Play.update = function (dt) {
    if (!G) return;
    if (!paused) {
      let k = MB.Save.get().fast ? 1.8 : 1;
      if (slow > 0) { slow -= dt; k = 0.35; }
      acc += Math.min(0.05, dt) * k;
      let n = 0;
      while (acc >= DT && n < 14) { MB.Engine.step(G, DT); acc -= DT; n++; }
      if (n >= 14) acc = 0;
      const list = G.ev;
      if (list.length) { G.ev = []; list.forEach(onEv); if (gd) { gd = false; gauge(); } }
      if (over > 0) { over -= dt; if (over <= 0) { over = 0; const g = G; MB.UI.result(g); return; } }
      MB.Draw.frame(G, dt, { aim: aim && aim.on ? aim : null, snap });
      snap = false;
    } else MB.Draw.frame(G, 0, { aim: null });
  };

  // ── 引っぱる ──
  const MIN = 22;   // これより短いと、はじかない（画面の px）
  function enemyAt(x, y) { let k = -1; G.en.forEach((e, i) => { if (MB.Engine.alive(e) && MB.Engine.sd(e, x, y) < 12) k = i; }); return k; }
  Play.bind = function () {
    const f = $('btFrame');
    f.addEventListener('pointerdown', (ev) => {
      if (!G || paused || ev.button > 0 || aim) return;
      ev.preventDefault();
      aim = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, a: 0, d: 0, on: false };
      try { f.setPointerCapture(ev.pointerId); } catch (e) { /* 古いブラウザ */ }
    });
    f.addEventListener('pointermove', (ev) => {
      if (!aim || ev.pointerId !== aim.id) return;
      const dx = aim.x0 - ev.clientX, dy = aim.y0 - ev.clientY, d = Math.hypot(dx, dy);
      const was = aim.on;
      aim.d = d; aim.on = d >= MIN && G && G.phase === 'aim';
      if (aim.on !== was) $('btTip').classList.toggle('dim', aim.on);
      if (d > 2) aim.a = Math.atan2(dy, dx);
      if (aim.on && !was) MB.Sound.pull();
    });
    const end = (ev, cancel) => {
      if (!aim || ev.pointerId !== aim.id) return;
      const q = aim; aim = null;
      $('btTip').classList.remove('dim');
      if (cancel || !G || paused) return;
      if (q.on && G.phase === 'aim') { hitN = hitD = 0; combo(); MB.Engine.shoot(G, q.a, arm); arm = false; tipOff(); refresh(); return; }
      if (q.d < 10) {
        if ($('btTip').classList.contains('on') && !MB.STAGES[G.st].tut) { tipOff(); return; }   // 説明は、盤を押しても消える
        const r = f.getBoundingClientRect(), k = MB.BOARD.W / r.width;
        const i = enemyAt((q.x0 - r.left) * k, (q.y0 - r.top) * k);
        if (i >= 0) MB.UI.enemySheet(G, i);
      }
    };
    f.addEventListener('pointerup', (ev) => end(ev, false));
    f.addEventListener('pointercancel', (ev) => end(ev, true));
    f.addEventListener('contextmenu', (ev) => ev.preventDefault());
  };
  Play.arm = function () {
    if (!G || G.phase !== 'aim' || G.al[G.who].fb > 0) return;
    arm = !arm;
    if (arm) MB.Sound.ready(); else MB.Sound.back();
    refresh();
  };
  /** いま、この子の番で、FULL BURST を使えるか（詳細の板のボタン） */
  Play.canFb = (i) => !!G && G.phase === 'aim' && i === G.who && G.al[i].fb <= 0;
  Play.isArmed = () => arm;
  function speedBtn() { const on = MB.Save.get().fast; $('btFast').classList.toggle('on', on); $('btFast').textContent = on ? '速い' : 'ふつう'; }
  Play.fast = function () { const s = MB.Save.get(); s.fast = !s.fast; MB.Save.write(); speedBtn(); MB.Sound.tap(); };
})(window.MB);

// MagiBurst II — 戦いの画面（引っぱる操作・時間を進める・まわりの札）
//   Play.start(G) ／ Play.pause(bool) ／ Play.state() ／ Play.quit()
//   ★ 2026-12-21 マルチプレイ（multi.js）：mp() が中身を返すあいだは、自分の番だけはじける・回が落ちつくたびに、はじいた人の端末の結果（settle）に合わせる
(function (MB) {
  'use strict';
  const Play = MB.Play = {};
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Number(n || 0).toLocaleString('ja-JP');
  const DT = 1 / 120;   // しくみの1コマ（いつも同じ長さ＝同じ向きなら同じ結果）
  let G = null, acc = 0, paused = false, aim = null, arm = false, over = 0, slow = 0, hitN = 0, hitD = 0, snap = false, open = 0;

  const mp = () => (MB.Multi && MB.Multi.run ? MB.Multi : null);   // マルチプレイのときだけ
  const canAim = () => !!G && G.phase === 'aim' && (!mp() || mp().mine());

  Play.state = () => G;
  Play.pause = (on) => { paused = !!on; if (on) { aim = null; } };
  Play.quit = () => { G = null; aim = null; over = 0; opened(); };

  // ── はじまり ──
  Play.start = function (g, resumed) {
    G = g; sk0 = ''; acc = 0; paused = false; aim = null; arm = false; over = 0; slow = 0; hitN = hitD = 0;
    MB.Draw.clear();
    MB.Draw.enter(G);
    const st = MB.STAGES[G.st];
    $('battle').dataset.w = st.world;
    $('battle').style.setProperty('--bgi', `url("${new URL(MB.boardUrl(st), location.href).href}")`);   // PC の左右のあき
    $('btName').textContent = MB.fullName(G.st);
    $('btInfo').dataset.id = G.st;
    $('btWaves').innerHTML = st.waves.map(() => '<i></i>').join('');
    $('btTip').classList.remove('on');
    const m = mp();
    $('battle').classList.toggle('mp', !!m);
    $('battle').classList.remove('my'); $('btTm').style.opacity = 0;
    $('btCards').innerHTML = G.al.map((a, i) => `<button class="ac" data-a="ally" data-i="${i}" style="--el:${MB.EL[a.el].col};--lt:${MB.EL[a.el].lt}">
      <span class="ac-f"><img src="${MB.faceUrl(a.id)}" alt="${MB.byId(a.id).name}"><img class="el" src="img/icon/el-${a.el}.webp" alt=""></span>
      <span class="ac-n${MB.byId(a.id).name.length === 3 ? ' l3' : ''}">${MB.byId(a.id).name.replace(':Christmas', '<i>Xmas</i>')}</span>
      <span class="ac-fb"><i></i><b></b></span><em class="ac-st"></em>${m ? m.tag(i) : ''}</button>`).join('');
    gauge(true);
    speedBtn();
    if (resumed) { banner(m ? '戦いにもどりました' : 'つづきから', '', 800); snap = true; music(); turnTo(); } else opening(st);
    refresh();
  };
  /** ★ 2026-12-22 ご提案「クエスト開始時に、クエスト名と全画面で表示される演出」：ボスの絵とクエスト名を画面いっぱいに（押すと、とばせる）。そのあいだ、戦いは始まらない */
  const OPEN = 2.3;
  /** ★ 2026-12-22 ご報告「始まりの演出の絵が荒い」：盤のコマ用（560px）を画面いっぱいにのばしていた → 大きい絵（1254px の -l）を重ねる（読めるまでは下の 560px）。編成の画面で先に読んでおく */
  const warm = {};
  MB.warmOpen = (id) => { const st = MB.STAGES[id]; return Promise.all(!st ? [] : MB.bossesOf(st).map((k) => { const p = MB.ENEMY[k].pic; if (!warm[p]) { warm[p] = new Image(); warm[p].src = `img/boss/${p}-l.webp`; } return warm[p].decode().catch(() => { delete warm[p]; }); })); };
  function opening(st) {
    const el = $('btOpen'), ks = MB.bossesOf(st), W = MB.WORLDS[st.world], un = W.unit(st.no);
    el.style.setProperty('--el', MB.EL[st.el].col); el.style.setProperty('--lt', MB.EL[st.el].lt);
    el.dataset.n = ks.length;
    el.innerHTML = `<div class="op-b">${ks.length ? ks.map((k) => `<i data-p="${MB.ENEMY[k].pic}" style="background-image:url('img/boss/${MB.ENEMY[k].pic}-l.webp'),url('img/boss/${MB.ENEMY[k].pic}.webp')"></i>`).join('') : `<i style="background-image:url('${MB.boardUrl(st)}')"></i>`}</div><div class="op-v"></div>
      <div class="op-t">${W.lv ? `<strong class="op-lv">${W.lv}</strong>` : ''}<small>${W.n}<u></u>${un}</small><b>${st.title}</b><span class="op-l"></span><p><img src="img/icon/el-${st.el}.webp" alt="">${st.tut ? '練習' : `推奨 Lv.${st.rec}`}<u></u>${st.waves.length} WAVE</p><em>QUEST START</em></div>`;
    el.classList.remove('off'); void el.offsetWidth; el.classList.add('on');
    open = OPEN;
    MB.Sound.wave(true);
  }
  function opened() { open = 0; const el = $('btOpen'); if (!el.classList.contains('on')) return; el.classList.remove('on'); el.classList.add('off'); setTimeout(() => { if (!el.classList.contains('on')) { el.classList.remove('off'); el.innerHTML = ''; } }, 380); }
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
  Play.banner = (...a) => banner(...a);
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
      const BIG = { end: ['終の一撃', '終'], doom: ['大わざ', '大'], crush: ['クラッシュ', '割'], judge: ['判決', '判'], blaze: ['業火', '炎'], flood: ['大波', '波'] };
      const d = e.hp > 0 ? e.at.filter((a) => a.k === 'end' || (BIG[a.k] && a.c <= 3)).sort((a, b) => a.c - b.c)[0] : null, nb = bs.length;
      const m = q.querySelector('em'); m.className = d ? d.k : e.sh && e.hp > 0 ? 'grd' : ''; m.textContent = !d ? (e.sh && e.hp > 0 ? (nb > 1 ? '守' : '光の守り') : '') : (nb > 2 ? `${BIG[d.k][1]} ${d.c}` : `${BIG[d.k][0]}${nb > 1 ? '' : 'まで'} ${d.c}`);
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
    // ★ 2026-12-21 ご報告「左下の名前や詳細が、下のキャラにかかる」：1行ずつの決まった高さ（長いぶんは … ）に。くわしくはカードを押す
    const m = mp(), mine = !m || m.mine();
    $('btWho').innerHTML = !mine ? m.who(c) : arm ? `<p class="fbn">${c.fb.n}</p><small>${MB.skText(c.fb, me.lv, me.sk)}</small>` : `<p><b>${c.name.replace(':Christmas', '<i>Xmas</i>')}</b><span class="ty ${me.ty}">${T.en}</span></p><small>時速 ${MB.kmh(MB.Engine.speedOf(G, G.who))}km・${MB.ROLE[c.role].en}</small>`;
    side(me, c, T);
    $('btWho').classList.toggle('arm', arm);
    const fb = $('btFb');
    fb.disabled = !aiming || me.fb > 0 || !mine;
    fb.classList.toggle('ok', me.fb <= 0 && mine);
    fb.classList.toggle('arm', arm);
    $('battle').classList.toggle('arm', arm);   // ★ 2026-12-22 オンのあいだは、盤のわくも金色に光る
    fb.setAttribute('aria-pressed', arm);
    fb.innerHTML = `<span class="fb-t"><b>FULL BURST</b><small>${me.fb > 0 ? `あと${me.fb}ターン` : arm ? 'はじくと発動' : '押すと ON'}<kbd>Space</kbd></small></span>${me.fb > 0 ? '' : `<i class="fb-s"><u></u><em>${arm ? 'ON' : 'OFF'}</em></i>`}`;
  }
  /** ★ 2026-12-21 ご指定「PC は左にフィールド、右にステータスとコマンド」：右の板＝いまの子のくわしいこと（横長の画面だけ見える） */
  let sk0 = '';
  function side(me, c, T) {
    const k = `${G.who}:${me.id}:${arm}`;
    if (k === sk0) return;
    sk0 = k;
    const el = MB.EL[me.el], R = MB.ROLE[c.role], W = MB.WORLDS[MB.STAGES[G.st].world], one = (cls, h, x, s, pw) => { const q = s.el == null ? null : MB.linkEl(me.id, s); return `<div class="sd ${cls}"><small>${h}${q ? `<i style="background:${q.col}">${q.t}</i>` : ''}</small><b>${s.n}</b>${pw ? `<p class="pw">威力 ${MB.powText(s, me.atk, pw)}</p>` : ''}<p>${MB.skText(s, me.lv, me.sk)}</p></div>`; };
    const sm = MB.skMul(me.sk || 1), lp = W.link * sm * MB.linkUp(me.id);
    $('btSide').style.setProperty('--el', el.col);
    $('btSide').innerHTML = `<div class="sd-h"><img src="${X2.asset(`chara/${me.id}/banner-470.webp`)}" alt=""><div><b>${c.name.replace(':Christmas', '<i>Xmas</i>')}</b><p><span class="ty ${me.ty}">${T.en}</span>${MB.roleTag(me.id)}</p><small>Lv.${me.lv}　攻撃 ${fmt(me.atk)}</small><small>${T.text}</small></div></div>
      ${one('fb' + (arm ? ' on' : ''), `FULL BURST（${c.fb.turn}ターン）`, '', c.fb, c.fb.pw && sm)}${one('ln', 'LINK SKILL', '', c.link, c.link.pw && lp)}${one('ln', 'SUB LINK', '', c.sub, c.sub.pw && lp)}
      <div class="sd-ab">${c.ab.map((q) => `<span class="${MB.AB[q].k}">${MB.AB[q].n}</span>`).join('')}</div>`;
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
    // ★ 2026-12-21 ご報告「FB の絵が出ないことがある」：その場で読みこむと、1秒の演出に間にあわない → はじめに読んで開いておいた絵を、そのまま置く（まだなら小さい絵・顔）
    el.innerHTML = `<div class="ct-bg"></div><div class="ct-t"><small>FULL BURST</small><b>${c.fb.n}</b></div>`;
    const im = MB.img(MB.cutUrl(a.id)) || MB.img(MB.cutUrl(a.id, 470)) || MB.img(MB.faceUrl(a.id)).cloneNode();
    im.alt = ''; el.insertBefore(im, el.lastChild);
    if (!MB.img(MB.cutUrl(a.id))) MB.preload([MB.cutUrl(a.id)]);
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    setTimeout(() => el.classList.remove('on'), 1050);
  }

  // ── 手引き（練習と、はじめて見るギミック）──
  const TIPS = {
    pull: ['はじく', '盤のどこかを押して、飛ばしたい向きと<br><b>反対に引っぱって、はなす</b>'],
    link: ['味方に当てる', '味方に当たると、その子の<b>LINK SKILL</b>が出る<br>味方を通って、敵へ当てよう'],
    fb: ['FULL BURST', '光っている<b>ボールか「FULL BURST」を押して ON</b> にしてから、はじく<br>黄色い<b>「弱」</b>に当てると 2倍'],
    warp: ['ワープ', 'ふれると、<b>べつのうず</b>から出てくる。ねらうと、出る先が光る<br>アンチワープの子は、そのまま進める'],
    grav: ['重力バリア', '紫の輪の中では<b>とてもおそくなる</b><br>アンチ重力バリアの子で飛びこもう'],
    dw: ['ダメージウォール', 'とげの壁に1回当たるごとに、<b>HP が {p}% へる</b><br>その向きをさけるか、アンチの子で'],
    flip: ['ウォールチェンジ', '当たった子に<b>壁の色</b>がつき、そのあと<b>壁の色が変わる</b><br>赤＝じかに当てる力 1.5倍<br>青＝LINK SKILL 3倍'],
    doom: ['大わざ', 'とげの星の印は<b>大わざ</b><br>数字が 0 になる前に、ボスをたおそう'],
  };
  function tip(k) {
    const g = MB.GIM[k] || MB.EXTRA[k], t = $('btTip'), x = TIPS[k] || (g && [g.n, g.text]);
    if (!x) return;
    t.innerHTML = `<b>${x[0]}</b><p>${x[1].replace('{p}', MB.dwPct(MB.STAGES[G.st]))}</p>${k === 'pull' ? '<i class="hand"></i>' : k === 'flip' ? MB.flipPic() : ''}`;
    // 敵と味方に重ならない高さ（上・まん中・下）に出す
    const at = [0.13, 0.36, 0.52, 0.68, 0.87].map((y) => ({ y, n: G.al.reduce((s, a, i) => s + (Math.abs(a.y / 960 - y) < 0.14 ? (i === G.who ? 5 : 2) : 0), 0) + G.en.reduce((s, e) => s + (MB.Engine.alive(e) && Math.abs(e.y / 960 - y) < 0.1 + e.r / 960 ? 2 : 0), 0) }));
    const h = t.offsetHeight / Math.max(1, $('btFrame').clientHeight) / 2 + 0.015;   // わくからはみ出さない（絵つきの説明は高い）
    t.style.top = Math.max(h, Math.min(1 - h, at.reduce((a, b) => (b.n < a.n ? b : a), at[2]).y)) * 100 + '%';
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
    ['crush', 'fbd', 'judge', 'blaze', 'flood'].forEach((q) => { if (w.en.some((e) => (e.at || MB.ENEMY[e.k].at).some((a) => a[0] === q))) gim.push(q); });
    const k = ['blaze', 'flood', 'scale', 'chain', 'only', 'order', 'flip', 'cb', ...gim].find((q) => gim.includes(q) && !seen[q]);   // 考え方が変わるしかけを先に
    if (k) { seen[k] = 1; MB.Save.write(); tip(k); }
  }
  const tipOff = () => $('btTip').classList.remove('on');

  function turnTo() {
    arm = false;
    hitN = hitD = 0;
    setTimeout(() => { if (G && G.phase === 'aim') combo(); }, 500);
    const m = mp();
    if (m) { if (swap(m.settle(G))) return; } else MB.Save.keep(G);
    refresh();
    if (m) m.turn(G);
    if (!$('btTip').classList.contains('on')) tipFor();
  }

  /** マルチプレイ：はじいた人の端末の結果（g）に入れかえる → 勝ち負けまで進んだら true（ちがいがなければ、何もしない） */
  function swap(g, jump) {
    if (!g || g === G) return false;
    G = g; snap = true; sk0 = ''; arm = false;
    if (jump) { hitN = hitD = 0; combo(); MB.Draw.clear(); MB.Draw.enter(G); music(); }
    gauge(true); refresh();
    if (G.phase === 'win' || G.phase === 'lose') { fin(); return true; }
    return false;
  }
  Play.swap = (g) => { if (!swap(g, true)) turnTo(); };
  /** はじく（自分・ほかの人） */
  Play.fire = function (a, fb) { hitN = hitD = 0; combo(); MB.Engine.shoot(G, a, fb); arm = false; tipOff(); refresh(); };
  /** はじかないで1ターン（マルチプレイの時間切れ） */
  Play.pass = function () { hitN = hitD = 0; combo(); aim = null; arm = false; MB.Engine.pass(G); tipOff(); refresh(); };
  /** 勝ち・負け */
  function fin() {
    const m = mp();
    if (m) { if (swap(m.settle(G))) return; if (G.phase === 'aim') { turnTo(); return; } m.end(G); } else MB.Save.drop();
    if (G.phase === 'win') { MB.Sound.win(); banner('CLEAR!', '', 1600, 'clear'); over = 1.5; } else { MB.Sound.lose(); over = 1.1; }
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
      case 'pass': if (mp()) mp().passed(e.i); break;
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
      case 'wheal': {   // ★ 2026-12-22 ご指摘「回復の演出が速すぎて分かりづらい」：WAVE CLEAR の札と、ゲージの上の数字で、1秒あまり見せる
        gd = true; S.heal(); refresh();
        banner('WAVE CLEAR', e.v > 0 ? `HP <b>+${fmt(e.v)}</b> 回復（満タンの ${+(G.wh * 100).toFixed(1)}%）` : 'HP は満タン', 1250, 'heal');
        const h = $('btHp'), t = h.querySelector('.hp-up'); if (t) t.remove();
        if (e.v > 0) { h.classList.remove('up'); void h.offsetWidth; h.classList.add('up'); h.insertAdjacentHTML('beforeend', `<em class="hp-up">+${fmt(e.v)}</em>`); setTimeout(() => { h.classList.remove('up'); const q = h.querySelector('.hp-up'); if (q) q.remove(); }, 1700); }
        break;
      }
      case 'cb': case 'chain': S.pick(); break;
      case 'weigh': S.wall(); break;
      case 'open': S.ready(); break;
      case 'refl': gd = true; S.ko(true); break;
      case 'fbdown': S.barrier(); refresh(); break;
      case 'heal': if (e.n > 0) S.heal(); refresh(); break;
      case 'barrier': S.barrier(); refresh(); break;
      case 'hurt': S.hurt(['doom', 'end', 'blow', 'crush', 'judge', 'blaze', 'flood'].includes(e.kind)); refresh(); $('btHp').classList.remove('bad'); void $('btHp').offsetWidth; $('btHp').classList.add('bad'); break;
      case 'beam': S.beam(); break;
      case 'eatk': if (e.k === 'laser' || e.k === 'cross') S.beam(); else if (e.k === 'blaze' || e.k === 'flood') S[e.k](); break;
      case 'warp': S.warp(); break;
      case 'mine': S.mine(); break;
      case 'pick': S.pick(); break;
      case 'fbup': S.pick(); refresh(); break;
      case 'fbready': S.ready(); refresh(); break;
      case 'shotend': refresh(); break;
      case 'win': case 'lose': fin(); break;
      default: break;
    }
  }

  /** 画面の1コマ */
  Play.update = function (dt) {
    if (!G) return;
    const m = mp();
    if (m) { m.tick(G); if (!G) return; }
    if (open > 0) { open -= dt; if (open <= 0) opened(); if (!paused || open > 0) { MB.Draw.frame(G, dt, { aim: null }); return; } }
    if (!paused) {
      let k = (m ? m.fast() : MB.Save.get().fast) ? 1.8 : 1;   // マルチプレイの速さは、みんなで1つ
      if (slow > 0) { slow -= dt; k = 0.35; }
      acc += Math.min(0.05, dt) * k;
      let n = 0;
      while (acc >= DT && n < 14) { MB.Engine.step(G, DT); acc -= DT; n++; }
      if (n >= 14) acc = 0;
      const list = G.ev;
      if (list.length) { G.ev = []; list.forEach(onEv); if (gd) { gd = false; gauge(); } }
      if (over > 0) { over -= dt; if (over <= 0) { over = 0; const g = G; MB.UI.result(g); return; } }
      MB.Draw.frame(G, dt, { aim: aim && aim.on ? aim : m ? m.ghost(G, dt) : null, snap, arm: canAim() ? arm : null });
      snap = false;
    } else MB.Draw.frame(G, 0, { aim: null, arm: canAim() ? arm : null });
  };

  // ── 引っぱる ──
  const MIN = 22;   // これより短いと、はじかない（画面の px）
  function enemyAt(x, y) { let k = -1; G.en.forEach((e, i) => { if (MB.Engine.alive(e) && MB.Engine.sd(e, x, y) < 12) k = i; }); return k; }
  /** いまの番の子（FB がたまっている）か、足もとの札を押したか */
  const onMe = (x, y) => { const a = G.al[G.who]; return canAim() && a.fb <= 0 && Math.hypot(a.x - x, a.y - y) < MB.BOARD.BR + 14; };
  Play.bind = function () {
    const f = $('btFrame');
    $('btOpen').addEventListener('pointerdown', (ev) => { ev.preventDefault(); if (open > 0 && open < OPEN - 0.35) opened(); });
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
      aim.d = d; aim.on = d >= MIN && canAim();
      if (aim.on !== was) $('btTip').classList.toggle('dim', aim.on);
      if (d > 2) aim.a = Math.atan2(dy, dx);
      if (aim.on && !was) MB.Sound.pull();
      if (mp() && canAim()) mp().aimOut(aim.on ? aim : null, arm);
    });
    const end = (ev, cancel) => {
      if (!aim || ev.pointerId !== aim.id) return;
      const q = aim; aim = null;
      $('btTip').classList.remove('dim');
      if (cancel || !G || paused) return;
      if (q.on && canAim()) { if (mp()) mp().shoot(G, q.a, arm); else Play.fire(q.a, arm); return; }
      if (q.d < 10) {
        if ($('btTip').classList.contains('on') && !MB.STAGES[G.st].tut) { tipOff(); return; }   // 説明は、盤を押しても消える
        const r = f.getBoundingClientRect(), k = MB.BOARD.W / r.width;
        const px = (q.x0 - r.left) * k, py = (q.y0 - r.top) * k, i = enemyAt(px, py);
        if (onMe(px, py)) Play.arm();
        else if (i >= 0) MB.UI.enemySheet(G, i);
      }
    };
    f.addEventListener('pointerup', (ev) => end(ev, false));
    f.addEventListener('pointercancel', (ev) => end(ev, true));
    f.addEventListener('contextmenu', (ev) => ev.preventDefault());
  };
  Play.arm = function () {
    if (!canAim() || G.al[G.who].fb > 0) return;
    arm = !arm;
    if (arm) MB.Sound.ready(); else MB.Sound.back();
    refresh();
  };
  /** いま、この子の番で、FULL BURST を使えるか（詳細の板のボタン） */
  Play.canFb = (i) => canAim() && i === G.who && G.al[i].fb <= 0;
  Play.isArmed = () => arm;
  function speedBtn() { const on = mp() ? mp().fast() : MB.Save.get().fast; $('btFast').classList.toggle('on', on); $('btFast').textContent = on ? '速い' : 'ふつう'; }
  Play.speedBtn = speedBtn;
  Play.fast = function () { if (mp()) { mp().setFast(); MB.Sound.tap(); return; } const s = MB.Save.get(); s.fast = !s.fast; MB.Save.write(); speedBtn(); MB.Sound.tap(); };
})(window.MB);

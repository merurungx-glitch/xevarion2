// MagiBurst II — マルチプレイ（★ 2026-12-21 ご指定「マルチプレイの追加」・2〜4人・それぞれの端末から）
// ・部屋：XEVARION II の部屋の部品（X2.rooms＝src/core/rooms.js・rooms/burst/<4桁>）。人数の上限は routes.js の roomMax
// ・遊び方：4体の編成をみんなで分ける（2人＝2体ずつ／3人＝部屋をつくった人が2体／4人＝1体ずつ）。順番にはじく・HP はみんなで1つ
// ・しくみ：戦い（engine.js）は、同じ状態から同じ向きにはじけば同じ結果になる → 送るのは「だれが・どの向きに・FULL BURST か」だけ。
//     端末のちがいで計算がほんの少しずれても困らないように、はじく人の端末が先に最後まで計算して、その結果（g）もいっしょに送る。
//     ★ 2026-12-21 ご指定「HP・止まる位置・打つ方向・撃退の状況など、すべて同期」：計算は機種によらない式（engine.js の DMath）・速さ（ふつう／速い）もみんなで1つ（state/fast）。
//     みんなの端末は、同じ動きを見せてから、回の終わりに g と見くらべて、ちがえば g に合わせる（settle）。おくれた端末・入り直した端末は、g から始める
// ・部屋の中（state）：q＝クエスト・pk/<uid>＝えらんだ子 { c:[{ id, lv, awk, sk }], v }・run＝いまの戦い { id, v, st, al:[{ u, id, lv, awk, sk }], names }・fast＝速さ
//     last＝いちばん新しいショット { r＝run の id, n＝何回目か, u, i, a, f, p＝時間切れ, g }・aim＝ねらいの線（相手の画面にうすく出す）・em/<uid>＝スタンプ
// ・★ 2026-12-21 ご指定「60秒以内に打たないときは、1ターン使ったことにして、敵のこうげきを受けて次の人へ」：p＝true のショット（Eng.pass）。
//     その人の端末が動いていないときは、8秒おくれて、のこりの人の端末がかわりに送る。通信が切れた人・出た人の番は、のこりの人がかわりにはじく
(function (MB) {
  'use strict';
  const UI = MB.UI, Eng = MB.Engine, Play = MB.Play, $ = (id) => document.getElementById(id);
  const { esc, fmt, elIc, gimTag, GI, awkL, mxC, MXG } = UI.parts;
  const RM = () => window.X2.rooms;
  const VER = `${Eng.VER}.3`;            // しくみの版（ちがう版の人とは始められない）。.2＝2026-12-26 ダメージウォールの重さ・.3＝2026-12-28 はさまり方と敵の置き場所
  const SHARE = { 1: [2], 2: [2, 2], 3: [2, 1, 1], 4: [1, 1, 1, 1] };   // 人数ごとの、1人の受け持ち（部屋をつくった人が先頭）
  const COL = ['#3b9dff', '#ff5f86', '#1fae6e', '#f0930f'];
  const STAMP = ['よろしく！', 'ナイス！', 'ありがとう', 'まかせて！', 'ごめんね', 'おつかれさま'];
  const LIMIT = 60, WARN = 20, GRACE = 8, OFF = 5000, XM = 1.5, KEY = 'x2a.burst.room';
  const M = MB.Multi = { run: null, room: null, code: '', uid: '', n: 0, diff: 0 };
  let q = [], auth = null, phase = '', t0 = 0, ctl = '', conn = true, picks = [], hand = false, lastQ = '', offAt = {}, seen = {}, cache = {}, typing = '', busy = false, went = false;

  // ── 部屋の中のこと ──
  const S = () => (M.room && M.room.state) || {};
  const P = () => (M.room && M.room.players) || {};
  const host = () => (M.room && M.room.meta && M.room.meta.host) || '';
  const isHost = () => !!M.uid && host() === M.uid;
  const arr = (x) => (Array.isArray(x) ? x : Object.values(x || {})).filter(Boolean);
  /** 部屋にいる人（部屋をつくった人が先頭・あとは席の順） */
  const seats = () => Object.keys(P()).sort((a, b) => (b === host()) - (a === host()) || (P()[a].slot | 0) - (P()[b].slot | 0));
  const isOn = (u) => { const p = P()[u]; return !!p && (p.online !== false || (offAt[u] && Date.now() - offAt[u] < OFF)); };
  const live = () => seats().filter(isOn);
  const colOf = (u) => COL[Math.max(0, (M.run && M.run.seats ? M.run.seats : seats()).indexOf(u)) % 4];
  const nameOf = (u) => (P()[u] && P()[u].name) || (M.run && M.run.names && M.run.names[u]) || 'プレイヤー';
  const pkOf = (u) => arr(((S().pk || {})[u] || {}).c).filter((m) => MB.byId(m.id));
  const stage = () => (MB.STAGES[S().q] ? S().q : 'garden-1');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(Number(v)) || a));
  const clean = (m) => ({ u: String(m.u), id: m.id, lv: clamp(m.lv, 1, 100), awk: clamp(m.awk, 0, 3), sk: clamp(m.sk, 1, 5) });
  const say = (s) => UI.toast(s);
  const ERR = { nofound: 'その番号の部屋が見つかりません', started: 'その部屋は、もう出発しています', full: 'その部屋は満員です（4人まで）', auth: 'サインインすると遊べます', code: '部屋の番号がとれませんでした。もう一度ためしてください', denied: '部屋に入れませんでした', net: '通信できませんでした' };

  // ── 入る・出る ──
  const keepCode = (c) => { try { if (c) localStorage.setItem(KEY, JSON.stringify({ c, u: M.uid, at: Date.now() })); else localStorage.removeItem(KEY); } catch (e) { /* いっぱい */ } };
  function oldRoom() { try { const r = JSON.parse(localStorage.getItem(KEY) || 'null'); return r && r.u === ((X2.me() || {}).uid || '') && Date.now() - r.at < 3 * 3600e3 ? r.c : ''; } catch (e) { return ''; } }
  function ready() {
    if (navigator.onLine === false) { say('マルチプレイはインターネットが必要です'); return false; }
    if (MB.ownedChars().length < 2) { say('キャラが2人いると遊べます'); return false; }
    M.uid = (X2.me() || {}).uid || '';
    if (!M.uid) { say(ERR.auth); return false; }
    return true;
  }
  async function create() {
    if (busy || !ready()) return;
    busy = true;
    const r = await RM().create({ app: 'burst', gen: 1 }).catch(() => ({ error: 'net' }));
    busy = false;
    if (!r || r.error) { say(ERR[r && r.error] || ERR.net); return; }
    const l = [...MB.LIST.garden, ...MB.LIST.hourai].filter((id) => !MB.STAGES[id].tut && MB.Save.open(id));
    const st = l.filter((id) => !MB.Save.stars(id))[0] || l[l.length - 1] || 'garden-1';
    try { await RM().set('state', { q: st }); } catch (e) { say(ERR.net); RM().leave().catch(() => {}); return; }
    attach(r.code);
  }
  async function join(code) {
    if (busy || !ready()) return;
    busy = true;
    const r = await RM().join(code).catch(() => ({ error: 'net' }));
    busy = false;
    if (!r || r.error) { if (r && r.error === 'nofound' && oldRoom() === code) { keepCode(''); M.draw(); } keypad(ERR[r && r.error] || ERR.net); return; }
    UI.closeSheet();
    attach(code);
  }
  function attach(code) {
    M.code = code; M.room = null; M.run = null; M.diff = 0; phase = ''; q = []; auth = null; hand = false; lastQ = ''; offAt = {}; cache = {}; seen = {}; went = false; conn = true;
    M.since = RM().now();
    keepCode(code);
    MB.Sound.ok();
    UI.show('multi');
    RM().watch('', onRoom);
    RM().watchConnected((on) => { conn = !!on; if (M.run) Play.refresh(); });
  }
  /** 部屋から手を放して、入口へ */
  function out(msg) {
    keepCode('');
    const battle = M.run && phase === 'play';
    M.room = null; M.code = ''; cache = {};
    if (battle || !M.run) { M.run = null; Play.quit(); UI.closeSheet(); if (battle || UI.cur() === 'multi') UI.show('multi'); }
    if (msg) say(msg);
  }
  async function leave() {
    UI.closeSheet();
    const on = !!M.code;
    keepCode(''); M.run = null; phase = ''; M.room = null; M.code = ''; cache = {};
    Play.quit(); UI.closeResult(); UI.show('multi');
    if (on) await RM().leave().catch(() => {});
  }

  // ── 部屋が変わった ──
  function onRoom(room) {
    if (room === undefined || !M.code) return;   // 読めなかった（通信が切れた）→ そのまま待つ
    if (!room || !room.players || !room.players[M.uid]) { RM().forget().catch(() => {}); out(room ? '部屋から出ました' : '部屋がなくなりました'); return; }
    M.room = room;
    Object.keys(P()).forEach((u) => { if (P()[u].online === false) offAt[u] = offAt[u] || Date.now(); else delete offAt[u]; });
    const run = S().run, st = room.meta.status;
    if (run && st !== 'lobby' && (!M.run || M.run.id !== run.id) && went !== run.id) { begin(run); return; }
    if (M.run && phase === 'play') {
      if (!run || run.id !== M.run.id || st === 'lobby') { const l = q[q.length - 1] || auth; if (!l || !/"phase":"(win|lose)"/.test(l.g)) { M.run = null; phase = ''; Play.quit(); UI.closeSheet(); UI.show('multi'); say('部屋にもどりました'); } } else take(S().last);
    }
    if (M.run) Play.speedBtn();
    emotes();
    if (UI.cur() === 'multi') M.draw();
  }

  // ── 戦い ──
  async function begin(run) {
    went = run.id;
    if (run.v !== VER) { say('アプリの版がちがう人がいるので、始められません。アプリを開き直してください'); return; }
    const last = S().last, back = last && last.r === run.id ? last : null, G = back ? Eng.load(back.g) : null;
    if (G && (G.phase === 'win' || G.phase === 'lose')) { M.draw(); return; }   // もう終わった戦い
    M.run = { ...run, al: arr(run.al).map(clean), seats: arr(run.seats) };
    M.n = back ? back.n : 0; q = []; auth = back ? { ...back, done: true } : null; phase = 'play'; t0 = performance.now(); ctl = '';
    await UI.go(G || Eng.create(run.st, M.run.al, { mx: clamp(run.mx, 0, 99) }), !!back);
    t0 = performance.now();
  }
  /** ほかの人のショットを受け取る */
  function take(l) {
    if (!l || !M.run || l.r !== M.run.id) return;
    if (l.n > M.n) { if (!q.length || q[q.length - 1].n < l.n) q.push({ ...l }); } else if (l.n === M.n && auth && l.u !== auth.u) auth = { ...l };   // 同じ回に2人がはじいた：先に届いたほうに合わせる
  }
  /** はじく前に、最後まで計算しておく（同じしくみなので、これから見える動きと同じ） */
  M.sim = function (G, a, f, p) {
    const g = Eng.clone(G);
    if (p) Eng.pass(g); else Eng.shoot(g, a, f);
    for (let i = 0; i < 120 * 90 && !['aim', 'win', 'lose'].includes(g.phase); i++) { Eng.step(g, 1 / 120); if (g.ev.length > 400) g.ev.length = 0; }
    return Eng.save(g);
  };
  M.shoot = function (G, a, f) {
    if (G.phase !== 'aim' || !M.mine()) return;
    a = Math.round(a * 1e6) / 1e6; f = !!f && G.al[G.who].fb <= 0;
    const shot = { r: M.run.id, n: M.n + 1, u: M.uid, i: G.who, a, f, g: M.sim(G, a, f) };
    put1(shot);
    send(shot, 0);
  };
  /** 時間切れ：1ターン使ったことにする（u＝その番の人） */
  function pass(G) {
    const shot = { r: M.run.id, n: M.n + 1, u: M.uid, i: G.who, a: 0, f: false, p: true, g: M.sim(G, 0, false, true) };
    UI.closeSheet();
    put1(shot);
    send(shot, 0);
  }
  /** 自分の端末で、その回を始める */
  function put1(shot) {
    M.n = shot.n; auth = { ...shot }; mark(false);
    if (shot.p) Play.pass(); else Play.fire(shot.a, shot.f);
  }
  M.passed = (i) => { Play.banner('時間切れ', `${esc(nameOf(M.run.al[i].u))} の番は休み`, 1100, 'boss'); MB.Sound.ng(); };
  function send(shot, k) {
    RM().txn('state/last', (c) => (c && c.r === shot.r && c.n >= shot.n ? undefined : shot)).then((r) => { if (r && !r.committed && r.value) take(r.value); })
      .catch(() => { if (k < 6 && M.run && M.run.id === shot.r) setTimeout(() => send(shot, k + 1), 1500); else if (M.run) say('ショットを送れませんでした。通信を確かめてください'); });
  }
  /** 回の終わり：はじいた人の端末の結果に合わせる（同じなら、そのまま） */
  M.settle = function (G) {
    if (!auth || auth.done || auth.n !== M.n) return G;
    auth.done = true;
    const g = Eng.load(auth.g);
    g.t = G.t;   // 時計は見た目だけ
    if (Eng.save(g) === Eng.save(G)) return G;
    M.diff++;
    return g;
  };
  /** いま、はじく人 */
  function pilot(G) {
    const own = M.run.al[G.who].u;
    if (isOn(own)) return own;
    const l = live().filter((u) => u !== own);
    return l.length ? l[G.who % l.length] : own;
  }
  M.mine = () => { const G = Play.state(); return !!G && conn && !q.length && pilot(G) === M.uid; };
  M.turn = function (G) {
    t0 = performance.now(); ctl = pilot(G);
    if (!q.length) call(G);
  };
  /** 自分の番のあいだ、盤を金色のわくで光らせる */
  const mark = (on) => { $('battle').classList.toggle('my', on); if (!on) $('btTm').style.opacity = 0; };
  function call(G) {
    // ★ 2026-12-21 ご指定「カットインを入れてわかりやすく」：だれの番かを、その人の色の帯・キャラとアイコン（角の丸い四角）で
    const own = M.run.al[G.who].u, u = pilot(G), me = u === M.uid, c = MB.byId(G.al[G.who].id), b = $('btBanner');
    mark(me);
    Play.banner(me ? 'あなたの番' : `${esc(nameOf(u))} の番`, own === u ? esc(c.name) : `${esc(nameOf(own))} さんのかわりに ${esc(c.name)}`, me ? 1300 : 900, me ? 'turn mine' : 'turn');
    b.style.setProperty('--u', colOf(u));
    b.insertAdjacentHTML('afterbegin', `<span class="tf"><img src="${MB.faceUrl(c.id)}" alt=""><img src="${esc(X2.faceSrc((P()[u] || {}).face))}" alt=""></span>`);
    if (!me) return;
    try { navigator.vibrate && navigator.vibrate(18); } catch (e) { /* なし */ }
  }
  /** 毎コマ：届いたショットを出す・時間を見る */
  M.tick = function (G) {
    let msg = conn ? '' : '通信が切れています。つなぎ直しています…', hot = !conn;
    if (G.phase === 'aim' && phase === 'play') {
      if (auth && !auth.done && auth.n === M.n) { const g = M.settle(G); if (g !== G) { Play.swap(g); return; } }
      if (q.length) {
        const shot = q[q.length - 1], pre = q[q.length - 2];
        q = [];
        if (shot.n > M.n + 1) {   // おくれている：1つ前（なければ、そのショットのあと）まで飛ばす
          const j = pre && pre.n === shot.n - 1 ? pre : shot;
          M.n = j.n; auth = { ...j, done: true };
          if (j !== shot) q = [shot];
          Play.swap(Eng.load(j.g));
          return;
        }
        put1(shot);
        return;
      }
      const c = pilot(G);
      if (c !== ctl) { ctl = c; t0 = performance.now(); Play.refresh(); call(G); }
      const left = LIMIT - (performance.now() - t0) / 1000, tm = $('btTm');
      tm.style.opacity = 1; tm.style.transform = `scaleX(${Math.max(0, left / LIMIT).toFixed(3)})`; tm.classList.toggle('hot', left <= WARN);
      if (conn && left <= WARN) { msg = c === M.uid ? `あと ${Math.max(0, Math.ceil(left))}秒・すぎると、このターンは休み` : `${nameOf(c)} さん　あと ${Math.max(0, Math.ceil(left))}秒`; hot = true; }
      const rest = live().filter((u) => u !== c);
      if (conn && (c === M.uid ? left <= 0 : left <= -GRACE && rest[G.who % rest.length] === M.uid)) { pass(G); msg = ''; }
    }
    const el = $('btMp');
    if (el.textContent !== msg) { el.textContent = msg; el.classList.toggle('on', !!msg); el.classList.toggle('hot', hot); }
  };

  // 速さ：だれかが変えると、みんな変わる
  M.fast = () => !!S().fast;
  M.setFast = () => { const v = !S().fast; RM().set('state/fast', v).catch(() => {}); };

  // ねらいの線を送る・見る
  let aimT = 0, aimV = null, ga = 0, gn = -1;
  M.aimOut = function (aim) {
    aimV = { n: M.n, u: M.uid, a: aim ? Math.round(aim.a * 1000) / 1000 : 0, d: aim ? Math.round(Math.min(200, aim.d)) : 0 };
    if (!aimT) aimT = setTimeout(() => { aimT = 0; if (M.run && aimV.n === M.n) RM().set('state/aim', aimV).catch(() => {}); }, 150);
  };
  M.ghost = function (G, dt) {
    const v = S().aim;
    if (!v || G.phase !== 'aim' || v.n !== M.n || v.u !== pilot(G) || v.u === M.uid || !(v.d > 0)) { gn = -1; return null; }
    if (gn !== v.n) { gn = v.n; ga = v.a; }
    ga += Math.atan2(Math.sin(v.a - ga), Math.cos(v.a - ga)) * Math.min(1, dt * 12);
    return { a: ga, d: v.d, on: true };
  };

  // 戦いの画面の札
  M.tag = (i) => { const u = M.run.al[i].u; return `<em class="ac-u" style="--u:${colOf(u)}">${u === M.uid ? 'あなた' : esc(nameOf(u))}</em><em class="ac-e" data-u="${esc(u)}"></em>`; };
  M.who = function (c) {
    const G = Play.state(), u = pilot(G), nm = esc(c.name.replace(':Christmas', ' Xmas'));
    return `<img class="mu-f1" src="${esc(X2.faceSrc((P()[u] || {}).face))}" alt=""><p><b>${esc(nameOf(u))}</b><span class="mu-t" style="--u:${colOf(u)}">の番</span></p><small>${!conn ? 'つなぎ直しています…' : G.phase === 'aim' ? `${nm} をねらい中` : `${nm} のショット`}</small>`;
  };
  M.stampSheet = function () { const p = $('btEmP'); if (!p.innerHTML) p.innerHTML = STAMP.map((s, i) => `<button data-a="mStamp" data-i="${i}">${s}</button>`).join(''); p.classList.toggle('on'); };
  let emT = 0;
  function stamp(i) {
    $('btEmP').classList.remove('on');
    if (Date.now() - emT < 1200) return;
    emT = Date.now();
    MB.Sound.tap();
    RM().set(`state/em/${M.uid}`, { k: i, at: RM().now() }).catch(() => {});
  }
  function emotes() {
    Object.entries(S().em || {}).forEach(([u, e]) => {
      if (!e || seen[u] === e.at) return;
      const first = seen[u] === undefined && e.at < M.since;
      seen[u] = e.at;
      if (first || !STAMP[e.k]) return;
      const el = [...document.querySelectorAll(UI.cur() === 'battle' ? '#btCards .ac-e' : '#multi .mm-e')].find((x) => x.dataset.u === u);
      if (!el) return;
      el.textContent = STAMP[e.k]; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
      if (u !== M.uid) MB.Sound.pick();
    });
  }

  M.menu = function () {
    MB.Sound.tap();
    UI.sheet(`<h2 class="sh-t">マルチプレイ　部屋 ${M.code}</h2><div class="mn"><button class="bt1" data-a="close">つづける</button><div class="mn-r"><button class="bt2" data-a="stInfo" data-id="${M.run.st}">クエスト情報</button><button class="bt2" data-a="howto">遊び方</button></div>
      <div class="mn-r"><button class="bt2" data-a="bgm">BGM <b id="mnBgm">${MB.BGM.on() ? 'ON' : 'OFF'}</b></button><button class="bt2" data-a="snd">効果音 <b id="mnSnd">${MB.Save.get().snd ? 'ON' : 'OFF'}</b></button></div>
      ${isHost() ? '<button class="bt2" data-a="mStop">みんなで部屋へもどる</button>' : ''}<button class="bt3" data-a="mLeave">部屋を出る</button>
      <p>戦いは止まりません（ほかの人が待っています）。部屋を出ると、あなたの子は、のこった人がかわりにはじきます</p></div>`);
  };

  // ── 結果 ──
  M.end = function () { phase = 'end'; mark(false); $('btMp').classList.remove('on'); $('btEmP').classList.remove('on'); if (isHost()) RM().finish().catch(() => {}); };
  const mineIdx = () => M.run.al.map((m, i) => (m.u === M.uid ? i : -1)).filter((i) => i >= 0);
  /** 自分の子に経験値 1.5倍。まだ開いていないクエストは、経験値だけ */
  M.reward = function (G, h, f) {
    const ids = mineIdx().map((i) => G.al[i].id);
    M.help = !MB.Save.open(G.st);
    return M.help ? MB.Save.help(G.st, ids, XM) : MB.Save.win(G.st, { h, f }, G.turn, ids, XM);
  };
  M.resultHTML = function (G, r, tot) {
    const my = mineIdx();
    return `${M.help ? '<p class="rs-op">お手伝いクリア：まだ開いていないクエストなので、もらえるのは経験値です</p>' : ''}<div class="rs-m">${G.al.map((a, i) => { const e = r.exp[my.indexOf(i)], u = M.run.al[i].u, pc = Math.round((G.stat.by[i] / tot) * 100); return `<div><span class="rf" style="--el:${MB.EL[a.el].col}"><img src="${MB.faceUrl(a.id)}" alt=""></span><b class="mu-t" style="--u:${colOf(u)}">${u === M.uid ? 'あなた' : esc(nameOf(u))}</b>${e ? `<small>Lv.${e.to}${e.to > e.from ? '<i>UP!</i>' : ''} +${fmt(MB.STAGES[G.st].exp * XM)}</small>` : `<small>Lv.${a.lv}</small>`}<span class="dm"><i style="width:${pc}%"></i></span><em>${pc}%</em></div>`; }).join('')}</div>`;
  };
  M.resultBtns = () => `<div class="sh-b">${M.code ? '<button class="bt1" data-a="mBack">部屋へもどる</button>' : ''}<button class="bt2" data-a="mLeave">${M.code ? '部屋を出る' : 'とじる'}</button></div>`;
  async function backToRoom() {
    UI.closeSheet(); UI.closeResult();
    M.run = null; phase = ''; q = []; auth = null; Play.quit(); cache = {};
    UI.show('multi');
    if (!M.code || !isHost()) return;
    const up = { 'meta/status': 'lobby', 'state/run': null, 'state/last': null, 'state/aim': null };
    seats().forEach((u) => { if (u !== M.uid) up[`players/${u}/ready`] = false; });
    try { await RM().update('', up); } catch (e) { say(ERR.net); }
  }

  // ── 画面：入口と部屋 ──
  const STEP = [['部屋をつくる', '1人がつくって、4けたの番号を伝える'], ['キャラをえらぶ', '2人なら2体ずつ・4人なら1体ずつ'], ['順番にはじく', 'HP はみんなで1つ。声をかけあって']];
  const put = (id, html) => { if (cache[id] === html) return; cache[id] = html; const el = $(id); if (el) el.innerHTML = html; };
  M.draw = function () {
    const b = $('muBody'), mode = M.code ? 'room' : 'in';
    if (b.dataset.m !== mode || !b.firstChild) {
      b.dataset.m = mode; cache = {}; $('muFoot').innerHTML = '';
      b.innerHTML = mode === 'in' ? '<div id="muIn"></div>' : '<div class="mu-c" id="muCode"></div><button class="mu-q" id="muQ" data-a="mQuest"></button><div class="mu-m" id="muMem"></div><div class="pt-h" id="muH"></div><div class="fd-r" id="muF"></div><div class="pt-grid" id="muGrid"></div>';
    }
    if (mode === 'in') { drawIn(); return; }
    if (!M.room) { put('muCode', '<p>部屋に入っています…</p>'); return; }
    drawRoom();
  };
  function drawIn() {
    const o = oldRoom();
    put('muIn', `<p class="mu-l">2〜4人で、いっしょにクエストへ。</p>
      <ol class="mu-s">${STEP.map(([t, s], i) => `<li><i>${i + 1}</i><b>${t}</b><small>${s}</small></li>`).join('')}</ol>
      ${o ? `<button class="mu-b old" data-a="mOld" data-c="${o}"><b>部屋 ${o} にもどる</b><small>さっきまでいた部屋</small></button>` : ''}
      <button class="mu-b nw" data-a="mMake"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg><b>部屋をつくる</b><small>番号を伝えて、みんなを待つ</small></button>
      <button class="mu-b" data-a="mJoin"><svg viewBox="0 0 24 24"><path d="M4 12h13M12 6l6 6-6 6"/></svg><b>部屋に入る</b><small>聞いた番号を入れる</small></button>
      <p class="mu-n">クリアのごほうびと ★ は、それぞれの人に入ります。自分の子の経験値は <b>1.5倍</b>。まだ開いていないクエストは、お手伝い（経験値だけ）になります。</p>`);
  }
  function keypad(msg) {
    UI.sheet(`<h2 class="sh-t">部屋の番号</h2><div class="kp-n">${[0, 1, 2, 3].map((i) => `<i>${typing[i] || ''}</i>`).join('')}</div><p class="kp-m">${msg || '4けたの番号を入れてください'}</p>
      <div class="kp">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, 'x'].map((k) => (k === '' ? '<span></span>' : `<button data-a="mKey" data-v="${k}" ${k === 'x' ? 'aria-label="1つ消す"' : ''}>${k === 'x' ? '⌫' : k}</button>`)).join('')}</div>`);
  }
  function key(v) {
    MB.Sound.tap();
    if (v === 'x') typing = typing.slice(0, -1); else if (typing.length < 4) typing += v;
    keypad();
    if (typing.length === 4) { const c = typing; typing = ''; join(c); }
  }
  /** 自分がえらんだ子を送る */
  function tell() {
    MB.demoLv = MB.STAGES[stage()].rec;
    const c = picks.map((id) => ({ id, lv: MB.lv(id), awk: MB.awk(id), sk: MB.sk(id) }));
    RM().set(`state/pk/${M.uid}`, { c, v: VER, mx: MB.maxed() }).catch(() => {});
  }
  function auto() { picks = UI.parts.ranked(stage()).slice(0, 2).map((x) => x.c.id); tell(); }
  function drawRoom() {
    const id = stage(), s = MB.STAGES[id], me = isHost(), ms = seats(), sh = SHARE[Math.max(1, Math.min(4, ms.length))], my = sh[ms.indexOf(M.uid)] || 1, playing = M.room.meta.status !== 'lobby', rdy = !!P()[M.uid].ready;
    if (lastQ !== id) { lastQ = id; MB.warmOpen(id); if (!hand || !picks.length) auto(); else tell(); }
    put('muCode', `<small>部屋の番号</small><b>${M.code.split('').map((x) => `<i>${x}</i>`).join('')}</b><p>${me ? 'いっしょに遊ぶ人は「部屋に入る」で、この番号を入れる' : `${esc(nameOf(host()))} さんの部屋`}</p>`);
    put('muQ', `<span class="mq-p">${[...new Set(s.waves.flatMap((w) => w.en).filter((e) => MB.ENEMY[e.k].boss).map((e) => e.k))].slice(-1).map((k) => `<img src="img/boss/${MB.ENEMY[k].pic}-face.webp" alt="">`).join('')}</span><span class="mq-t"><small>${MB.areaName(id)}</small><b>${esc(s.title)}</b><span>${elIc(s.el)}<em>推奨 Lv.${s.rec}</em>${s.need ? gimTag(s.need, true) : ''}</span></span><i>${me ? 'かえる' : 'くわしく'}</i>`);
    put('muMem', [0, 1, 2, 3].map((k) => {
      const u = ms[k];
      if (!u) return '<div class="mm no"><span>＋</span><b>待っています</b></div>';
      const p = P()[u], c = pkOf(u), n = sh[k], old = S().pk && S().pk[u] && S().pk[u].v !== VER;
      return `<div class="mm" style="--u:${COL[k]}"><em class="mm-e" data-u="${esc(u)}"></em><p><img src="${esc(X2.faceSrc(p.face))}" alt=""><b>${esc(p.name)}</b></p><span class="mm-c">${Array.from({ length: n }, (_, i) => (c[i] ? `<span style="--el:${MB.EL[MB.byId(c[i].id).el].col}"><img src="${MB.faceUrl(c[i].id)}" alt="${esc(MB.byId(c[i].id).name)}"><small>${c[i].lv}</small></span>` : '<span class="q">？</span>')).join('')}</span>
        <small class="mm-s ${isOn(u) && !old && (u === host() || p.ready) ? 'ok' : ''}">${old ? '版がちがいます' : !isOn(u) ? '通信なし' : u === host() ? '部屋主' : p.ready ? '準備OK' : 'えらび中'}</small></div>`;
    }).join(''));
    put('muH', `<b>あなたの出番は ${my}体<small>${ms.length < 2 ? 'あと1人で出発できます' : ''}</small></b><span>${MB.Find.btn('pick')}<button data-a="mAuto">おまかせ</button></span>`);
    put('muF', MB.Find.chips('pick'));
    put('muGrid', (MB.Find.view('pick', UI.parts.ranked(id).map((x) => x.c))).map((c) => {
      const k = picks.indexOf(c.id), good = MB.elemMul(c.el, s.el) > 1, an = s.need && MB.hasAnti(c.id, s.need);
      return `<button class="rc${k >= 0 ? ' in' : ''}${k >= my ? ' sub' : ''}${mxC(c.id)}" data-a="mPick" data-id="${c.id}" style="--el:${MB.EL[c.el].col}"><img class="art" src="${X2.asset(`chara/${c.id}/banner-470.webp`)}" alt="${esc(c.name)}" loading="lazy">${mxC(c.id) ? MXG : ''}${elIc(c.el)}<span class="info" data-a="info" data-id="${c.id}" role="button" aria-label="${esc(c.name)} のくわしい情報">i</span>${k >= 0 ? `<span class="no">${k < my ? k + 1 : '控'}</span>` : ''}<span class="fit">${an ? `<i class="an">${GI[s.need]}</i>` : ''}${good ? '<i class="el">有利</i>' : ''}</span>${awkL(MB.awk(c.id))}${MB.Find.num('pick', c.id)}</button>`;
    }).join('') || MB.Find.none('pick'));
    const w = ms.filter((u) => u !== host()), wait = w.filter((u) => isOn(u) && !P()[u].ready).length, on = w.filter(isOn).length;
    put('muFoot', playing ? `<p>${P()[host()] ? '部屋主がもどるのを待っています…' : '部屋主が出ました。この部屋では、もう出発できません'}</p><button class="bt2" data-a="mLeave">部屋を出る</button>`
      : me ? `<button class="bt1 big" data-a="mGo" ${on && !wait && picks.length >= my ? '' : 'disabled'}>${!on ? 'ほかの人を待っています' : wait ? `あと${wait}人の準備待ち` : '出発する'}</button>`
        : `<button class="${rdy ? 'bt2' : 'bt1 big'}" data-a="mReady" ${picks.length >= my ? '' : 'disabled'}>${rdy ? '準備OK（押すと、えらび直し）' : '準備OK'}</button>`);
  }
  /** 出発（部屋主だけ） */
  async function depart() {
    if (!isHost() || busy) return;
    const ms = live(), sh = SHARE[ms.length], al = [];
    if (ms.length < 2) { say('2人以上で出発できます'); return; }
    const bad = ms.filter((u) => ((S().pk || {})[u] || {}).v !== VER);
    if (bad.length) { say(`${bad.map(nameOf).join('・')} さんのアプリの版がちがいます。開き直してもらってください`); return; }
    for (let r = 0; r < 2; r++) ms.forEach((u, k) => { const m = pkOf(u)[r]; if (sh[k] > r && m) al.push(clean({ u, ...m })); });
    if (al.length !== 4) { say('キャラがそろっていません'); return; }
    busy = true;
    const names = {};
    ms.forEach((u) => { names[u] = nameOf(u); });
    try { await RM().update('', { 'state/run': { id: RM().now(), v: VER, st: stage(), al, names, seats: ms, mx: Math.max(0, ...ms.map((u) => clamp(((S().pk || {})[u] || {}).mx, 0, 99))) }, 'state/last': null, 'state/aim': null, 'state/em': null, 'state/fast': !!MB.Save.get().fast, 'meta/status': 'playing' }); } catch (e) { say(ERR.net); }
    busy = false;
  }
  function questSheet(w) {
    const tabs = ['hourai', 'garden', 'judge', 'guren', 'ryugu', 'ex'].filter((k) => MB.LIST[k].some((id) => MB.Save.open(id) && !MB.STAGES[id].tut));
    w = w || MB.STAGES[stage()].world;
    UI.sheet(`<h2 class="sh-t">クエストをえらぶ</h2><div class="mq-w">${tabs.map((k) => `<button class="${k === w ? 'on' : ''}" data-a="mWorld" data-w="${k}">${MB.WORLDS[k].n}</button>`).join('')}</div>
      <div class="mq-l">${MB.LIST[w].filter((id) => !MB.STAGES[id].tut && MB.Save.open(id)).map((id) => { const s = MB.STAGES[id]; return `<button class="${id === stage() ? 'on' : ''}" data-a="mSet" data-id="${id}">${elIc(s.el)}<span><small>${MB.WORLDS[s.world].unit(s.no)}・推奨 Lv.${s.rec}</small><b>${esc(s.title)}</b></span>${UI.parts.stars(MB.Save.marks(id))}</button>`; }).join('')}</div>
      <div class="sh-b"><button class="bt2" data-a="stInfo" data-id="${stage()}">いまのクエストの情報</button><button class="bt2" data-a="close">とじる</button></div>`);
  }

  // ── 押したとき ──
  const back0 = UI.act.back;
  Object.assign(UI.act, {
    multi: () => { if (MB.ownedChars().length < 2) { say('キャラが2人いると遊べます'); MB.Sound.ng(); return; } MB.Sound.ok(); UI.show('multi'); },
    back: () => { if (UI.cur() !== 'multi') { back0(); return; } MB.Sound.back(); if (!M.code) { UI.show('title'); return; } UI.sheet('<h2 class="sh-t">部屋を出ますか？</h2><p class="si-w">'+(isHost() ? 'あなたが出ると、部屋がなくなります。' : 'もう一度入るときは、番号を入れてください。')+'</p><div class="sh-b"><button class="bt3" data-a="mLeave">部屋を出る</button><button class="bt2" data-a="close">やめる</button></div>'); },
    mMake: () => { MB.Sound.tap(); create(); },
    mJoin: () => { typing = ''; MB.Sound.tap(); keypad(); },
    mOld: (d) => { MB.Sound.tap(); join(d.c); },
    mKey: (d) => key(d.v),
    mLeave: () => leave(),
    mBack: () => { MB.Sound.back(); backToRoom(); },
    mStop: () => backToRoom(),
    mQuest: () => { MB.Sound.tap(); if (isHost() && M.room.meta.status === 'lobby') questSheet(); else UI.stageSheet(stage(), true); },
    mWorld: (d) => { MB.Sound.tap(); questSheet(d.w); },
    mSet: (d) => {
      MB.Sound.ok(); UI.closeSheet();
      if (!isHost() || !MB.Save.open(d.id)) return;
      const up = { 'state/q': d.id };
      seats().forEach((u) => { if (u !== M.uid) up[`players/${u}/ready`] = false; });
      RM().update('', up).catch(() => say(ERR.net));
    },
    mAuto: () => { hand = false; auto(); MB.Sound.ok(); M.draw(); say('クエストに合う子をえらびました'); },
    mPick: (d) => { hand = true; const k = picks.indexOf(d.id); if (k >= 0) { picks.splice(k, 1); MB.Sound.back(); } else { if (picks.length >= 2) picks.pop(); picks.push(d.id); MB.Sound.tap(); } tell(); if (P()[M.uid].ready && !isHost()) RM().setReady(false).catch(() => {}); M.draw(); },
    mReady: () => { MB.Sound.ok(); RM().setReady(!P()[M.uid].ready).catch(() => say(ERR.net)); },
    mGo: () => { MB.Sound.ok(); depart(); },
    mEmo: () => { MB.Sound.tap(); M.stampSheet(); },
    mStamp: (d) => stamp(Number(d.i)),
  });
  // 通信が切れてからの時間は、部屋に変わりがなくても進む
  setInterval(() => { if (M.code && UI.cur() === 'multi' && M.room) M.draw(); }, 2000);
  M.peek = () => ({ q, auth, phase, ctl, conn, picks, st: S() });   // 試し用
  M.dev = (o) => { if (o.age != null) t0 = performance.now() - o.age * 1000; };
})(window.MB);

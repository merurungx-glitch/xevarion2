// MagiMusic — 同じアカウントの、ほかの端末へ曲を送る（★ 2026-12-25 ご要望）
// ・曲は、端末から端末へ直接送る（WebRTC）。Firebase には置かない
// ・つなぐための短い合図（数KB・曲は入らない）だけ、自分の置き場 users/<uid>/data/mmLink で交換して、つながったら消す（ご指定）。
//   読み書きできるのは本人だけ（いまのルールのまま）。store に登録しないので、同期は mmLink を見ない
// ・★ 2026-12-25 実機で iPhone と PC がつながらなかった：ブラウザは家の中の住所を「○○.local」という仮の名前でしか出さず、相手がその名前を
//   読めないと、同じ Wi-Fi でもつながらない → 自分の住所を教えてくれるだけのサーバー（STUN・Firebase と同じ Google のもの）に聞いて、数字の住所も渡す。
//   曲はここを通らない。中継（TURN）は使わないので、端末どうしの通信を止めている Wi-Fi ではつながらない
// ・それでもだめなとき：マイクを許可すると、ブラウザは家の中の住所をそのまま出す（音は使わない・つながったらすぐ切る）＝mic()
// ・形：mmLink = { t, d: { <端末>: { n: 名前, at } }, s: { <受け手>: { f: 送り手, id, o, at } }, a: { <id>: { o } | { no } } }
// ・中身は控えと同じ zip を小分けにしたもの（songs.backup / restore）。相手がもう持っている曲は送らない。
//   1つしまい終わるまで、つぎを送らない（とちゅうで切れても、届いた分は残り、もう一度送ると続きから）
import * as songs from './songs.js';
import * as account from '../../../core/account.js';
import { backend } from '../../../core/backend/index.js';
import { serverNow } from '../../../core/clock.js';
import { VERSION } from '../../../core/config.js';

const STUN = [{ urls: 'stun:stun.l.google.com:19302' }];
const CHUNK = 16384, HIGH = 1 << 20, PACK = 24e6, FRESH = 150000, LINK = 10000;   // LINK＝返事が来てから、つながるまで待つ長さ
let allowed = false;   // この起動で、マイクを1回許可した
const fail = (code) => Object.assign(new Error(code), { code });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const can = () => typeof RTCPeerConnection === 'function';

/** この端末の呼び名 */
function nameOf() {
  const u = navigator.userAgent;
  if (/iPhone/.test(u)) return 'iPhone';
  if (/iPad/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'iPad';
  if (/Android/.test(u)) return /Mobile/.test(u) ? 'Android のスマホ' : 'Android のタブレット';
  return /Windows/.test(u) ? 'Windows の PC' : /Mac/.test(u) ? 'Mac' : /CrOS/.test(u) ? 'Chromebook' : 'PC';
}

/** この窓の番号。読みなおしても同じ（前の自分が、相手の一覧に残らないように） */
function mine() {
  let k = '';
  try { k = sessionStorage.getItem('mmBeam') || ''; } catch { /* 使えない端末 */ }
  if (!/^[a-z0-9]{8}$/.test(k)) k = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  try { sessionStorage.setItem('mmBeam', k); } catch { /* 使えない端末 */ }
  return k;
}
/** 「端末へ送る・受けとる」をひらいているあいだ。cb(何, 中身)：
 *  'peers' [{ id, name }]・'link' { name, out }・'move' { out, n, all, bytes, total }・'done' { out, n, had }・'bad' { code } */
export function open(cb) {
  const me = mine(), name = nameOf(), seen = new Set();
  let rt = null, off = null, beat = 0, base = '', dead = false, tree = {}, job = null, shown = '', lock = null, mic = null, micT = 0, warming = false, beat2 = 0;
  const put = (o) => rt.update(base, { t: Date.now(), ...o });
  const hello = () => put({ [`d/${me}`]: { n: name, at: rt.now() } });   // 端末の時計がずれていても出るように、サーバーの時刻を書く
  const back = () => { if (!dead && base && document.visibilityState === 'visible') hello().catch(() => {}); };   // ほかのアプリからもどったとき

  function peers() {
    const now = serverNow(), l = Object.entries(tree.d || {}).filter(([k, v]) => k !== me && v?.n && Math.abs(now - v.at) < FRESH).map(([id, v]) => ({ id, name: String(v.n).slice(0, 24) }));
    const k = JSON.stringify(l);
    if (k !== shown) { shown = k; cb('peers', l); }
  }
  const nm = (id) => String(tree.d?.[id]?.n || 'ほかの端末').slice(0, 24);

  const ready = (async () => {
    const u = account.current();
    if (!u) throw fail('auth');
    if (!can()) throw fail('nortc');
    rt = (await backend()).rt;
    if (dead) return;
    base = `users/${u.uid}/data/mmLink`;
    await Promise.race([hello(), wait(12000).then(() => { throw fail('net'); })]);
    if (dead) { put({ [`d/${me}`]: null }).catch(() => {}); return; }
    rt.onDisconnectSet(`${base}/d/${me}`, null);
    off = rt.on(base, (v) => {
      if (dead) return;
      tree = v || {};
      if (!tree.d?.[me]) { hello().then(() => rt.onDisconnectSet(`${base}/d/${me}`, null)).catch(() => {}); }   // 電波が切れて消えた
      peers();
      const s = tree.s?.[me];
      if (s?.o && s.id && !seen.has(s.id)) { seen.add(s.id); if (Math.abs(serverNow() - s.at) < 90000) answer(s).catch((e) => end(e)); }
      job?.sig?.(tree);
    }, () => cb('bad', { code: 'net' }));
    beat = setInterval(() => hello().catch(() => {}), 45000);
    beat2 = setInterval(peers, 4000);
    document.addEventListener('visibilitychange', back);
    cb('ready', { id: u.id });
  })();
  ready.catch((e) => { console.warn('MagiMusic beam', e); if (!dead) cb('bad', { code: ['auth', 'nortc'].includes(e.code) ? e.code : 'net', why: String(e.code || e.message || '').slice(0, 40), first: true }); });

  // ---------- つなぐ ----------
  function begin(out, to) {
    const pc = new RTCPeerConnection({ iceServers: STUN }), j = { out, to, pc, dc: null, over: false, sig: null, n: 0, all: 0, bytes: 0, total: 0 };
    job = j;
    pc.addEventListener('connectionstatechange', () => { if (job === j && pc.connectionState === 'failed') end(fail(j.dc?.readyState === 'open' || j.up ? 'cut' : 'nolink')); });
    navigator.wakeLock?.request('screen').then((l) => { if (job === j) lock = l; else l.release(); }).catch(() => {});
    cb('link', { out, name: nm(to) });
    return j;
  }
  /** 使い終わった合図を消す。呼びかけ（s）を消すのは、書いた側だけ（受けとる側も消すと、すぐあとに来たつぎの呼びかけまで消えることがある） */
  function wipe(j) {
    if (j.id) put({ [`a/${j.id}`]: null, ...(j.out && (tree.s?.[j.to]?.f || me) === me ? { [`s/${j.to}`]: null } : {}) }).catch(() => {});
  }
  /** 終わり。e なし＝うまくいった */
  function end(e) {
    const j = job;
    if (!j || j.over) return;
    j.over = true;
    job = null;
    j.why = why(j.pc);
    micOff();
    j.no?.(e || fail('stop'));
    j.bye?.();
    try { j.dc?.close(); } catch { /* もう閉じている */ }
    j.pc.close();
    lock?.release().catch(() => {});
    lock = null;
    wipe(j);
    if (dead) return;
    if (e) { console.warn('MagiMusic beam', e, j.why); cb('bad', { code: e.code || 'cut', out: j.out, n: j.n, why: j.why }); } else cb('done', { out: j.out, n: j.n, had: j.had || 0 });
  }
  /** つながらないわけを調べる印：自分と相手が出した住所の種類（L＝.local の名前・4・6＝家の中・G＝外から見える・その数）と、線の様子 */
  function why(pc) {
    const f = (d) => {
      const o = {};
      for (const m of String(d?.sdp || '').matchAll(/^a=candidate:\S+ \d+ (\S+) \d+ (\S+) \d+ typ (\S+)/gm)) { if (m[1].toLowerCase() !== 'udp') continue; const k = /\.local$/.test(m[2]) ? 'L' : (m[3] === 'host' ? '' : 'G') + (m[2].includes(':') ? 6 : 4); o[k] = (o[k] || 0) + 1; }
      return Object.entries(o).map(([k, n]) => k + 'x' + n).join('+') || '0';
    };
    try { return `${f(pc.localDescription)}/${f(pc.remoteDescription)}/${pc.iceConnectionState}`; } catch { return ''; }
  }
  const micOff = () => { clearTimeout(micT); mic?.getTracks().forEach((t) => t.stop()); mic = null; };
  /** マイクの許可：'on' ずみ・'ask' まだ聞いていない・'no' 断られている・'' 使えない */
  async function micState() {
    if (!navigator.mediaDevices?.getUserMedia) return '';
    if (allowed) return 'on';
    try { const v = (await navigator.permissions.query({ name: 'microphone' })).state; return v === 'granted' ? 'on' : v === 'denied' ? 'no' : 'ask'; } catch { return 'ask'; }
  }
  const keep = () => { clearTimeout(micT); micT = setTimeout(micOff, 60000); };   // つながないまま、つけっぱなしにしない（つなぐときに、また使う）
  async function take() {
    if (!navigator.mediaDevices?.getUserMedia) throw fail('nomic');
    const m = await navigator.mediaDevices.getUserMedia({ audio: true });
    allowed = true;
    micOff();
    if (dead) { m.getTracks().forEach((t) => t.stop()); return; }
    mic = m;
    keep();
  }
  /** つなぐ前に：許可ずみなら、マイクを使って家の中の住所を出せるようにする（許可がなければ何も聞かない） */
  async function warm() {
    if (mic) keep(); else if ((await micState()) === 'on') await Promise.race([take().catch(() => {}), wait(4000)]);
  }
  /** 自分の行き方（candidate）が出そろうまで待つ */
  const gather = (pc) => new Promise((r) => { if (pc.iceGatheringState === 'complete') { r(); return; } const t = setTimeout(r, 3000); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
  /** 線がつながるまで（つながらなければ code） */
  const live = (j, code, ms) => new Promise((r, no) => {
    const t = setTimeout(() => no(fail(code)), ms);
    j.no = (e) => { clearTimeout(t); no(e); };
    j.dc.addEventListener('open', () => { clearTimeout(t); j.up = true; micOff(); r(); }, { once: true });
  });

  /** 送る：to＝相手の端末・ids＝曲・lists＝いっしょに送るプレイリスト・eqs＝自分のイコライザも */
  async function send(to, { ids, lists = [], eqs = false }) {
    if (job || dead || warming) return;
    warming = true;
    await warm();
    warming = false;
    if (job || dead) return;
    const j = begin(true, to);
    try {
      j.id = Math.random().toString(36).slice(2, 12).padEnd(10, '0');
      j.dc = j.pc.createDataChannel('mm');
      const io = wire(j);
      await j.pc.setLocalDescription(await j.pc.createOffer());
      await gather(j.pc);
      if (j.over) return;
      const up = live(j, 'nolink', 25000);
      up.catch(() => {});
      let got = false;
      j.sig = (t) => {
        const a = t.a?.[j.id];
        if (!a || got) return;
        got = true;
        if (a.no) { end(fail('busy')); return; }
        j.pc.setRemoteDescription({ type: 'answer', sdp: a.o }).catch(() => { if (job === j) end(fail('nolink')); });
        setTimeout(() => { if (job === j && !j.up) end(fail('nolink')); }, LINK);   // 返事が来てからは、長く待たせない
      };
      await put({ [`s/${to}`]: { f: me, id: j.id, o: j.pc.localDescription.sdp, at: rt.now() } });
      await Promise.race([up, wait(12000).then(() => { if (!got) throw fail('noans'); return up; })]);
      wipe(j);
      // ★ つながった直後に送った最初の一言は、まれに消える（Chrome・25回に1回ほど）→ 送る側が「もしもし」を返事が来るまでくり返し、受けとる側はそれを聞いてから話しはじめる
      io.say({ k: 'hi' });
      const hi = setInterval(() => (j.over ? clearInterval(hi) : io.say({ k: 'hi' })), 400);
      let have;
      try { have = new Set(JSON.parse(await (await io.take('have')).text())); } finally { clearInterval(hi); }
      ids = ids.filter(songs.get);
      const old = ids.filter((i) => have.has(i)), todo = ids.filter((i) => !have.has(i));
      j.all = todo.length;
      j.total = todo.reduce((a, i) => a + songs.get(i).size, 0);
      j.had = old.length;
      io.say({ k: 'plan', all: j.all, total: j.total, had: j.had });
      const packs = [];
      let p = null;
      for (const i of todo) { const n = songs.get(i).size; if (!p || p.b + n > PACK) packs.push((p = { l: [], b: 0 })); p.l.push(i); p.b += n; }
      if (!packs.length && (lists.length || eqs)) packs.push({ l: [], b: 0 });   // 曲はそろっていて、プレイリストだけ送るとき
      tick(j);
      for (const [n, x] of packs.entries()) {
        const f = await songs.backup(x.l, 1, 1, null, { lists, eqs, held: n ? [] : old });
        if (j.over) return;
        const b0 = j.bytes;
        await io.give('pack', f, (v) => { j.bytes = b0 + x.b * v; tick(j); });
        await io.hear('ok');
        j.n += x.l.length;
        j.bytes = b0 + x.b;
        tick(j);
      }
      io.say({ k: 'end' });
      await Promise.race([io.hear('bye'), wait(4000)]);
      end();
    } catch (e) { if (!j.over) end(e); }
  }

  /** 受けとる：送り手の合図が来た */
  async function answer(s) {
    const id = s.id;
    if (job && !job.out && job.to === s.f && (job.fin || !job.up)) end(job.fin ? undefined : fail('stop'));   // 同じ相手の、つぎの合図・やり直し
    if (job) { await put({ [`a/${id}`]: { no: 1 } }); return; }
    await warm();
    if (dead || tree.s?.[me]?.id !== id) return;   // 待っているあいだに、相手がやめた
    if (job) { await put({ [`a/${id}`]: { no: 1 } }); return; }
    const j = begin(false, s.f);
    j.id = id;
    try {
      const chan = new Promise((r) => { j.pc.addEventListener('datachannel', (e) => r(e.channel), { once: true }); });
      await j.pc.setRemoteDescription({ type: 'offer', sdp: s.o });
      await j.pc.setLocalDescription(await j.pc.createAnswer());
      await gather(j.pc);
      if (j.over) return;
      await put({ [`a/${id}`]: { o: j.pc.localDescription.sdp } });
      j.dc = await Promise.race([chan, wait(LINK + 1500).then(() => { throw fail('nolink'); }), new Promise((_, no) => { j.no = no; })]);
      const io = wire(j);
      if (j.dc.readyState !== 'open') await live(j, 'nolink', 15000);
      j.up = true;
      micOff();
      await Promise.race([io.hear('hi'), wait(1500)]);   // 1.23.0 の相手は「もしもし」を言わない
      await io.give('have', new Blob([JSON.stringify(songs.all().map((x) => x.id))]));
      const pl = await io.hear('plan');
      Object.assign(j, { all: Number(pl.all) || 0, total: Number(pl.total) || 0, had: Number(pl.had) || 0 });
      tick(j);
      for (;;) {
        const b0 = j.bytes, x = await io.take('pack', (v) => { j.bytes = Math.min(j.total, b0 + v); tick(j); });
        if (!x) break;   // end
        try { j.n += (await songs.restore(x)).add; } catch (e) { io.say({ k: 'err', code: e.code || 'broken' }); await wait(300); throw e; }
        tick(j);
        io.say({ k: 'ok' });
      }
      j.fin = true;   // ここから先は、送り手が先に線を閉じてもよい
      io.say({ k: 'bye' });
      await wait(400);
      end();
    } catch (e) { if (!j.over) end(e); }
  }
  const tick = (j) => { if (job === j) cb('move', { out: j.out, n: j.n, all: j.all, bytes: Math.min(j.bytes, j.total), total: j.total }); };

  // ---------- 線の上のことば：短い合図は字（JSON）・中身は 16KB ずつ ----------
  function wire(j) {
    const dc = j.dc, q = [], asks = [];
    let cur = null, on = null, last = Date.now();
    const dog = setInterval(() => { if (j.over) clearInterval(dog); else if (dc.readyState === 'open' && Date.now() - last > 45000) end(fail('cut')); }, 5000);   // 何も動かないまま待ちつづけない
    dc.binaryType = 'arraybuffer';
    dc.bufferedAmountLowThreshold = HIGH / 4;
    const pump = () => {
      for (let i = 0; i < asks.length; i++) {
        const k = q.findIndex((m) => asks[i].ok(m));
        if (k >= 0) { const [a] = asks.splice(i--, 1); a.r(q.splice(k, 1)[0]); }
      }
    };
    const next = (ok) => new Promise((r, no) => { asks.push({ ok, r, no }); pump(); });
    dc.addEventListener('message', (e) => {
      if (j.over) return;
      last = Date.now();
      if (typeof e.data === 'string') {
        let m;
        try { m = JSON.parse(e.data); } catch { return; }
        if (m.k === 'err') { end(fail(m.code === 'full' ? 'pfull' : 'cut')); return; }
        if (m.k === 'b') { cur = { w: m.w, n: Number(m.n) || 0, got: 0, l: [], big: [], sz: 0 }; if (cur.n) return; q.push({ k: 'blob', w: m.w, b: new Blob([]) }); cur = null; } else q.push(m);
        pump();
        return;
      }
      if (!cur) return;
      cur.l.push(e.data);
      cur.got += e.data.byteLength;
      cur.sz += e.data.byteLength;
      if (cur.sz > 4e6) { cur.big.push(new Blob(cur.l)); cur.l = []; cur.sz = 0; }   // こまめに Blob にして、メモリをためない
      on?.(cur.got);
      if (cur.got >= cur.n) { q.push({ k: 'blob', w: cur.w, b: new Blob([...cur.big, ...cur.l]) }); cur = null; pump(); }
    });
    dc.addEventListener('close', () => { if (!j.over) end(j.fin ? undefined : fail('cut')); });
    j.bye = () => { for (const a of asks.splice(0)) a.no(fail('stop')); };
    const low = () => new Promise((r) => { const f = () => { dc.removeEventListener('bufferedamountlow', f); dc.removeEventListener('close', f); r(); }; dc.addEventListener('bufferedamountlow', f); dc.addEventListener('close', f); });
    return {
      say: (m) => { if (dc.readyState === 'open') dc.send(JSON.stringify(m)); },
      hear: (k) => next((m) => m.k === k),
      /** 中身を受けとる（「終わり」が来たら null） */
      async take(w, prog) { on = prog || null; const m = await next((x) => (x.k === 'blob' && x.w === w) || x.k === 'end'); on = null; return m.k === 'end' ? null : m.b; },
      async give(w, blob, prog) {
        dc.send(JSON.stringify({ k: 'b', w, n: blob.size }));
        for (let p = 0; p < blob.size; p += 1 << 20) {
          const a = await blob.slice(p, p + (1 << 20)).arrayBuffer();
          for (let i = 0; i < a.byteLength; i += CHUNK) {
            if (dc.bufferedAmount > HIGH) await low();
            if (dc.readyState !== 'open') throw fail('cut');
            dc.send(a.slice(i, i + CHUNK));
            last = Date.now();
          }
          prog?.(Math.min(1, (p + a.byteLength) / blob.size));
        }
      },
    };
  }

  return {
    name, ver: VERSION, user: account.current()?.id || '', send, busy: () => !!job,
    /** 家の中の住所を出せるように、マイクを許可してもらう（音は使わない・つながるか、やめたら切る） */
    mic: take, micState,
    /** 送る・受けとるのをやめる */
    stop() { end(fail('stop')); },
    close() {
      if (dead) return;
      dead = true;
      end(fail('stop'));
      clearInterval(beat);
      clearInterval(beat2);
      document.removeEventListener('visibilitychange', back);
      micOff();
      off?.();
      if (base) { rt.cancelDisconnect(`${base}/d/${me}`); put({ [`d/${me}`]: null, [`s/${me}`]: null }).catch(() => {}); }
    },
  };
}

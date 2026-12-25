// MagiMusic — 画面（src/apps/music/js）が使う口（橋の X2.music・★ 2026-12-24）
// ・鳴らすところ（player.js）と台帳（songs.js）は親の窓に置いたまま。アプリの窓を閉じても鳴りつづける
import * as player from './player.js';
import * as songs from './songs.js';
import * as art from './art.js';
import * as pcm from './pcm.js';
import * as db from './db.js';
import * as eq from './eq.js';
import { open } from './media.js';
import * as account from '../../../core/account.js';
import { ask, openSheet } from '../../../ui/sheet.js';
import { toast } from '../../../ui/toast.js';
import { init as mini } from './mini.js';
import * as pop from './pop.js';
import * as beam from './beam.js';

let ready = null;
/** はじめて MagiMusic をひらいたときに1回だけ：台帳を読む・サインアウトで止める・小さなプレーヤーを出せるようにする */
export const start = () => (ready ||= (async () => {
  player.on((w, x) => { if (w === 'say') toast(x, 3200); });
  account.onChange((u) => player.user(u?.uid || ''));
  mini();
  pop.init();
  await player.user(account.current()?.uid || '');
})().catch((e) => { ready = null; throw e; }));

const touch = () => matchMedia('(pointer: coarse)').matches;
/** ファイルを端末に保存する：スマホは共有の板（「"ファイル"に保存」）・PC はダウンロード */
async function save(f) {
  if (touch() && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return 'cancel'; }
  }
  const u = URL.createObjectURL(f), a = document.createElement('a');
  a.href = u;
  a.download = f.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
  return 'saved';
}

export async function make(params) {
  await start();
  const offs = [() => player.show(false)], held = new Map();
  let n = 0;
  const sub = (f) => { offs.push(f); return f; };
  const hold = (src, name) => {
    const id = ++n, url = URL.createObjectURL(src.file), stop = new AbortController();
    held.set(id, { src, url, stop });
    return { id, name, url, video: src.video, dur: src.dur, tag: src.tag || {}, size: src.file.size, kind: src.kind };
  };
  const api = Object.freeze({
    param: Object.freeze([...params]),
    S: songs.S, P: player.P, eq,
    // 台帳
    on(fn) { return sub(songs.on(fn)); },
    onPlay(fn) { return sub(player.on(fn)); },
    song: songs.get, all: songs.all, art: songs.artOf, col: songs.colOf, artKey: art.url, ART_KEYS: art.KEYS,
    edit: songs.edit, remove: songs.remove, set: songs.set,
    lists: songs.lists, list: songs.listOf, listNew: songs.listNew, listEdit: songs.listEdit, listAdd: songs.listAdd, listDel: songs.listDel, listArt: songs.listArt, listPic: songs.listPic,
    presets: songs.presets, eqFor: songs.eqFor, eqSave: songs.eqSave, eqDel: songs.eqDel,
    lyParse: songs.lyParse, lyText: songs.lyText,
    // 鳴らす
    now: player.song, at: player.at, pos: player.pos, wake: player.wake, play: player.play, pause: player.pause, toggle: player.toggle, next: player.next, prev: player.prev, seek: player.seek, jump: player.jump,
    playList: player.playList, shuffle: player.shuffle, queueAdd: player.add, move: player.move, cutOut: player.cutOut, clearNext: player.clearNext, setAB: player.setAB, sleep: player.sleep,
    eqState: player.eqState, clearBad: player.clearBad, gentle: player.gentle, gentleOk: player.gentleOk, levNow: player.levNow, levels: player.levels,
    /** ライブモード：光を音に合わせる（入る・出る／いまの音） */
    show: player.show, spectrum: player.spectrum,
    // 取りこむ
    /** ファイルをひらく → { id, name, url, video, dur, tag, … }。だめなら例外（code） */
    async open(f) {
      const own = new File([f], f.name || '', { type: f.type });   // 親の窓のファイルにする（アプリの窓を閉じたあとも読めるように）
      return hold(await open(own), f.name || '');
    },
    /** しまってある曲を、切り抜きなおすためにひらく */
    async reopen(id) {
      const b = await db.get('audio', id), s = songs.get(id);
      if (!b || !s) throw Object.assign(new Error('gone'), { code: 'gone' });
      return hold(await open(new File([b], `${s.title}.${s.ext}`, { type: b.type })), s.title);
    },
    wave: (id, cb) => { const h = held.get(id); return pcm.wave(h.src, cb, h.stop.signal); },
    sound: pcm.sound, PPS: pcm.PPS, canEncode: pcm.canEncode,
    durOf: (id) => held.get(id)?.src.dur || 0,
    take: (id, o, cb) => { const h = held.get(id); return songs.take(h.src, o, cb, h.stop.signal); },
    shrink: art.shrink,
    add: songs.add, swap: songs.swap,
    close(id) { const h = held.get(id); if (h) { h.stop.abort(); held.delete(id); URL.revokeObjectURL(h.url); } },
    // 書き出す・控え・置き場
    file: songs.file, save, touch: touch(),
    plan: songs.backupPlan, backup: songs.backup,
    restore: (f, cb) => songs.restore(new Blob([f]), cb),
    /** ほかの端末へ直接送る・受けとる（beam.js）。アプリの窓を閉じたら、やめる */
    beam(cb) { const b = beam.open(cb); offs.push(() => b.close()); return b; },
    space: db.space, keep: db.keep, orphans: songs.orphans, dropBakes: songs.dropBakes,
    /** 画面のいちばん下の帯（iPhone）の色を、いまの画面に合わせる */
    tint: (c) => document.documentElement.style.setProperty('--app-bg', c),
    /** ほかのアプリの中にも、小さなプレーヤーを出すか */
    popOn: pop.shown, setPop: pop.show,
    /** 画面いっぱいにする・もどす（親の窓ごと＝知らせや質問も、その上に出る）。使えない端末（iPhone）では何もしない */
    full(on) { const d = document; try { (on ? !d.fullscreenElement && d.documentElement.requestFullscreen?.({ navigationUI: 'hide' }) : d.fullscreenElement && d.exitFullscreen?.())?.catch?.(() => {}); } catch { /* 使えない端末 */ } },
    onFull(fn) { const f = () => fn(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); offs.push(() => document.removeEventListener('fullscreenchange', f)); },
    // 知らせ・質問
    toast,
    ask: (o) => ask(o),
    prompt({ title, value = '', max = 60, hint = '', ok = '決定' }) {
      const s = openSheet({ title, body: `<label class="x-field"><input type="text" maxlength="${Number(max)}" autocomplete="off" style="font-size:16px"><small></small></label>`, actions: [{ label: 'やめる', value: null }, { label: ok, kind: 'primary', ok: true }], onAction: (a, x) => x.close(a.ok ? inp.value : null) });
      const inp = s.el.querySelector('input');
      s.el.querySelector('small').textContent = hint;
      inp.value = value;
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) s.close(inp.value); });
      setTimeout(() => inp.focus(), 280);
      return s.closed.then((v) => (typeof v === 'string' ? v.trim() : null));
    },
    /** キーボードが出ているときの、見えている範囲：fn({ top, height, kb })（MagiLink と同じ＝portal/link-api.js） */
    onView(fn) {
      const vv = window.visualViewport;
      const f = () => {
        const r = document.getElementById('app').getBoundingClientRect(), full = r.height || innerHeight;
        const kb = vv && vv.scale < 1.05 ? Math.max(innerHeight - vv.height, full - vv.height - 62) : 0;
        fn(kb > 30 ? { top: Math.round(Math.max(0, Math.min(vv.offsetTop - r.top, full - vv.height))), height: Math.round(vv.height), kb } : { top: 0, height: 0, kb: 0 });
      };
      vv?.addEventListener('resize', f);
      vv?.addEventListener('scroll', f);
      addEventListener('scroll', f, { passive: true });
      offs.push(() => { vv?.removeEventListener('resize', f); vv?.removeEventListener('scroll', f); removeEventListener('scroll', f); });
      f();
    },
  });
  return {
    api,
    leave() {
      offs.splice(0).forEach((f) => { try { f(); } catch (e) { console.error(e); } });
      [...held.keys()].forEach((id) => api.close(id));
    },
  };
}

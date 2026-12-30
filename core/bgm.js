// XEVARION II — MagiMusic の曲が鳴っているあいだ、ゲームの曲（BGM）を消す（★ 2026-12-30 ご質問「MagiMusicで曲再生中のときMagiBurstなどの曲は消した方が良い？」→ 消す・効果音は鳴らす）
// ・起動では読まない（アプリをひらいたとき＝portal/bridge.js が読む）。アプリへは橋の X2.bgm（hush＝いま消すか・on(fn)＝変わったとき）でわたす
// ・MagiMusic の <audio data-magimusic>（src/apps/music/lib/player.js）の再生のイベントを、document で見張る（このイベントは上へのぼらないので、つかまえる側〔capture〕で受ける）
// ・曲と曲のあいだの短いすきまでは、ゲームの曲にもどさない（1.6秒待つ）。メニューの「音」で、消さないようにもできる（prefs.hush）
import * as prefs from './prefs.js';

const subs = new Set();
const playing = () => [...document.querySelectorAll('audio[data-magimusic]')].some((a) => !a.paused && !a.ended);
let now = prefs.hush() && playing(), t = 0;

function set(v) {
  if (v === now) return;
  now = v;
  for (const f of [...subs]) { try { f(v); } catch (e) { console.error(e); } }
}
const check = (ms) => { clearTimeout(t); t = setTimeout(() => set(prefs.hush() && playing()), ms); };
const see = (e) => { if (e.target?.dataset && 'magimusic' in e.target.dataset) check(playing() ? 120 : 1600); };
for (const n of ['play', 'playing', 'pause', 'ended', 'emptied']) document.addEventListener(n, see, true);
prefs.on('bgmHush', () => check(0));

/** いま、ゲームの曲を消すか */
export const hush = () => now;
/** 変わったときに fn(消すか)。返り値で外す */
export function onChange(fn) { subs.add(fn); return () => subs.delete(fn); }

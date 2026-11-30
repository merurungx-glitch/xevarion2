// XEVARION II — サーバーの時刻（端末の時計のずれをなくす・Firebase の .info/serverTimeOffset）
// ・見張りは1つだけ（はじめて呼ばれたときに始める）。手元の試験（裏方 local）ではずれ 0＝端末の時計
// ・使うところ：部屋（core/rooms.js）・ログボやミッションの日付（core/daily.js）・アプリの X2.now()
// ★ rooms.js から分けた（2026-11-24）：daily.js は起動で読むので、部屋のしくみまで起動で読まないように
import { backend } from './backend/index.js';
import { IS_DEV } from './config.js';

// ★ 2026-11-30 手元の試験だけ：localStorage の x2dev.clock（ミリ秒）だけ時計を進める（誕生日・季節の日・ログボの日付を試す）。公開版では読まない
const devSkew = () => { if (!IS_DEV) return 0; try { return Number(localStorage.getItem('x2dev.clock')) || 0; } catch { return 0; } };

let skew = 0;
let skewP = null;
export function serverNow() {
  if (!skewP) skewP = backend().then((be) => { if (be.rt.offset) be.rt.offset((ms) => { skew = Number(ms) || 0; }); }).catch(() => {});
  return Date.now() + skew + devSkew();
}

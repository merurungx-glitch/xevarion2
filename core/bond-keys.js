// XEVARION II — なかよし度・誕生日の記録のキー（★ 2026-11-30 段階3）
// ・キーは同期の最初の読みこみより前に登録する（boot.js がこのファイルを読む）。中身の決まりとセリフは core/bond.js・core/lines-data.js
//   （起動の読みこみを軽くするため、キーだけ分けた＝bond.js とセリフはホームなどを開いたときに読む）
//     bond     counter … ポイント（もとの子の id ごと・2台で同時に増やしても消えない）
//     bondDay  lww     … 今日の上限の数え { d, talk, bd, login, app, pb }
//     bondGot  flags   … 'title:<id>'（称号「○○の親友」）・'letter:<id>'（Lv.10 の手紙を読んだ）
//     bday     lww     … あなたの誕生日 { m, d }
//     greetSeen（この端末だけ）… ホームのあいさつを出した時間帯
import * as store from './store.js';

store.define('bond', { kind: 'counter' });
store.define('bondDay', { kind: 'lww', def: null });
store.define('bondGot', { kind: 'flags' });
store.define('bday', { kind: 'lww', def: null });
store.define('greetSeen', { scope: 'device', sync: false });

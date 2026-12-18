// XEVARION II — 全体の設定（版・どこで動いているか・Firebase）

/** 画面の版（タイトルの VER・メニュー）。★ 2026-11-26 から版を出すたびに上げる：新しい機能が入る版＝2つ目（0.2.0→0.3.0）・直しだけ＝3つ目（0.2.0→0.2.1）・β版を終えるとき 1.0.0。
 *  上げ忘れは tools/release.py が止める（前に送った版と比べる）。0.1.0＝β版の公開〜2026-11-25-2 */
export const VERSION = '1.14.0';   // 2026-12-19：MagiBurst II（試用版）・共通のレベル（core/level.js）・育成素材セット・ホームのバナー・MagiLex 標準セット1〜4の関連問題 120問 ほか
// 1.13.0＝2026-12-18-1 XEVARION HALF ANNIVERSARY（特設ページ・記念プレゼント・記念ログボ・スタンプラリー）・MagiLex 化学の新しい標準セット1〜4と苦手診断 β・問題中のスクロールの直し・MagiGuraPlate に試用版の印
// 1.12.1＝2026-12-17-2 ロード画面のキャラが出ないのを直した・お知らせの板にデベロッパーノートのタブ　★ 1.12.0＝2026-12-17-1 新キャラ 結月:Christmas・柚葉と愛菜:Christmas の新しい絵（試用版）・MagiCadenza のカノンと調整・MagiLex 地理・Windows の電力ほか
// 前の版：'1.9.0';   // 2026-12-14-1 MagiLex に新しい科目「国語」（基礎セット1〜5・134問）・iPhone でタイトル動画が自動で始まらなかったのを直した
// 1.8.0＝2026-12-10-1 ホームのステージ（相談ボード 第9回 案A）・ガチャの全画面スライド（案1）・細い左のメニュー・タイトル動画・GRAND DEBUT の新しいバナー・MagiQuiz に基礎セット6 と山手線ボーナス・MagiLex のメモ
// 1.7.0＝2026-12-09-1 更新とオフラインの作り直し（全部そろってから入れかわる）・ロード画面・ゴールド／シルバーチケット・ホームにショップ・期間限定ガチャに恒常キャラ 4%・MagiLex 物理の標準に 43問
// 1.6.0＝2026-12-08-1 MagiLex に英語 208問・物理の基礎 267問・式を組み立てて答える・MagiQuiz に 156問・丸い文字
// 1.5.0＝2026-12-07-1 MagiLex の難易度を5段階に（標準→応用・基礎→標準）・新しい基礎セット1〜6（化学の改題 266問）・iPhone の上のバー・前の問いの答え・セットの始め方・一覧の位置・iPad の手書きメモを軽く・ジェフ千葉 3,000 XEVA。前は 1.4.0（2026-12-03-1・MagiLex に物理）
// 0.7.0＝2026-11-30-3 段階3（なかよし度・誕生日・時間と季節のあいさつ・アプリで応援）・MagiYacht の1回モード／落ち方／歴代・MagiDerby の先取り・オービットの絵・ピックアップ
// 0.6.0＝2026-11-30-2 第8回：ガチャの演出（C グランド・カード）・ガチャ画面（案1 ショーケース）・オービットのクリスタル・初代風カラフルの下のバー
// 0.5.0＝2026-11-30-1 ガチャのピックアップ・絞り込みの板・MagiDerby の注目馬・ロビーの画質・パートナーが止まる直し・アプリの顔の角丸
// 0.3.0＝2026-11-28 新しいロゴ・アプリとして入れる・合言葉の変更・更新とダウンロード・公式サイトを中で
/** 配った版（tools/release.py が release/ に書き出すときに入れる）。src のままは 'dev'＝Service Worker を使わない（直したものがいつもそのまま出る） */
export const BUILD = '2026-12-19-1';

const host = location.hostname;
/** 手元（localhost）で動いているか。★ 手元では本物のデータに書かない（試験用の置き場を使う） */
export const IS_DEV = host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host.endsWith('.localhost');

/** 保存のキーの頭（同じ GitHub Pages に置く初代 XEVARION・XEVORA・XEVARIX と混ざらないように） */
export const KEY = 'x2.';

/** 使う裏方：手元＝local（この端末の中だけで動く試験用）／公開＝firebase */
export const BACKEND = IS_DEV ? 'local' : 'firebase';

export const FIREBASE = {
  sdk: '12.16.0', // ★ 版は1つに固定（変えるときはここだけ）
  config: {
    apiKey: 'AIzaSyCBELmwYmF1ABvxt2GHLIoSessSeYF34Aw',
    authDomain: 'xevarion2.firebaseapp.com',
    databaseURL: 'https://xevarion2-default-rtdb.asia-southeast1.firebasedatabase.app',
    projectId: 'xevarion2',
    storageBucket: 'xevarion2.firebasestorage.app',
    messagingSenderId: '160668199047',
    appId: '1:160668199047:web:54c3359f5553beb181b022',
    measurementId: 'G-998TCK4TEP',
  },
};

/** 初代 XEVARION のアカウントの置き場（はじまり特典の確認のときだけ・読むだけ＝docs/decisions.md「基本」の例外）。手元（localhost）では読まない */
export const OLD_ACCOUNTS = 'https://xevarion-account-default-rtdb.asia-southeast1.firebasedatabase.app';

/** ID＋合言葉を Firebase の「メール／パスワード」で使うための、中だけのメールの形（メールは送らない） */
export const ID_MAIL_DOMAIN = 'id.xevarion2.example';

export const ID_RULE = /^[a-z0-9_]{3,16}$/;
export const PASS_MIN = 6;
export const NAME_MAX = 12;

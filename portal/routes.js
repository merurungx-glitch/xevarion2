// XEVARION II — 画面の一覧（public＝サインインしなくても開ける・tab＝下のタブに出る画面・sub＝タブの画面から開く奥の画面）
export const ROUTES = {
  title: { public: true, load: () => import('./title.js') },
  auth: { public: true, load: () => import('./auth.js') },
  first: { load: () => import('./first.js') },
  home: { tab: 'home', load: () => import('./home.js') },
  apps: { tab: 'apps', load: () => import('./apps.js') },
  gacha: { tab: 'gacha', load: () => import('./gacha.js') },
  chara: { tab: 'chara', load: () => import('./chara.js') },
  menu: { tab: 'menu', load: () => import('./menu.js') },
  shop: { tab: 'home', sub: true, load: () => import('./shop.js') }, // ★ 2026-12-09 ショップ（ホームから・#/shop/gold・#/shop/silver）
  lobby: { load: () => import('./lobby.js') },
  event: { tab: 'home', sub: true, load: () => import('./event.js') }, // ★ 2026-12-15 月替わりのイベント（ホームの右の列「イベント」から）
  half: { tab: 'home', sub: true, load: () => import('./half.js') }, // ★ 2026-12-17 XEVARION HALF ANNIVERSARY の特設ページ（ホームの右の列「HALF」から）
  profile: { load: () => import('./profile.js') }, // ★ 2026-12-01 段階4：ID カード・称号と実績（#/profile・/title・/rec）
  admin: { load: () => import('./admin.js') }, // 運営の管理画面（運営のアカウントだけ・メニューの「運営」から）
  app: { app: true, load: () => import('./app-host.js') }, // #/app/<id>（アプリの窓）
};

/**
 * アプリの台帳。path があるものは移しかえずみ（#/app/<id> で開く）。無いものは「準備中」
 * bg＝アプリの地の色（開いているあいだの html の色・iPhone の下の帯）・roomMax＝部屋（X2.rooms）の人数の上限（無ければ 6）
 * earnCap＝X2.earn の1回の上限を広げる（MagiDerby の払い戻しは実際の払戻金どおり＝1 XEVA＝1円・1レース 100,000 XEVA まで買える）
 */
export const APPS = [
  { id: 'lex', name: 'MagiLex', path: 'apps/lex/index.html', bg: '#ffffff', mark: '苦手診断' },   // ★ 2026-12-21 ご指定「苦手診断ができることを知らせる簡単なマーク」
  { id: 'quiz', name: 'MagiQuiz', path: 'apps/quiz/index.html', bg: '#6704dc', roomMax: 4 },
  { id: 'derby', name: 'MagiDerby', path: 'apps/derby/index.html', bg: '#eef3ee', earnCap: { xeva: 1e12 } },
  { id: 'shift', name: 'MagiShift', path: 'apps/shift/index.html', bg: '#f5f7fc' },
  { id: 'chain', name: 'MagiChainParty', short: 'ChainParty', path: 'apps/chainparty/index.html', bg: '#f6f7fd' },
  { id: 'gura', name: 'MagiGuraPlate', short: 'GuraPlate', path: 'apps/guraplate/index.html', bg: '#090b1c', trial: true },   // ★ 12-17 ご指定「MagiGuraPlate にも試用版のマーク」
  { id: 'yacht', name: 'MagiYacht', path: 'apps/yacht/index.html', bg: '#0c2c8c' },
  // ★ 2026-12-15 新作の試作（キャラをはじいて戦う音楽RPG・docs/magicadenza-plan.md）
  { id: 'cadenza', name: 'MagiCadenza', short: 'Cadenza', path: 'apps/cadenza/index.html', bg: '#1a2470', trial: true },   // ★ 12-15 試用版の札（trial）
  { id: 'burst', name: 'MagiBurst II', short: 'MagiBurst', path: 'apps/burst/index.html', bg: '#14123f', roomMax: 4 },   // ★ 2026-12-18 docs/magiburst2-plan.md（★ 12-26 ご指定で「試用版」の札を外した）
  { id: 'link', name: 'MagiLink', path: 'apps/link/index.html', bg: '#fff', tool: true },   // ★ 12-24 友だちとのメッセージ
  { id: 'music', name: 'MagiMusic', path: 'apps/music/index.html', bg: '#fff', tool: true },
  { id: 'xevynar', name: 'XEVYNAR', path: 'apps/xevynar/index.html', bg: '#070a2a', tool: true },
];
export const appById = (id) => APPS.find((a) => a.id === id) || null;
/** 公式サイト（src/sites/<id>/・2026-11-24）。サイトはサインインなしでも見られるふつうのページ
 *  ★ 2026-11-28 ご指定「NGX と ISHIDA Production のサイトは、ほかのアプリと同じくアプリ内で開くように」：
 *    前は新しいタブ（ブラウザ）で開いていた → アプリと同じ窓（#/app/<id>・iframe）で開く。サイトの中の src/sites/embed.js が
 *    窓の中のときだけ「もどる」を出し、II へのリンク（../../index.html#/…）を II の画面の切りかえにする。site: true はミッションに数えない */
export const SITES = [
  { id: 'ngx', name: 'NGX', url: 'sites/ngx/', path: 'sites/ngx/index.html', bg: '#f5f5f7', site: true },
  { id: 'ishida', name: 'ISHIDA Production', url: 'sites/ishida/', path: 'sites/ishida/index.html', bg: '#0f1730', site: true },
];
export const siteById = (id) => SITES.find((s) => s.id === id) || null;

// XEVARION II — ロビー（テラス＋動くキャラ）
// ★ 2026-11-25 第7回 M2：完凸を待たずに、持っている子ならだれでも会える。キャラは portal/live.js で動く
//   （呼吸・髪・スカート・頭・胸・重心・押すとはずんで話す＝初代の完凸ロビーと同じしくみ）。背景は LD背景（テラス）
// ★ 同日ご指定：凸で見た目は変えない（完凸の金の光・きらきら・完凸バナーのボタンはやめた。完凸はアイコンが光るだけ）
//   ロビーはホームのメインを大きく見る場所＝LD（全身・背景なし）の絵を使う数少ない画面
// ★ 省電力では止めた絵。見えていない・1分さわらないときは止める（live.js）
// ★ 2026-11-30 段階3：入ったときは時間と季節のあいさつ（誕生日は特別なあいさつ）・押すとなかよし度（話す ＋1・誕生日 ＋10）
//   なかよし度 Lv.7 から、ときどき特別な動き（照れる＝首をかしげて身をよせる・手をふる＝うれしそうに体をゆらす）＋ 小さな印
import { t, addWords } from '../core/i18n.js';
import * as chara from '../core/chara.js';
import { ico } from '../ui/icons.js';
import { esc, loadCSS, preload } from '../ui/dom.js';
import * as router from '../core/router.js';
import { ROUTES } from './routes.js';
import * as bond from '../core/bond.js';
import { gainFx, emote } from './bond-ui.js';
import { sayHTML } from '../ui/say.js';   // セリフの吹き出し（<x-say>）
import { sceneNow, swapPic } from './scene-bg.js';   // ★ 2026-12-28 時間帯とお正月の景色（ホームと同じ）
import * as prefs from '../core/prefs.js';

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'lobby.tap': 'タップで話す',
  'lobby.lock': 'まだ会っていない子です（ガチャで会えます）',
  'lobby.info': 'キャラ詳細',
});

const LAND = matchMedia('(orientation: landscape) and (min-width: 700px)');   // 横長の絵を使う幅（下の夜のテラスと同じ）
// ★ 2026-12-15 美月（クリスマス）の LIVE β は夜のテラス（縦＝940・横＝1672。lobby.css の .lb-night）

export async function mount(el, { params, go }) {
  el.classList.add('lb');
  // ★ 2026-11-29 ご指定「キャラタブでロビーで会うを押して戻ると、ホームタブに行く」→ 開く前の画面にもどる
  //   （キャラの詳細から開いたらキャラの詳細・ホームからならホーム。II の画面から開いたなら履歴をもどる＝ブラウザの「戻る」と同じ。直接開いたならホームへ）
  const from = router.currentName();
  await loadCSS('portal/lobby.css');   // ロビーの見た目（起動では読まない・2026-12-03）
  const back = () => { if (ROUTES[from]?.tab) history.back(); else go('home', { replace: true }); };
  const id = params[0] || chara.partner()?.id;
  const c = chara.byId(id);
  if (!c || !chara.owned(id)) {
    el.innerHTML = `<div class="p-stars"></div><div class="lb-top"><button type="button" data-back aria-label="${t('btn.back')}">${ico('back')}</button><b>${t('lobby.lock')}</b></div>`;
    el.querySelector('[data-back]').addEventListener('click', back);
    return;
  }
  el.style.setProperty('--lb-c', `var(--${c.el})`);
  const rich = chara.liveBetaOk(id);   // LIVE β（ロビー設定で ON／OFF）
  const night = id.endsWith('-xmas');   // ★ 2026-12-22 クリスマスの3人とも夜のテラス
  el.classList.toggle('lb-night', night);
  el.innerHTML = `
    ${night ? '' : '<div class="lb-bg"><img alt="" decoding="async"></div>'}<div class="lb-stage"><img class="still" src="${chara.art(id, 'full-1024')}" alt="${esc(c.name)}"></div>
    <div class="lb-top">
      <button type="button" data-back aria-label="${t('btn.back')}">${ico('back')}</button>
      <b>${esc(c.name)}${bond.isBirthday(id) ? ' <i class="lb-cake" role="img" aria-label="誕生日">🎂</i>' : ''}</b>
      ${chara.ART_WIP.has(id) ? `<em class="wip">${chara.WIP_LABEL}</em>` : ''}<em class="lvb" hidden>LIVE β</em>
      <button type="button" class="lb-info" data-info>${t('lobby.info')}${ico('next')}</button>
    </div>
    <x-say class="lb-bubble" tail="top" at=".6" aria-live="polite"></x-say>
    <div class="lb-hint">${t('lobby.tap')}</div>`;
  const stage = el.querySelector('.lb-stage');
  const bg = el.querySelector('.lb-bg');
  const paintBg = () => { if (!bg) return; const w = LAND.matches, s = sceneNow(w); el.dataset.time = s.time; el.classList.toggle('ny', s.ny); swapPic(bg, s.src, w); };
  paintBg();
  const bgT = bg ? setInterval(paintBg, 60e3) : 0;
  LAND.addEventListener('change', paintBg);
  const offDay = prefs.on('homeDay', paintBg);
  const bubble = el.querySelector('.lb-bubble');
  let live = null, gone = false, hideT = 0;
  // ★ 2026-12-24 ご報告「ロビーでたまにキャラが出ない」：大きい絵（full-1672）が届くまで何も出ず、読めないと出ないままだった
  //   → ホームと同じ絵（full-1024・起動のときに保存ずみ）をすぐ出して、大きい絵は届いてから入れかえる。読めなかったら1回だけ読み直す
  const still = stage.querySelector('.still');
  still.addEventListener('error', () => setTimeout(() => { if (!gone) still.src = chara.art(id, 'full-1024') + '?r=1'; }, 800), { once: true });
  preload(chara.art(id, 'full-1672')).then((im) => { if (!gone && im.naturalWidth) still.src = im.src; });
  import('./live.js').then((L) => {
    if (gone) return;
    live = L.mountLive(stage, id, {
      view: 'normal', padT: 70, padB: 96, grid: 8, tex: 'full-1672', rich,
      onRich: (on) => el.querySelector('.lvb')?.toggleAttribute('hidden', !on),   // ★ 2026-12-14 美月の新しい動き（LIVE β）
    });   // ★ 2026-11-30 ロビーはいただいた絵の大きさそのまま（画質）
  }).catch((e) => console.warn('live', e));

  const say = (text) => {
    bubble.innerHTML = sayHTML(text || bond.talkLine(id));
    bubble.classList.add('show');
    clearTimeout(hideT);
    hideT = setTimeout(() => bubble.classList.remove('show'), 5200);
  };
  let mo = 'wave', talkN = 0;
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-back]')) { back(); return; }
    if (e.target.closest('[data-info]')) { go('chara/' + id); return; }   // ★ 2026-12-28 ホームのサブからロビーへ来るようになったので、ここからキャラ詳細へ
    const r = bond.talk(id);
    let line = '';
    if (live && live.hitAt(e.clientX, e.clientY)) {
      // ★ 2026-12-14 美月（LIVE β）：押すたびに仕草（ほほえみ→ウインク→潮風→照れる）。セリフは仕草のものと、なかよし度のものを交互に（誕生日の特別なセリフは必ず）
      const cu = live.isRich() ? live.cue('next') : null;
      if (cu) {
        if (cu.id === 'shy') emote(el, 'shy');
        if (!(r && (r.bdayFirst || r.pbFirst)) && talkN++ % 2 === 0) line = cu.line;
      } else if (bond.level(id) >= 7 && Math.random() < 0.4) { mo = mo === 'shy' ? 'wave' : 'shy'; live.motion(mo); emote(el, mo); }
      else live.poke(2400);
    }
    say(line || bond.talkLine(id, r));
    if (r && r.gain) gainFx(el, r.gain, { x: 50, y: 22 });
  });
  // はじめに1回あいさつ（時間・季節・誕生日）
  const helloT = setTimeout(() => { live?.cue('welcome'); say(bond.greetLine(id, { main: chara.partner()?.id === id })); }, 700);   // ★ 2026-12-14 美月（LIVE β）は「おかえり」の仕草
  return () => { gone = true; clearTimeout(hideT); clearTimeout(helloT); clearInterval(bgT); LAND.removeEventListener('change', paintBg); offDay(); live?.destroy(); };
}

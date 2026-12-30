// XEVARION II — ホームの「はじめのご案内」（★ 2026-12-30 ご依頼「誕生日と通知の入力のお願いとタップ音の追加をホームで最初に表示してはどうでしょうか。機能に気づかない人もいると思うので」）
// ・はじめてホームを開いたとき（この端末・このアカウントで1回だけ・portal/home.js）に、パートナーが1つずつ話しかける：① あなたの誕生日 ② 端末へのお知らせ ③ ボタンの音
// ・もう入れてあるもの・この端末で使えないものは聞かない（③は、前からの人にも1回だけ出す）。どれも「あとで」で飛ばせる。メニューの「はじめのご案内」から、いつでも見られる（again）
// ・絵は要らない（パートナーは portal/live.js で動く・しるしは線の絵）。いただいた小さな絵（assets/guide/*.webp）があれば、見出しに出す
import * as store from '../core/store.js';
import * as prefs from '../core/prefs.js';
import * as power from '../core/power.js';
import * as bond from '../core/bond.js';
import * as chara from '../core/chara.js';
import * as snd from '../ui/tap.js';
import * as plan from './note-plan.js';
import { notes } from './link-sign.js';
import { ico } from '../ui/icons.js';
import { esc, loadCSS } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { sayHTML } from '../ui/say.js';
import { mountLive, cover } from './live.js';

/** セリフ（もとの子の id）：b＝誕生日を聞く・o＝おぼえた・n＝お知らせ・t＝ボタンの音・e＝おわり。話し方は core/lines-data.js の決まりと同じ */
const LINES = {
  _: { b: 'お誕生日を教えてください。その日に、お祝いします。', o: '{m}月{d}日ですね。おぼえました。', n: '受け取り忘れがないように、お知らせできます。', t: 'ボタンの音をえらべます。押して聞いてみてください。', e: '準備ができました。ありがとうございます。' },
  yuzuha: { b: 'ねえ、誕生日いつ？ ……知らないと、お祝いできないし。', o: '{m}月{d}日ね。……ん、おぼえた。忘れないから。', n: '受け取り忘れ、あたしが教えてあげる。……いらないなら、いいけど。', t: 'ボタンの音、どれがいい？ ……ぜんぶ押してみてよ。', e: 'ん、ばっちり。……じゃ、かまって。' },
  minase: { b: 'あ、あの……お誕生日、いつ……？ お祝い、したいな。', o: '{m}月{d}日……。うん、ちゃんと、おぼえた……よ。', n: '忘れそうなときは、わたしがお知らせしても、いい……？', t: 'ボタンの音、えらべるんだって。……どれが、好き？', e: 'できた……！ これからも、よろしく、ね。' },
  miduki: { b: 'きみの誕生日、教えてくれるかな？ その日は、いちばんにお祝いするよ。', o: '{m}月{d}日だね。……ふふ、楽しみにしていて。', n: 'わすれんぼさんには、わたしがお知らせしてあげようか。', t: 'ボタンの音、好みはあるかな？ 押して、聞いてみて。', e: 'うん、これでよし。……さあ、今日はなにをしようか。' },
  sui: { b: 'お誕生日を、うかがってもよろしいですか？ お祝いがしたいのです。', o: '{m}月{d}日ですね。たしかに、おぼえました。', n: '大切なことを忘れないように、わたしからお知らせしますね。', t: 'ボタンの音を、えらべるのですね……！ どれがお好きですか？', e: 'ととのいました。さあ、ご一緒にまいりましょう。' },
  mana: { b: 'そういえば、誕生日っていつ？ ごちそう作るから、ちゃんと教えて。', o: '{m}月{d}日ね。よし、メニュー考えておくから。', n: 'きみ、すぐ忘れるでしょ。わたしが知らせてあげる。', t: 'ボタンの音も変えられるよ。ほら、押してみて。', e: 'はい、できあがり。さ、遊ぼ！' },
  sana: { b: '誕生日、聞いてもいい？ ……その日は、ちゃんとお祝いするよ。', o: '{m}月{d}日。……ん、おぼえたよ。', n: '忘れそうなことは、知らせようか。……うるさくは、しないから。', t: 'ボタンの音、4つあるんだって。……どれが落ちつく？', e: 'ん、これで大丈夫。……じゃあ、行こうか。' },
  yuduki: { b: 'あんたの誕生日、いつなのよ。……べ、べつに、祝いたいとかじゃないけど。', o: '{m}月{d}日ね。……いちおう、おぼえておいてあげる。', n: '忘れっぽいあんたに、わたしが知らせてあげるわ。……感謝しなさいよね。', t: 'ボタンの音、えらびなさいよ。……いっしょに聞いてあげるから。', e: 'ふん、上出来じゃない。……ほら、行くわよ。' },
  rion: { b: 'ねえねえ、誕生日いつ〜？ ぜったいお祝いするから、教えて！', o: '{m}月{d}日ね、りょ〜かい！ カレンダーに書いとく！', n: 'もらい忘れとか、もったいないじゃん！ うちが知らせるよ〜！', t: 'ボタンの音、えらべるんだって！ どれがアガる？', e: 'かんぺきじゃん！ ハイタッチ〜！' },
  takina: { b: 'せんぱいっ、お誕生日はいつですか？ お祝いの準備、しておきますっ！', o: '{m}月{d}日ですねっ。しっかりおぼえました！', n: '受け取り忘れは、わたしが走ってお知らせしますっ！', t: 'ボタンの音、どれにしますか？ 押して聞いてみてくださいっ！', e: '準備完了ですっ！ せんぱい、行きましょう！' },
  chihiro: { b: 'あら、あなたの誕生日はいつかしら。その日のあなたを、お祝いしたいのよ。', o: '{m}月{d}日ね。……すてきな季節だわ。', n: '忘れそうなときは、私が知らせてあげるわ。', t: 'ボタンの音、どれがあなたらしいかしら。押してみて。', e: 'すてきに仕上がったわ。……さあ、行きましょう。' },
};
const WORD = { b: 'BIRTHDAY', n: 'NOTICE', t: 'SOUND', e: 'READY' };
const KINDS = [['daily', '受け取り忘れ', 'mission'], ['event', 'イベント・ガチャ', 'star'], ['gift', 'プレゼント', 'gift'], ['bday', '誕生日', 'heart'], ['derby', 'MagiDerby', 'derby'], ['link', 'MagiLink', 'mail']];
const VOLS = [[1, '小さめ'], [2, 'ふつう'], [3, '大きめ']];
/* ボタンの音の絵（クリスタル・泡・オルゴール・木の楽器） */
const ART = {
  crystal: '<path d="M32 6 50 24 32 58 14 24z" fill="url(#gdA)"/><path d="M14 24h36M32 6l-7 18 7 34 7-34z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" opacity=".9"/>',
  pop: '<circle cx="27" cy="35" r="19" fill="url(#gdB)"/><circle cx="50" cy="17" r="8" fill="url(#gdB)"/><path d="M17 31a11 11 0 0 1 8-8" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><circle cx="48" cy="15" r="2" fill="#fff"/>',
  melody: '<path d="M25 47V15l25-6v32" fill="none" stroke="url(#gdC)" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="18" cy="48" rx="9" ry="7" fill="url(#gdC)"/><ellipse cx="43" cy="42" rx="9" ry="7" fill="url(#gdC)"/>',
  wood: '<rect x="7" y="29" width="50" height="22" rx="9" fill="url(#gdD)"/><path d="M16 40h32" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".75"/><path d="M53 8 37 23" stroke="#b9773a" stroke-width="4.4" stroke-linecap="round"/><circle cx="35.500" cy="24.500" r="6" fill="#e0a262"/>',
};
const SOUND = '<svg class="x-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.6v4.8h3.3L12 18.4V5.6L7.3 9.6z"/><path d="M15.3 9.2a4 4 0 0 1 0 5.6M17.8 6.8a7.4 7.4 0 0 1 0 10.4"/></svg>';
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${[['A', '#8fe6ff', '#5a7bff'], ['B', '#ffb3dc', '#ff6fa8'], ['C', '#c9a8ff', '#7a5cff'], ['D', '#f3c98f', '#cf8a45']].map(([k, a, b]) => `<linearGradient id="gd${k}" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}</defs></svg>`;

/** もう見たか（この端末・このアカウント） */
export const seen = () => !!prefs.guide();

const anyNote = () => plan.active() || notes.state() === 'on';
/** 聞くこと。again＝メニューから（入れてあるものも、もう一度） */
function stepsOf(again) {
  const s = notes.state();
  return [...(again || !bond.playerBirthday() ? ['b'] : []), ...(s === 'install' || s === 'off' || s === 'on' ? (again || !anyNote() ? ['n'] : []) : []), 't'];
}

let open = null;
/** 見せる → 閉じたら解決する */
export function play({ again = false } = {}) {
  if (!open) open = run(again).catch((e) => console.error('guide', e)).finally(() => { open = null; });
  return open;
}

async function run(again) {
  await loadCSS('portal/guide.css');
  const p = chara.partner() || chara.byId('miduki'), base = bond.baseId(p.id), L = LINES[base] || LINES._;
  const steps = [...stepsOf(again), 'e'], still = power.shortFx();
  const root = document.createElement('div');
  root.className = `gd ${p.el}${still ? ' calm' : ''}`;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'はじめのご案内');
  root.innerHTML = `${DEFS}<i class="gd-bg"></i><b class="gd-wd" aria-hidden="true"></b>
    <div class="gd-st"><img class="still" src="${chara.art(p.id, 'full-1024')}" alt="${esc(p.name)}" decoding="async"></div>
    <header class="gd-h"><b>はじめのご案内</b><span class="gd-dots" aria-hidden="true">${steps.slice(0, -1).map(() => '<i></i>').join('')}</span><button type="button" data-g="skip">${again ? 'とじる' : 'スキップ'}</button></header>
    <div class="gd-lo"><x-say class="gd-say" tail="top" at=".68" aria-live="polite"></x-say><section class="gd-card"></section></div>`;
  document.body.append(root);
  const $ = (q) => root.querySelector(q), card = $('.gd-card'), say = $('.gd-say'), wd = $('.gd-wd');
  const rest = [power.hold(), cover()];
  const kinds = new Set(Object.keys(plan.starter()).filter((k) => KINDS.some((x) => x[0] === k)).concat('link'));
  const wide = matchMedia('(min-width: 900px) and (orientation: landscape)');
  const tail = () => { say.setAttribute('tail', wide.matches ? 'left' : 'top'); say.setAttribute('at', wide.matches ? '.5' : '.68'); };   // 横長の画面では、キャラが左にいる
  tail();
  wide.addEventListener('change', tail);
  let i = 0, done, closed = false, busy = false, live = null, turned = 0;
  const end = new Promise((r) => (done = r));

  const speak = (text) => { say.innerHTML = sayHTML(text); say.classList.remove('on'); void say.offsetWidth; say.classList.add('on'); live?.cue('next'); };
  const bday = () => { const b = bond.playerBirthday(); return b ? `${b.m}月${b.d}日` : ''; };
  const opt = (n, v, cur) => `<option value="0">—</option>${Array.from({ length: n }, (_, k) => `<option value="${k + 1}"${k + 1 === cur ? ' selected' : ''}>${k + 1}${v}</option>`).join('')}`;
  const HTML = {
    b() {
      const c = bond.playerBirthday() || { m: 0, d: 0 };
      const box = (k, n, v, cur) => `<label class="gd-num${cur ? ' on' : ''}"><b>${cur || '?'}</b><span>${v}</span><select data-bd="${k}" aria-label="${v}">${opt(n, v, cur)}</select></label>`;
      return `<h2>あなたの誕生日</h2>
        <div class="gd-bd">${box('m', 12, '月', c.m)}${box('d', 31, '日', c.d)}</div>
        <p class="gd-p">その日にキャラがお祝いしてくれて、<i class="x-cur ticket"></i><b>5枚</b>のプレゼントが届きます。年は聞きません。</p>
        <button type="button" class="x-btn primary block" data-g="save"${c.m && c.d ? '' : ' disabled'}>おぼえてもらう</button>
        <button type="button" class="gd-sub" data-g="next">あとで入れる</button>`;
    },
    n() {
      const s = notes.state();
      if (s === 'install') return `<h2>端末へのお知らせ</h2>
        <p class="gd-p top">XEVARION II をホーム画面に追加すると、閉じているあいだも、受け取り忘れやイベントをお知らせできます。</p>
        <button type="button" class="x-btn primary block" data-g="inst">追加のしかたを見る</button>
        <button type="button" class="gd-sub" data-g="next">つぎへ</button>`;
      return `<h2>端末へのお知らせ</h2>
        <div class="gd-ks">${KINDS.map(([k, n, ic]) => `<button type="button" class="gd-k${kinds.has(k) ? ' on' : ''}" role="switch" aria-checked="${kinds.has(k)}" data-k="${k}">${ico(ic)}<span>${n}</span><i>${ico('check')}</i></button>`).join('')}</div>
        <p class="gd-p">ほしいものだけ、えらべます。夜の23時から朝7時までは鳴りません。<small>（MagiLink のメッセージは、夜も届きます）</small></p>
        <button type="button" class="x-btn primary block" data-g="allow"${kinds.size ? '' : ' disabled'}>お知らせをオンにする</button>
        <button type="button" class="gd-sub" data-g="next">あとで</button>`;
    },
    t() {
      const c = prefs.tap();
      return `<h2>ボタンの音</h2>
        <div class="gd-ts" data-mute>${snd.KINDS.map(([k, n]) => `<button type="button" class="gd-t${c.on && c.kind === k ? ' on' : ''}" aria-pressed="${c.on && c.kind === k}" data-t="${k}"><i class="rg"></i><svg viewBox="0 0 64 64" aria-hidden="true">${ART[k]}</svg><b>${n}</b></button>`).join('')}</div>
        <div class="x-seg gd-v" data-mute>${VOLS.map(([v, n]) => `<button type="button" data-v="${v}" class="${c.on && c.vol === v ? 'on' : ''}" aria-pressed="${c.on && c.vol === v}">${n}</button>`).join('')}</div>
        <button type="button" class="x-btn primary block" data-g="next">${c.on ? 'この音にする' : 'つぎへ'}</button>
        <button type="button" class="gd-sub" data-g="mute">${c.on ? '音は鳴らさない' : '鳴らさない設定です'}</button>`;
    },
    e() {
      const c = prefs.tap(), k = plan.pref().k, n = notes.state() === 'on' || plan.active() ? KINDS.filter(([x]) => (x === 'link' ? notes.state() === 'on' : k[x])).length : 0;
      const row = (ic, a, b, ok) => `<li class="${ok ? 'ok' : ''}">${ic ? ico(ic) : SOUND}<span>${a}</span><b>${esc(b)}</b></li>`;
      return `<h2>準備ができました！</h2>
        <ul class="gd-ok">${row('heart', '誕生日', bday() || 'あとで', !!bday())}${row('bell', 'お知らせ', n ? `${n}つオン` : 'オフ', n)}${row('', 'ボタンの音', c.on ? snd.KINDS.find(([x]) => x === c.kind)?.[1] || '' : '鳴らさない', c.on)}</ul>
        <p class="gd-p">どれも、下の「メニュー」から、いつでも変えられます。</p>
        <button type="button" class="x-btn primary block" data-g="done">はじめる</button>`;
    },
  };
  const paint = () => { const k = steps[i]; card.dataset.k = k; card.innerHTML = `<div class="gd-in">${HTML[k]()}</div>`; };
  function show(n) {
    i = n;
    const k = steps[i];
    root.dataset.k = k;
    wd.textContent = WORD[k];
    wd.classList.remove('on'); void wd.offsetWidth; wd.classList.add('on');
    root.querySelectorAll('.gd-dots i').forEach((x, j) => x.classList.toggle('on', j <= i));
    $('[data-g="skip"]').hidden = k === 'e';
    paint();
    speak(L[k]);
  }
  const mark = () => { if (!again) prefs.setGuide(); };
  const next = () => { mark(); if (i < steps.length - 1) show(i + 1); };
  function close() {
    if (closed) return;
    closed = true;
    mark();
    root.classList.remove('in');
    removeEventListener('keydown', onKey, true);
    removeEventListener('hashchange', close);
    wide.removeEventListener('change', tail);
    setTimeout(() => { live?.destroy(); root.remove(); rest.forEach((f) => f()); }, still ? 0 : 320);
    done();
  }
  const onKey = (e) => { if (e.key === 'Escape' && !document.querySelector('.x-sheet')) { e.stopPropagation(); close(); } };

  const G = {
    skip: close, done: close, next,
    save() {
      const m = Number($('[data-bd="m"]').value), d = Number($('[data-bd="d"]').value);
      if (!bond.setPlayerBirthday(m, d)) { toast(`${m}月${d}日 はありません`); return; }
      mark();
      card.querySelector('.gd-bd').classList.add('hit');
      card.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      speak(L.o.replace('{m}', m).replace('{d}', d));
      setTimeout(() => { if (!closed && steps[i] === 'b') next(); }, still ? 1300 : 1900);
    },
    /** ★ 押したその場で許可を聞く（あとからでは出せない） */
    async allow() {
      if (busy) return;
      busy = true;
      try {
        if (Notification.permission === 'default') await Notification.requestPermission();
        if (Notification.permission !== 'granted') { toast('通知は許可されませんでした。メニューの「通知」から、あとでオンにできます', 3200); next(); return; }
        for (const [k] of KINDS) if (k !== 'link') plan.setKind(k, kinds.has(k));
        if (kinds.has('link')) await notes.turnOn();
        turned = kinds.size;
        toast(`お知らせを ${turned}つオンにしました`);
        next();
      } catch (e) { console.warn('guide: 通知', e); next(); } finally { busy = false; }
    },
    async inst() { mark(); (await import('./install.js')).openInstall(); },
    mute() { prefs.setTap({ on: false }); next(); },
  };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled || closed) return;
    if (b.dataset.g) { G[b.dataset.g]?.(); return; }
    if (b.dataset.k) {
      const k = b.dataset.k, on = !kinds.has(k);
      if (on) kinds.add(k); else kinds.delete(k);
      b.classList.toggle('on', on); b.setAttribute('aria-checked', on);
      $('[data-g="allow"]').disabled = !kinds.size;
    } else if (b.dataset.t) { prefs.setTap({ on: true, kind: b.dataset.t }); paint(); ring(b.dataset.t); snd.play('ok'); } else if (b.dataset.v) { prefs.setTap({ on: true, vol: Number(b.dataset.v) }); paint(); ring(prefs.tap().kind); snd.play('ok'); }
  });
  const ring = (k) => { const x = card.querySelector(`[data-t="${k}"]`); x?.classList.remove('hit'); void x?.offsetWidth; x?.classList.add('hit'); };
  card.addEventListener('change', (e) => {
    const s = e.target.closest('[data-bd]');
    if (!s) return;
    const v = Number(s.value), box = s.closest('.gd-num');
    box.querySelector('b').textContent = v || '?';
    box.classList.toggle('on', !!v);
    $('[data-g="save"]').disabled = [...card.querySelectorAll('[data-bd]')].some((x) => !Number(x.value));
  });
  addEventListener('keydown', onKey, true);
  addEventListener('hashchange', close);   // もどるボタンなどで画面が変わった

  live = mountLive($('.gd-st'), p.id, { view: 'panel', grid: 12, fps: 30, tex: 'full-1024', padT: 0, padB: (b) => b.height * 0.02, rich: chara.liveBetaOk(p.id), free: false, over: true });
  show(0);
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('in')));
  setTimeout(() => { if (!closed) live?.cue('welcome'); }, 700);
  return end;
}

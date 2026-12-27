// XEVARION II — メニューの「通知」（★ 2026-12-28 ご提案「通知が必要なものに使っても（それぞれオンオフ可能）」）
// ・いちばん上＝この端末のようす（オンにする・ためしに送る）／下＝種類ごとのオンオフ。MagiLink のメッセージもここで（前からの設定と同じもの）
// ・許可の質問は、ここのボタンかスイッチを押したときにだけ出す。何を・いつ知らせるかは portal/note-plan.js
import * as plan from './note-plan.js';
import * as push from '../core/link-push.js';
import { serverNow } from '../core/clock.js';
import { notes } from './link-sign.js';
import { toast } from '../ui/toast.js';

const TOP = {
  none: ['この端末では使えません', 'このブラウザは、通知に対応していません。'],
  install: ['ホーム画面に追加すると使えます', 'iPhone・iPad では、XEVARION II をホーム画面に追加して、そのアイコンからひらくと、通知を受け取れます。'],
  blocked: ['通知が止められています', 'この端末の設定で「許可しない」になっています。iPhone・iPad は「設定 → 通知 → XEVARION II」、そのほかはブラウザの通知の設定で、許可にもどしてから、もう一度ひらいてください。'],
  ask: ['通知はオフです', '受け取り忘れや、イベントの始まり、友だちからのメッセージを、この端末にお知らせします。あとから1つずつ、オンオフできます。'],
  ok: ['通知はオフです', '使いたいものだけ、オンにできます。'],
};
const NAME = { daily: '受け取り忘れ', lex: 'MagiLex の復習', event: 'イベントとガチャ', gift: 'プレゼント', bday: '誕生日', mybd: '誕生日', derby: 'MagiDerby' };
const JST = 9 * 3600000, DAY = 86400000;
function whenText(t) {
  const d = new Date(t + JST), n = Math.floor((t + JST) / DAY) - Math.floor((serverNow() + JST) / DAY);
  return `${n === 0 ? '今日' : n === 1 ? 'あした' : `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`} ${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}
/** この端末のようす：none・install・blocked・ask（まだ聞いていない）・ok（許可ずみ） */
const perm = () => { const s = notes.state(); return s === 'on' || s === 'off' ? (Notification.permission === 'granted' ? 'ok' : 'ask') : s; };

export function mountPage(el, { icon, note }) {
  let gone = false, wait = false, last = '';
  const linkOn = () => notes.state() === 'on';
  const count = () => { const k = plan.pref().k; return (linkOn() ? 1 : 0) + plan.KINDS.filter((x) => k[x]).length; };

  function paint() {
    if (gone) return;
    const st = perm(), p = plan.pref(), can = st === 'ok' || st === 'ask', n = st === 'ok' ? count() : 0, mode = plan.modeNow();
    const next = n ? plan.upcoming(1)[0] : null;
    const [h, s] = n ? [`通知は ${n}つオンです`, next ? `つぎは ${whenText(next.t)}（${NAME[next.k] || ''}）` : 'お知らせすることができたら、届きます。'] : TOP[st];
    const sw = (r, t, small, on) => `<button type="button" class="mn-r" data-r="${r}" role="switch" aria-checked="${!!on}"${can ? '' : ' disabled'}><span class="tx"><b>${t}</b><small>${small}</small></span><i class="x-switch${on ? ' on' : ''}"></i></button>`;
    const k = (x) => st === 'ok' && !!p.k[x];
    const html = `<div class="mn-g nt-top${n ? ' on' : ''}"><i>${icon('bell')}</i><div><b>${h}</b><small>${s}</small></div>
        ${n ? '<button type="button" class="x-btn secondary small" data-do="try">ためしに送る</button>' : ''}
        ${st === 'ask' ? '<button type="button" class="x-btn primary block" data-do="all">通知をオンにする</button>' : st === 'ok' && !n ? '<button type="button" class="x-btn primary block" data-do="all">おすすめをまとめてオンにする</button>' : ''}
        ${st === 'install' ? '<button type="button" class="x-btn primary block" data-do="inst">ホーム画面への追加のしかた</button>' : ''}</div>
      <h2 class="mn-h">MagiLink</h2><div class="mn-g">
        ${sw('n-link', 'メッセージとフォロー', '友だちから届いたとき、すぐにお知らせします', st === 'ok' && linkOn())}
        ${st === 'ok' && linkOn() && push.canPush() ? sw('n-text', 'メッセージの文も出す', 'オフにすると「メッセージが届きました」とだけ出ます', push.conf().body) : ''}</div>
      <h2 class="mn-h">毎日</h2><div class="mn-g">
        ${sw('n-daily', '受け取り忘れ', 'ログインボーナスや、ミッションのごほうびが残っている日だけ', k('daily'))}
        ${sw('n-lex', 'MagiLex の復習', '復習の時期が来た問題があるとき', k('lex'))}
        <div class="mn-b" data-r="n-hour"><b>知らせる時刻</b><div class="x-seg" data-seg="hour">${plan.HOURS.map((x) => `<button type="button" data-v="${x}" class="${x === p.h ? 'on' : ''}" aria-pressed="${x === p.h}"${can ? '' : ' disabled'}>${x}時</button>`).join('')}</div></div></div>
      <h2 class="mn-h">XEVARION II</h2><div class="mn-g">
        ${sw('n-event', 'イベントとガチャ', '始まったとき・終わる前の日', k('event'))}
        ${sw('n-gift', 'プレゼント', '配布が始まったとき・受け取り期限の前の日', k('gift'))}
        ${sw('n-bday', '誕生日', '会っている子と、あなたの誕生日の朝', k('bday'))}
        ${sw('n-ver', '新しい版', `新しくできることが増えたとき（1日に1回まで）${mode === 'open' ? '。いまは準備中です' : ''}`, k('ver'))}</div>
      <h2 class="mn-h">MagiDerby</h2><div class="mn-g">
        ${sw('n-derby', 'レースと馬券', '前の日・締切の30分前（まだ買っていないとき）、終わったあと（買ったとき）', k('derby'))}</div>
      <h2 class="mn-h">夜のあいだ</h2><div class="mn-g">
        ${sw('n-night', '夜は鳴らさない', '23時〜朝7時のぶんは、朝7時にお知らせします（MagiLink のメッセージは、夜も届きます）', p.q)}</div>
      ${n ? `${note(mode === 'push' ? '通知は、XEVARION II を閉じていても届きます。時刻は、5分ほどおくれることがあります。' : mode === 'open' ? 'いまは、XEVARION II をひらいているあいだ（うしろにあるときも）に届きます。閉じているあいだの通知は、準備中です。' : '閉じているあいだも届くように、準備しています…')}
        <div class="mn-g"><button type="button" class="mn-r red" data-do="off"><span class="tx"><b>この端末の通知を、すべてオフにする</b></span></button></div>` : ''}`;
    if (html === last) return;
    last = html;
    const at = el.contains(document.activeElement) ? document.activeElement.dataset.r || document.activeElement.dataset.do : '', hl = el.querySelector('.hl'), ms = hl?.getAnimations?.()[0]?.currentTime || 0;
    el.innerHTML = html;
    const lit = hl && el.querySelector(`[data-r="${hl.dataset.r}"]`);   // さがす欄から開いた行の光は、つづきから
    if (lit) { lit.style.animationDelay = -ms + 'ms'; lit.classList.add('hl'); }
    if (at) [...el.querySelectorAll('button')].find((b) => b.dataset.r === at || b.dataset.do === at)?.focus({ preventScroll: true });
  }

  /** ★ 押したその場で呼ぶ（許可の質問は、押したときにしか出せない） */
  async function allow() {
    if (Notification.permission === 'default') await Notification.requestPermission();
    const ok = Notification.permission === 'granted';
    if (!ok) toast('通知は許可されませんでした');
    return ok;
  }
  const on = async (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled || wait) return;
    const r = b.dataset.r, d = b.dataset.do, st = perm();
    if (b.dataset.v) { plan.setHour(Number(b.dataset.v)); paint(); return; }
    if (r === 'n-night') { plan.setQuiet(!plan.pref().q); paint(); return; }
    if (d === 'inst') { (await import('./install.js')).openInstall(); return; }
    wait = true;
    try {
      if (d === 'all') {
        if (!(await allow())) return;
        plan.turnOnStarter();
        paint();
        await notes.turnOn();
        toast('通知をオンにしました');
      } else if (d === 'off') {
        plan.turnOffAll();
        await notes.turnOff();
        toast('この端末の通知を、すべてオフにしました');
      } else if (d === 'try') {
        const w = await plan.tryOne();
        toast(w ? 'ためしに1つ送りました' : '送れませんでした。電波のよいところで、もう一度どうぞ');
      } else if (r === 'n-link') {
        if (st === 'ok' && linkOn()) await notes.turnOff(); else if (await allow()) await notes.turnOn();
      } else if (r === 'n-text') {
        push.setBody(!push.conf().body);
        paint();
        await notes.ready();
      } else if (r) {
        const x = r.slice(2);
        if (st === 'ok') plan.setKind(x, !plan.pref().k[x]); else if (await allow()) plan.setKind(x, true);
      }
    } finally { wait = false; paint(); }
  };
  el.addEventListener('click', on);
  const off = plan.onChange(paint);
  const back = () => { if (!document.hidden) paint(); };   // 端末の設定で許可してもどってきた
  document.addEventListener('visibilitychange', back);
  paint();
  plan.sync();
  return () => { gone = true; off(); el.removeEventListener('click', on); document.removeEventListener('visibilitychange', back); };
}

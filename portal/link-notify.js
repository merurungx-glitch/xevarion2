// XEVARION II — MagiLink の「通知」の板（★ 2026-12-24）。許可の質問は、この板のボタンを押したときにだけ出す
import { openSheet } from '../ui/sheet.js';
import { loadCSS } from '../ui/dom.js';
import { toast } from '../ui/toast.js';
import { ico } from '../ui/icons.js';
import { notes } from './link-sign.js';
import * as push from '../core/link-push.js';

const TX = {
  none: ['この端末では使えません', 'このブラウザは通知に対応していません。未読の数は、XEVARION II をひらくと出ます。'],
  install: ['ホーム画面に追加すると使えます', 'iPhone・iPad では、XEVARION II をホーム画面に追加して、そのアイコンからひらくと、通知を受け取れます。'],
  blocked: ['通知が止められています', 'この端末の設定で、XEVARION II の通知が「許可しない」になっています。ブラウザ（iPhone・iPad は「設定 → 通知」）で許可にもどしてから、もう一度ひらいてください。'],
  off: ['通知はオフです', 'メッセージが届いたとき、この端末でお知らせします。'],
  on: ['通知はオンです', 'メッセージが届いたとき、この端末でお知らせします。'],
};
/** 通知の板。変わったら onDone() */
export async function openNotify(onDone) {
  await loadCSS('portal/link.css');
  const s = openSheet({ title: 'MagiLink の通知', body: '<div class="lkn"></div>' });
  const box = s.el.querySelector('.lkn');
  let wait = false;   // 閉じているあいだの通知を、用意しているところ
  const paint = () => {
    const st = notes.state(), c = push.conf();
    const away = push.canPush() ? (wait ? '閉じているあいだも届くように、準備しています…' : st === 'on' && !c.on ? '閉じているあいだの通知は、いま準備できませんでした。電波のよいところで、もう一度この画面をひらいてください。' : 'XEVARION II を閉じているときも届きます。')
      : 'いまは、XEVARION II をひらいているとき（裏のタブや、うしろのウィンドウにあるときも）に届きます。閉じているあいだに届いたぶんは、次にひらいたときに未読の数で分かります。';
    box.innerHTML = `<div class="lkn-st ${st === 'on' ? '' : 'off'}"><i>${ico('bell')}</i><div><b>${TX[st][0]}</b><small>${TX[st][1]}</small></div></div>
      ${st === 'off' ? '<button type="button" class="x-btn primary block lkn-go" data-k="on">通知をオンにする</button>' : ''}
      ${st === 'install' ? '<button type="button" class="x-btn primary block lkn-go" data-k="inst">ホーム画面への追加のしかた</button>' : ''}
      ${st === 'on' && push.canPush() ? `<div class="lkn-row"><span>メッセージの文も出す<small>オフにすると「メッセージが届きました」とだけ出ます</small></span><button type="button" class="lkn-sw ${c.body ? 'on' : ''}" role="switch" aria-checked="${c.body}" aria-label="メッセージの文も出す" data-k="body"></button></div>` : ''}
      ${st === 'on' ? '<button type="button" class="x-btn secondary block lkn-go" data-k="off">この端末の通知をオフにする</button>' : ''}
      ${st === 'on' || st === 'off' ? `<p class="lkn-note">${away}</p>` : ''}`;
  };
  paint();
  // 前の版（1.20.0）でオンにした端末・前の回に用意できなかった端末：ひらいたときに用意する
  if (notes.state() === 'on' && push.canPush() && !push.conf().on) { wait = true; paint(); notes.ready().catch(() => {}).then(() => { wait = false; paint(); onDone?.(); }); }
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-k]');
    if (!b || b.disabled) return;
    const k = b.dataset.k;
    b.disabled = true;
    if (k === 'on') toast((await notes.turnOn()) ? '通知をオンにしました' : '通知は許可されませんでした');
    if (k === 'off') { await notes.turnOff(); toast('この端末の通知をオフにしました'); }
    if (k === 'body') { push.setBody(!push.conf().body); await notes.ready(); }   // ★ 2026-12-28 push.refresh() だと、ミュートした相手が送信役から消えていた
    if (k === 'inst') { s.close(); (await import('./install.js')).openInstall(); return; }
    paint();
    onDone?.();
  });
  return s.closed;
}

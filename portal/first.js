// XEVARION II — 最初の10連（リリース記念のチケット10枚で・キャラが1人かならず出る）
// ★ 2026-12-14 ご指定「最初に入手できるキャラを美月に固定」：出るのは美月（core/gacha.js の FIRST_CHAR）。顔の列も美月だけ
import { t, addWords } from '../core/i18n.js';
import * as gacha from '../core/gacha.js';
import * as router from '../core/router.js';
import { byId, art, partner } from '../core/chara.js';
import { toast } from '../ui/toast.js';
import { esc, loadCSS } from '../ui/dom.js';
import { earnCard } from '../ui/earn.js';
import { showResult } from './gacha-result.js';
import * as g3 from './gacha3d.js';
import { decoHTML } from './shell.js';

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'first.kick': 'WELCOME',
  'first.title': 'ようこそ XEVARION II へ',
  'first.gift': 'リリース記念として<br>恒常ガチャチケット10枚 をプレゼント！',
  'first.lead': '最初の10連では、{name} がかならず出ます。<br>{name} があなたのパートナーになります。',
  'first.pull': '最初の10連をひく',
  'first.partner': '{name} が あなたの<br>パートナーになりました',
  'first.toHome': 'ホームへ',
  'first.toFriend': '友だちを追加する',
  'first.receive': '受け取る',
  'first.received': '受け取りました',
  'earn.release': 'リリース記念',
});

export async function mount(el, { go }) {
  el.classList.add('fs');
  if (gacha.firstTenDone()) { go('home', { replace: true }); return; }
  await loadCSS('portal/start.css');   // サインインと最初の10連の見た目（起動では読まない・2026-12-03）
  gacha.grantWelcome(); // 受け取っていなければ（1回だけ）

  el.innerHTML = `
    ${decoHTML()}
    <div class="fs-in x-scroll">
      <div class="fs-kick">${t('first.kick')}</div>
      <h1>${t('first.title')}</h1>
      <div class="fs-gift">
        <div class="fs-tix">${'<i class="x-cur ticket std"></i>'.repeat(10)}</div>
        <p>${t('first.gift')}</p>
        <button type="button" class="x-btn white small" data-recv style="margin-top:12px">${t('first.receive')}</button>
      </div>
      <div class="fs-chars one">${[byId(gacha.FIRST_CHAR)].filter(Boolean).map((c) => `<img src="${art(c.id, 'face-256')}" alt="${esc(c.name)}">`).join('')}</div>
      <p class="fs-lead">${t('first.lead', { name: esc(byId(gacha.FIRST_CHAR)?.name || '') })}</p>
      <button type="button" class="x-btn primary fs-go" data-pull disabled>${t('first.pull')}</button>
    </div>`;

  // リリース記念を受け取る（入手 C：GET! のカード）→ 最初の10連をひけるようになる
  const recv = el.querySelector('[data-recv]');
  const pullBtn = el.querySelector('[data-pull]');
  recv.addEventListener('click', async () => {
    recv.disabled = true;
    await earnCard({ ticketS: gacha.GRAND_DEBUT.welcomeTickets }, { sub: t('earn.release') });
    recv.textContent = t('first.received');
    pullBtn.disabled = false;
  });

  pullBtn.addEventListener('click', async () => {
    pullBtn.disabled = true;
    g3.unlock();   // ★ 2026-12-22 演出の音
    const res = gacha.pull(10);
    if (!res) {
      toast(t('gacha.short', { n: gacha.shortBy(10) }));
      pullBtn.disabled = false;
      return;
    }
    // はじめての人には、それまでのデベロッパーノートを自動でひらかない（★ 第7回 DN1「更新のあとにひらく」。メニューからは読める）
    import('./devnotes.js').then((D) => D.markAllSeen()).catch(() => {});
    await showResult(res);
    const p = partner();
    // ★ 2026-12-24 友だちの招待（MagiLink の QR・リンク）から来た人は、そのまま友だちの追加へ
    const inv = router.takePending(), to = /^app\/link\/add\//.test(inv) ? inv : 'home';
    el.innerHTML = `
      ${decoHTML()}
      <div class="fs-in">
        <div class="fs-kick">PARTNER</div>
        <h1>${t('first.partner', { name: p ? esc(p.name) : '' })}</h1>
        <div class="fs-partner">${p ? `<img src="${art(p.id, 'banner-940')}" alt="">` : ''}</div>
        <button type="button" class="x-btn primary fs-go" data-home>${t(to === 'home' ? 'first.toHome' : 'first.toFriend')}</button>
      </div>`;
    el.querySelector('[data-home]').addEventListener('click', () => go(to));
  });
  return g3.use();   // ★ 2026-12-22 3Dの演出を、裏で用意しておく（画面を出たら手ばなす）
}

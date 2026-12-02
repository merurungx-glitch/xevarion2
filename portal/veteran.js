// XEVARION II — はじまり特典の板（初代 XEVARION のアカウントの表示名＋4桁 PIN を確かめて受け取る）
// ・確かめ方・渡すものは core/veteran.js。受け取ると GET! のカード → プロフィールに「初代」の印
// ・お知らせ（portal/news.js）とメニューから開く
import { t, addWords } from '../core/i18n.js';
import * as vet from '../core/veteran.js';
import { openSheet } from '../ui/sheet.js';
import { earnCard } from '../ui/earn.js';
import { toast } from '../ui/toast.js';
import { esc, fmt, loadCSS } from '../ui/dom.js';

// この画面だけの言葉（起動で読む core/i18n.js には入れない＝開いたときに読む）
addWords({
  'vet.lead': '初代 XEVARION のアカウントをお持ちの方へ。初代の表示名と4桁の PIN を確かめると、次のものをお渡しします。',
  'vet.markShort': '「初代」の印',
  'vet.markNote': 'プロフィールに付く',
  'vet.once': '初代のアカウント1つにつき1回・XEVARION II のアカウント1つにつき1回です。',
  'vet.name': '初代の表示名',
  'vet.pin': '4桁の PIN',
  'vet.go': '確かめて受け取る',
  'vet.busy': '確かめています…',
  'vet.note': '初代のアカウントは読むだけで、書きかえません。PIN は送らず、この端末の中で照らし合わせます。',
  'vet.done': '初代のアカウント「{name}」で受け取りました',
  'vet.gotMark': 'プロフィールに「初代」の印が付きました',
  'vet.errName': '初代の表示名を入れてください',
  'vet.errPin': 'PIN は4桁の数字です',
  'vet.already': 'このアカウントは、もう受け取っています',
  'vet.notfound': 'その表示名の初代のアカウントが見つかりません',
  'vet.nopin': 'その初代のアカウントには、4桁の PIN が決まっていません（初代で PIN を決めてから、もう一度ためしてください）',
  'vet.badpin': 'PIN がちがいます',
  'vet.taken': 'この初代のアカウントは、ほかの XEVARION II のアカウントで受け取りずみです',
  'earn.veteran': 'はじまり特典',
});

const ICON = { xeva: 'assets/ui/xeva-64.webp', ticket: 'assets/ui/ticket-128.webp' };
const ERR = { done: 'vet.already', notfound: 'vet.notfound', nopin: 'vet.nopin', badpin: 'vet.badpin', taken: 'vet.taken', network: 'err.network' };
const msg = (code) => (ERR[code] ? t(ERR[code]) : t('err.unknown', { code }));

const gifts = () => `<div class="vr-gifts">
    <div><img class="ticket" src="${ICON.ticket}" alt=""><b>×${vet.GIFT.ticket}</b><small>${t('cur.ticket')}</small></div>
    <div><img class="xeva" src="${ICON.xeva}" alt=""><b>${fmt(vet.GIFT.xeva)}</b><small>${t('cur.xeva')}</small></div>
    <div><i class="p-vet big">${t('vet.badge')}</i><b>${t('vet.markShort')}</b><small>${t('vet.markNote')}</small></div>
  </div>`;

let open = null;
/** 板を開く（受け取りずみなら、どの初代アカウントで受け取ったかだけを見せる） */
export async function openVeteran() {
  await loadCSS('portal/veteran.css');   // はじまり特典の板の見た目（起動では読まない・2026-12-03）
  if (open) return open;
  const m = vet.mark();
  const body = m
    ? `<div class="vr"><div class="vr-done"><i class="p-vet big">${t('vet.badge')}</i><p>${esc(t('vet.done', { name: m.name }))}</p></div>${gifts()}</div>`
    : `<div class="vr">
        <p class="vr-lead">${t('vet.lead')}</p>
        ${gifts()}
        <p class="vr-once">${t('vet.once')}</p>
        <label class="x-field"><span>${t('vet.name')}</span><input data-vr="name" maxlength="20" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
        <label class="x-field"><span>${t('vet.pin')}</span><input data-vr="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off"></label>
        <p class="vr-err" aria-live="polite"></p>
        <p class="vr-note">${t('vet.note')}</p>
      </div>`;
  let busy = false;
  open = openSheet({
    title: t('vet.title'),
    body,
    actions: m ? [] : [{ label: t('btn.cancel'), value: false }, { label: t('vet.go'), kind: 'primary', value: 'go' }],
    onAction: async (a, api) => {
      if (a.value !== 'go') { api.close(null); return; }
      if (busy) return;
      const q = (k) => api.el.querySelector(`[data-vr="${k}"]`);
      const err = api.el.querySelector('.vr-err');
      const name = q('name').value;
      const pin = q('pin').value.trim();
      if (!name.trim()) { err.textContent = t('vet.errName'); q('name').focus(); return; }
      if (!/^\d{4}$/.test(pin)) { err.textContent = t('vet.errPin'); q('pin').focus(); return; }
      busy = true;
      const btns = [...api.el.querySelectorAll('.x-sheet-f button')];
      const go = btns[btns.length - 1];
      btns.forEach((b) => { b.disabled = true; });
      go.textContent = t('vet.busy');
      err.textContent = '';
      let r;
      try { r = await vet.claim(name, pin); } catch (e) { r = { ok: false, code: e?.code || 'unknown' }; }
      busy = false;
      if (r.ok) {
        api.close('ok');
        await earnCard(r.items, { sub: t('earn.veteran') });
        toast(t('vet.gotMark'));
        return;
      }
      btns.forEach((b) => { b.disabled = false; });
      go.textContent = t('vet.go');
      err.textContent = msg(r.code);
      if (r.code === 'badpin') { q('pin').value = ''; q('pin').focus(); }
    },
  });
  open.closed.then(() => { open = null; });
  return open;
}

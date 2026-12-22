// XEVARION II — 「購入しますか？」の板（ショップとお財布で共通・2026-12-22 ご指定「素材セットなどは購入するか確認を取ってください」）
// 名前・中身・値段・買ったあとの XEVA を見せて、「購入する」を押したときだけ true
import { t, addWords } from '../core/i18n.js';
import * as wallet from '../core/wallet.js';
import { fmt, esc } from '../ui/dom.js';
import { ask } from '../ui/sheet.js';
import { ico } from '../ui/icons.js';

addWords({ 'buy.t': 'これを購入しますか？', 'buy.go': '購入する', 'buy.left': '買ったあとの XEVA' });

export function buyAsk({ img, name, items, price }) {
  const x = wallet.get().xeva;
  return ask({
    title: t('buy.t'), ok: t('buy.go'),
    text: `<span class="wl-buy"><img src="${img}" alt=""><span><b>${esc(name)}</b>${Object.entries(items).map(([k, n]) => `<small><img src="${wallet.ICON[k]}" alt="">${t('cur.' + k)} ×${n}</small>`).join('')}</span></span>
      <span class="wl-buy2"><b><i class="x-cur xeva"></i>${fmt(price)} XEVA</b><small>${t('buy.left')}</small><span>${fmt(x)}${ico('next')}<b>${fmt(x - price)}</b></span></span>`,
  });
}

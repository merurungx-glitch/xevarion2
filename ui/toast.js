// XEVARION II — 上に少しだけ出る知らせ
let el, timer;
let held = null;   // ★ 2026-12-18 ためておくあいだの知らせ（null＝ためていない）

/** ★ 2026-12-18 ご報告「MagiLex でキャラがしゃべる表示が中途半端なところで出る」：問題をといているあいだは知らせをためる（true）→ 終わったら順に出す（false） */
export function holdToast(on) {
  if (on) { held ||= []; return; }
  const q = held || [];
  held = null;
  q.slice(-3).forEach(([s, ms], i) => setTimeout(() => toast(s, ms), i * 2300));
}

export function toast(text, ms = 2200) {
  if (held) { held.push([text, ms]); return; }
  if (!el) {
    el = document.createElement('div');
    el.className = 'x-toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = text;
  clearTimeout(timer);
  void el.offsetWidth;   // ★ 2026-12-18 次のコマを待つと、画面が裏にあるあいだに出た知らせが消えずに残った
  el.classList.add('show');
  timer = setTimeout(() => el.classList.remove('show'), ms);
}

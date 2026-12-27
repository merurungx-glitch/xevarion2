// XEVARION II — 新春のごあいさつの曲の表（tools/build_newyear_snd.py が書き出す。手で直さない）
// 部分の名前: [頭（秒）, 1回ぶんの長さ（秒）, ひびきまで入れた長さ（秒）]。0.1 秒の所に合図の「ピッ」が入っている
export const MARK = 0.1;
export const HIT = 6.6667;   // rise の頭から、日がのぼるまで（秒）
export const TITLE = 2.5;   // end の頭から、「2027」の文字まで（秒）
export const MAP = {
  dawn: [0.35, 26.66667, 26.667],
  rise: [27.26667, 13.33333, 16.933],
  day: [44.45, 40.0, 40.0],
  end: [84.7, 8.6, 10.0],
};

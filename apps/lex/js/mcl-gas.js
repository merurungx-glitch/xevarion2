/* ============================================================
   MagiLex — mcl-gas.js（気体スコアアタック＝GAS LAB）★★ 2026-12-02 夜 新規
   ------------------------------------------------------------
   ご指定「MagiLex 問題拡充アップデート第一弾として、気体スコアタ問題案1〜4 を元に、主な気体について
          色やにおいや性質や検出や製法や反応式や特性などを答える、反応経路スコアアタックのような新しいものを追加」
          （問題案＝主な気体とその性質・気体の検出反応・実験室での発生方法・反応のしくみ の表。第二弾以降も予定）
   ・主な気体 14種（H₂ O₂ O₃ N₂ CO NO NH₃ Cl₂ NO₂ CO₂ SO₂ HF H₂S HCl）の問題を 7ステージに分けた：
       色・におい／水と液性／性質／検出／製法／反応式／しくみ。1回のプレイは各ステージから 6問ずつ（全42問・毎回ちがう組み合わせ）。
     ★ 問題の文は、もとの表の文をそのまま写さず、ここで書いた（事実だけを使う）。試験名・大学名・年度などの固有名詞は出さない
   ・反応経路スコアアタック（mcl-route.js）と同じ形：
       NORMAL＝化学式に名前つき・1問 20秒・まちがえた問題はステージの最後にもう一度（正解で +50）
       HARD  ＝化学式だけ・1問 12秒・ライフ3（0 でゲームオーバー）・得点 1.5倍
       ステージれんしゅう＝1ステージの問題を全部（記録は残さない）／気体ずかん＝14種の性質・検出・製法・反応式をいつでも見られる
   ・地図のかわりに「気体のびん」の棚（14本）：答えるたびに、その問題の気体のびんが光って中身（色）が見える
   ・得点は反応経路と同じ（正解 100＋速さ 最大100＋コンボ 最大200・ステージのボーナス・全問ノーミス +2,000・HARD はライフ1つ +500）
   ・★ ご提案「一度終えるごとに 150 XEVA」：最後までクリアしたとき 150 XEVA（れんしゅう・ゲームオーバー・途中でやめたときは無し）
   ・記録は magichemlex_v1 の best（gsN＝NORMAL の最高点・gsH＝HARD・gsC＝最大コンボ・gsP＝遊んだ回数・gsOk＝最多正解）。
     全端末の最高は X2.tops の lexGas（Firebase のルールの tops/lexGas を貼るまでは「------」）
   ・見た目と音は mcl-route.js の kit（同じ CSS・効果音・BGM）＋ここの CSS（.gs-）
   ★ 確かめるときは window.__MCL_GS_NOSAVE = true で記録とごほうびを書かない。MCLGas._peek() がいまの問題と正解の番号を返す
   ============================================================ */
(function () {
  "use strict";
  const M = window.MCL, U = window.MCLUI;
  if (!M || !U) return;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = M.esc;
  const nf = (n) => Number(n || 0).toLocaleString();
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const KIT = () => (window.MCLRoute && window.MCLRoute.kit) || null;
  const NOOP = () => {};
  const SFX = new Proxy({}, { get: (_, k) => { const k2 = KIT(); return (k2 && k2.SFX[k]) || NOOP; } });
  const XI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const BI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6m6-6-6 6 6 6"/></svg>';
  const pad6 = (n) => String(Math.max(0, Math.round(n || 0))).padStart(6, "0");
  const LOGO = (t) => Array.from(t).map((ch, i) => (ch === " " ? " " : '<span style="animation-delay:' + (i * 0.05).toFixed(2) + 's">' + ch + "</span>")).join("");

  /* ══ 気体（14）══ f＝化学式／col＝びんの色（色のある気体だけ）／c 色・s におい・w 水・p 性質・d 検出・m 製法・eq 反応式 */
  const GAS = {
    H2: { f: "H₂", nm: "水素", col: "", c: "無色", s: "無臭", w: "水に溶けにくい", p: "高温や触媒があると還元性を示す", d: "",
      m: ["亜鉛（や鉄）に希硫酸をそそぐ"], eq: ["Zn + H₂SO₄ → ZnSO₄ + H₂"] },
    O2: { f: "O₂", nm: "酸素", col: "", c: "無色", s: "無臭", w: "水に溶けにくい", p: "酸化力が強い・ものが燃えるのを助ける（助燃性）", d: "",
      m: ["酸化マンガン(IV)に過酸化水素水をそそぐ（MnO₂ は触媒）", "塩素酸カリウムに酸化マンガン(IV)を加えて熱する（MnO₂ は触媒）"], eq: ["2H₂O₂ → 2H₂O + O₂", "2KClO₃ → 2KCl + 3O₂"] },
    O3: { f: "O₃", nm: "オゾン", col: "#8fd0ff", c: "淡青色", s: "特異臭", w: "水に溶けにくい", p: "酸化力が強い", d: "ヨウ化カリウムデンプン紙が青くなる",
      m: ["酸素に紫外線を当てる・無声放電する"], eq: ["3O₂ → 2O₃", "O₃ + H₂O + 2I⁻ → I₂ + O₂ + 2OH⁻"] },
    N2: { f: "N₂", nm: "窒素", col: "", c: "無色", s: "無臭", w: "水に溶けにくい", p: "比較的安定で、反応しにくい", d: "",
      m: ["亜硝酸アンモニウム水溶液を熱する"], eq: ["NH₄NO₂ → 2H₂O + N₂"] },
    CO: { f: "CO", nm: "一酸化炭素", col: "", c: "無色", s: "無臭", w: "水に溶けにくい", p: "高温で還元性・ヘモグロビンと結びつき酸素の運搬をさまたげる（有毒）", d: "",
      m: ["熱した濃硫酸にギ酸を加える（濃硫酸の脱水作用）"], eq: ["HCOOH → H₂O + CO"] },
    NO: { f: "NO", nm: "一酸化窒素", col: "", c: "無色", s: "無臭", w: "水に溶けにくい", p: "空気中ですぐに NO₂ に変わる", d: "",
      m: ["銅に希硝酸をそそぐ"], eq: ["3Cu + 8HNO₃ → 3Cu(NO₃)₂ + 4H₂O + 2NO", "2NO + O₂ → 2NO₂"] },
    NH3: { f: "NH₃", nm: "アンモニア", col: "", c: "無色", s: "刺激臭", w: "水によく溶ける・水溶液は塩基性", p: "主な気体で、水溶液が塩基性なのはアンモニアだけ", d: "濃塩酸を近づけると白煙（NH₄Cl）",
      m: ["塩化アンモニウムと水酸化カルシウムを混ぜて熱する（弱塩基の遊離）"], eq: ["2NH₄Cl + Ca(OH)₂ → CaCl₂ + 2H₂O + 2NH₃", "NH₃ + H₂O ⇄ NH₄⁺ + OH⁻"] },
    Cl2: { f: "Cl₂", nm: "塩素", col: "#c9e44f", c: "黄緑色", s: "刺激臭", w: "水に溶けて酸性", p: "酸化力が強い・漂白作用", d: "ヨウ化カリウムデンプン紙が青くなる",
      m: ["さらし粉に塩酸をそそぐ", "酸化マンガン(IV)に濃塩酸を加えて熱する（MnO₂ は酸化剤）"], eq: ["CaCl(ClO)·H₂O + 2HCl → CaCl₂ + 2H₂O + Cl₂", "MnO₂ + 4HCl → MnCl₂ + 2H₂O + Cl₂", "Cl₂ + H₂O ⇄ HCl + HClO"] },
    NO2: { f: "NO₂", nm: "二酸化窒素", col: "#c4562a", c: "赤褐色", s: "刺激臭", w: "水に溶けて酸性（硝酸ができる）", p: "水に溶けて硝酸になる", d: "",
      m: ["銅に濃硝酸をそそぐ"], eq: ["Cu + 4HNO₃ → Cu(NO₃)₂ + 2H₂O + 2NO₂", "3NO₂ + H₂O → 2HNO₃ + NO（温水）"] },
    CO2: { f: "CO₂", nm: "二酸化炭素", col: "", c: "無色", s: "無臭", w: "水に溶けて弱い酸性（炭酸）", p: "空気より重い", d: "石灰水が白くにごる（さらに通すと、にごりが消える）",
      m: ["石灰石（大理石）に塩酸をそそぐ（弱酸の遊離）"], eq: ["CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂", "CO₂ + Ca(OH)₂ → CaCO₃↓ + H₂O"] },
    SO2: { f: "SO₂", nm: "二酸化硫黄", col: "", c: "無色", s: "刺激臭", w: "水に溶けて酸性", p: "還元性・漂白作用", d: "硫化水素の水溶液に通すと白くにごる（S）",
      m: ["銅に濃硫酸を加えて熱する（熱濃硫酸の酸化力）", "亜硫酸ナトリウムに希硫酸をそそぐ（弱酸の遊離）"], eq: ["Cu + 2H₂SO₄ → CuSO₄ + 2H₂O + SO₂", "Na₂SO₃ + H₂SO₄ → Na₂SO₄ + H₂O + SO₂", "SO₂ + 2H₂S → 3S↓ + 2H₂O"] },
    HF: { f: "HF", nm: "フッ化水素", col: "", c: "無色", s: "刺激臭", w: "水に溶けて酸性", p: "ガラス（SiO₂）を溶かす", d: "",
      m: ["ホタル石に濃硫酸を加えて熱する（揮発性の酸を追い出す）"], eq: ["CaF₂ + H₂SO₄ → CaSO₄ + 2HF", "SiO₂ + 6HF → H₂SiF₆ + 2H₂O"] },
    H2S: { f: "H₂S", nm: "硫化水素", col: "", c: "無色", s: "腐卵臭", w: "水に溶けて酸性", p: "還元性", d: "酢酸鉛(II)水溶液で黒い沈殿（PbS）",
      m: ["硫化鉄(II)に希硫酸（または希塩酸）をそそぐ（弱酸の遊離）"], eq: ["FeS + H₂SO₄ → FeSO₄ + H₂S", "H₂S + Pb²⁺ → PbS↓ + 2H⁺"] },
    HCl: { f: "HCl", nm: "塩化水素", col: "", c: "無色", s: "刺激臭", w: "水によく溶けて強い酸性（塩酸）", p: "揮発性の酸", d: "アンモニアで白煙（NH₄Cl）・硝酸銀水溶液で白くにごる（AgCl）",
      m: ["食塩に濃硫酸を加えて熱する（揮発性の酸を追い出す）"], eq: ["NaCl + H₂SO₄ → NaHSO₄ + HCl", "Cl⁻ + Ag⁺ → AgCl↓"] },
  };
  const ORDER = ["H2", "O2", "O3", "N2", "CO", "NO", "NH3", "Cl2", "NO2", "CO2", "SO2", "HF", "H2S", "HCl"];
  const BYF = {}; ORDER.forEach((id) => { BYF[GAS[id].f] = id; });

  /* ══ ステージ ══ */
  const ST = [
    { t: "COLOR & SMELL", nm: "色・におい", sub: "気体の色とにおいを見分けよう" },
    { t: "WATER", nm: "水と液性", sub: "水への溶け方と、水溶液の性質" },
    { t: "PROPERTY", nm: "性質", sub: "酸化力・還元性・漂白・毒性など" },
    { t: "DETECT", nm: "検出", sub: "石灰水・酢酸鉛・ヨウ化カリウムデンプン紙・白煙" },
    { t: "MAKE", nm: "製法", sub: "実験室での発生のさせ方" },
    { t: "EQUATION", nm: "反応式", sub: "反応式の空欄と係数" },
    { t: "WHY", nm: "しくみ", sub: "なぜその気体が出るのか" },
  ];
  const PER = 6;   /* 1回のプレイで、1ステージから出す数 */

  /* ══ 問題：[ステージ, 問題（HTML）, 答え, [まちがい3つ], 説明, 光らせる気体] ══ */
  const QS = [
    /* ── 1 色・におい ── */
    [0, "黄緑色の気体はどれ？", "Cl₂", ["NO₂", "O₃", "H₂S"], "塩素 Cl₂ は黄緑色・刺激臭。水に溶けると酸性で、酸化力が強い。", "Cl2"],
    [0, "赤褐色の気体はどれ？", "NO₂", ["Cl₂", "NO", "CO₂"], "二酸化窒素 NO₂ は赤褐色・刺激臭。無色の NO が空気にふれると NO₂ に変わる。", "NO2"],
    [0, "淡青色で、特異臭のある気体は？", "O₃", ["O₂", "Cl₂", "N₂"], "オゾン O₃ は淡青色・特異臭で、酸化力が強い。", "O3"],
    [0, "腐卵臭（くさった卵のにおい）の気体は？", "H₂S", ["SO₂", "NH₃", "HCl"], "硫化水素 H₂S は無色・腐卵臭。水溶液は弱い酸性で、還元性をもつ。", "H2S"],
    [0, "塩素 Cl₂ の色は？", "黄緑色", ["赤褐色", "淡青色", "無色"], "Cl₂ は黄緑色。色のある主な気体は Cl₂（黄緑）・NO₂（赤褐）・O₃（淡青）の3つ。", "Cl2"],
    [0, "二酸化窒素 NO₂ の色は？", "赤褐色", ["黄緑色", "淡青色", "無色"], "NO₂ は赤褐色。同じ窒素の酸化物でも NO は無色。", "NO2"],
    [0, "オゾン O₃ の色は？", "淡青色", ["黄緑色", "赤褐色", "無色"], "O₃ は淡青色・特異臭。O₂ は無色・無臭。", "O3"],
    [0, "アンモニア NH₃ のにおいは？", "刺激臭", ["無臭", "腐卵臭", "特異臭"], "NH₃ は無色・刺激臭。水によく溶けて塩基性を示す。", "NH3"],
    [0, "二酸化炭素 CO₂ のにおいは？", "無臭", ["刺激臭", "腐卵臭", "特異臭"], "CO₂ は無色・無臭。水に溶けて弱い酸性（炭酸）になる。", "CO2"],
    [0, "刺激臭が<b class=\"hl\">ない</b>気体はどれ？", "CO", ["SO₂", "HCl", "NH₃"], "一酸化炭素 CO は無色・無臭（気づきにくく危ない）。SO₂・HCl・NH₃ は刺激臭。", ["CO", "SO2", "HCl", "NH3"]],
    [0, "色がついている気体の組み合わせは？", "Cl₂・NO₂・O₃", ["Cl₂・SO₂・O₂", "NO₂・CO₂・H₂S", "O₃・NH₃・HCl"], "色のある気体は Cl₂（黄緑）・NO₂（赤褐）・O₃（淡青）。ほかの主な気体はどれも無色。", ["Cl2", "NO2", "O3"]],
    [0, "硫化水素 H₂S の色とにおいは？", "無色・腐卵臭", ["黄緑色・刺激臭", "無色・刺激臭", "淡青色・特異臭"], "H₂S は無色・腐卵臭。", "H2S"],
    [0, "二酸化硫黄 SO₂ のにおいは？", "刺激臭", ["無臭", "腐卵臭", "特異臭"], "SO₂ は無色・刺激臭。水溶液は酸性で還元性。", "SO2"],
    [0, "無色・無臭の気体<b class=\"hl\">ではない</b>ものは？", "HCl", ["N₂", "O₂", "CO"], "HCl は無色だが刺激臭。N₂・O₂・CO は無色・無臭。", ["HCl", "N2", "O2", "CO"]],

    /* ── 2 水と液性 ── */
    [1, "水溶液が塩基性を示す気体は？", "NH₃", ["HCl", "SO₂", "CO₂"], "NH₃ + H₂O ⇄ NH₄⁺ + OH⁻ で OH⁻ ができるので塩基性。主な気体で塩基性はアンモニアだけ。", "NH3"],
    [1, "水に溶けにくい気体はどれ？", "N₂", ["NH₃", "HCl", "SO₂"], "N₂ は水に溶けにくい。NH₃・HCl・SO₂ は水によく溶ける。", "N2"],
    [1, "水によく溶ける気体はどれ？", "HCl", ["H₂", "N₂", "CO"], "HCl は水によく溶けて、強い酸性の塩酸になる。H₂・N₂・CO は溶けにくい。", "HCl"],
    [1, "水に溶けにくい気体の組み合わせは？", "H₂・O₂・N₂", ["H₂・NH₃・HCl", "O₂・Cl₂・SO₂", "N₂・CO₂・HF"], "H₂・O₂・N₂・O₃・CO・NO は水に溶けにくい。", ["H2", "O2", "N2"]],
    [1, "水溶液が酸性を示す気体は？", "SO₂", ["NH₃", "N₂", "H₂"], "SO₂ + H₂O ⇄ (H₂SO₃) ⇄ H⁺ + HSO₃⁻ で酸性。", "SO2"],
    [1, "塩素を水に溶かしたときの反応は？", "Cl₂ + H₂O ⇄ HCl + HClO", ["Cl₂ + H₂O ⇄ 2HClO", "Cl₂ + H₂O ⇄ 2HCl + O", "Cl₂ + H₂O ⇄ HClO₂ + H₂"], "できた次亜塩素酸 HClO が強い酸化力をもつ（漂白・殺菌）。水溶液は酸性。", "Cl2"],
    [1, "二酸化窒素を<b class=\"hl\">冷水</b>に溶かしたときにできる酸は？", "HNO₃ と HNO₂", ["HNO₃ だけ", "H₂SO₄ と HNO₃", "HNO₂ だけ"], "2NO₂ + H₂O → HNO₃ + HNO₂（冷水）。温水では 3NO₂ + H₂O → 2HNO₃ + NO。", "NO2"],
    [1, "二酸化炭素の水溶液が弱い酸性になるのは、何ができるから？", "炭酸 H₂CO₃", ["硫酸 H₂SO₄", "炭酸カルシウム CaCO₃", "ギ酸 HCOOH"], "CO₂ + H₂O ⇄ H₂CO₃ ⇄ H⁺ + HCO₃⁻", "CO2"],
    [1, "二酸化硫黄の水溶液にできる酸は？", "亜硫酸 H₂SO₃", ["硫酸 H₂SO₄", "硫化水素 H₂S", "炭酸 H₂CO₃"], "SO₂ + H₂O ⇄ (H₂SO₃) ⇄ H⁺ + HSO₃⁻。水溶液は酸性で還元性。", "SO2"],
    [1, "水によく溶け、水溶液が<b class=\"hl\">酸性ではない</b>気体は？", "NH₃", ["HCl", "HF", "Cl₂"], "NH₃ の水溶液は塩基性。HCl・HF・Cl₂ の水溶液は酸性。", "NH3"],
    [1, "一酸化炭素 CO の水への溶け方は？", "溶けにくい", ["よく溶けて酸性", "よく溶けて塩基性", "よく溶けて中性"], "CO は水に溶けにくい（H₂・O₂・N₂・O₃・NO も溶けにくい）。", "CO"],
    [1, "水溶液が酸性を示す気体の組み合わせは？", "HCl・SO₂・H₂S", ["HCl・NH₃・CO₂", "SO₂・N₂・O₂", "H₂S・NH₃・NO₂"], "HCl・SO₂・H₂S（ほかに Cl₂・NO₂・CO₂・HF）は水溶液が酸性。NH₃ は塩基性、N₂・O₂ は溶けにくい。", ["HCl", "SO2", "H2S"]],

    /* ── 3 性質 ── */
    [2, "ものが燃えるのを助ける（助燃性）気体は？", "O₂", ["N₂", "CO₂", "H₂"], "O₂ は助燃性をもつ。H₂ は自分が燃える気体（可燃性）。", "O2"],
    [2, "水溶液がガラスを溶かす気体は？", "HF", ["HCl", "Cl₂", "H₂S"], "フッ化水素酸はガラスの SiO₂ を溶かす（SiO₂ + 6HF → H₂SiF₆ + 2H₂O）。ポリエチレンの容器に入れる。", "HF"],
    [2, "血液中のヘモグロビンと結びつき、酸素の運搬をさまたげる気体は？", "CO", ["CO₂", "NO₂", "N₂"], "CO は無色・無臭で有毒。高温では還元性を示す。", "CO"],
    [2, "空気中で、すぐに NO₂ に変わる無色の気体は？", "NO", ["N₂", "NH₃", "O₃"], "2NO + O₂ → 2NO₂（無色 → 赤褐色）", ["NO", "NO2"]],
    [2, "比較的安定で、反応しにくい気体は？", "N₂", ["Cl₂", "O₃", "NO"], "N₂ は反応しにくい（空気の約 78%）。", "N2"],
    [2, "漂白作用をもつ気体の組み合わせは？", "Cl₂ と SO₂", ["Cl₂ と CO₂", "SO₂ と NH₃", "O₂ と N₂"], "Cl₂ は酸化して、SO₂ は還元して色を消す。", ["Cl2", "SO2"]],
    [2, "水溶液が酸性で、還元性ももつ気体は？", "SO₂", ["HCl", "CO₂", "HF"], "SO₂ と H₂S は、水溶液が酸性で還元性をもつ。", "SO2"],
    [2, "高温で還元性を示す気体の組み合わせは？", "H₂ と CO", ["O₂ と N₂", "CO₂ と N₂", "O₃ と O₂"], "H₂ や CO は高温で金属の酸化物を還元する（例：CuO + H₂ → Cu + H₂O）。", ["H2", "CO"]],
    [2, "酸化力が強い気体の組み合わせは？", "O₃ と Cl₂", ["H₂ と CO", "N₂ と CO₂", "NH₃ と H₂S"], "O₂・O₃・Cl₂ は酸化力が強い。", ["O3", "Cl2"]],
    [2, "空気より重く、無色・無臭で、水溶液が弱い酸性の気体は？", "CO₂", ["CO", "N₂", "H₂"], "CO₂（分子量 44）は空気（平均 約29）より重い。", "CO2"],
    [2, "有毒で、無色・無臭のため気づきにくい気体は？", "CO", ["CO₂", "Cl₂", "H₂S"], "CO は色もにおいもなく、ヘモグロビンと結びつく。Cl₂ は黄緑色、H₂S は腐卵臭で気づける。", "CO"],
    [2, "二酸化硫黄 SO₂ の性質として正しいものは？", "還元性があり、漂白作用をもつ", ["ガラスを溶かす", "ものが燃えるのを助ける", "水溶液が塩基性を示す"], "SO₂ は還元性・漂白作用。ガラスを溶かすのは HF、助燃性は O₂、塩基性は NH₃。", "SO2"],

    /* ── 4 検出 ── */
    [3, "石灰水に吹きこむと白くにごる気体は？", "CO₂", ["CO", "O₂", "NH₃"], "CO₂ + Ca(OH)₂ → CaCO₃↓ + H₂O。さらに吹きこむと、にごりが消える。", "CO2"],
    [3, "石灰水の白いにごりの正体は？", "CaCO₃（炭酸カルシウム）", ["Ca(OH)₂（水酸化カルシウム）", "CaCl₂（塩化カルシウム）", "Ca(HCO₃)₂（炭酸水素カルシウム）"], "水に溶けにくい CaCO₃ ができてにごる。Ca(HCO₃)₂ は水に溶ける。", "CO2"],
    [3, "CO₂ を石灰水に吹きこみ続けると、にごりはどうなる？", "消えて透明になる", ["黒くなる", "黄色くなる", "もっと濃くなる"], "CaCO₃ + CO₂ + H₂O → Ca²⁺ + 2HCO₃⁻（炭酸水素カルシウムは水に溶ける）", "CO2"],
    [3, "酢酸鉛(II)水溶液に吹きこむと、黒い沈殿ができる気体は？", "H₂S", ["SO₂", "CO₂", "HCl"], "H₂S + Pb²⁺ → PbS↓（黒）+ 2H⁺。酢酸鉛紙が黒くなる。", "H2S"],
    [3, "ヨウ化カリウムデンプン紙を青くする気体の組み合わせは？", "Cl₂ と O₃", ["NH₃ と HCl", "CO₂ と SO₂", "H₂ と N₂"], "酸化力の強い気体が I⁻ を I₂ に変え、デンプンと反応して青紫色になる。", ["Cl2", "O3"]],
    [3, "濃塩酸を近づけると白煙が出る気体は？", "NH₃", ["CO₂", "Cl₂", "H₂S"], "NH₃ + HCl → NH₄Cl（白煙は塩化アンモニウムの細かい粒）。", "NH3"],
    [3, "硝酸銀水溶液に吹きこむと白くにごる気体は？", "HCl", ["CO₂", "O₂", "N₂"], "Cl⁻ + Ag⁺ → AgCl↓（白）", "HCl"],
    [3, "硫化水素の水溶液に吹きこむと白くにごる気体は？", "SO₂", ["CO₂", "O₂", "NH₃"], "SO₂ + 2H₂S → 3S↓ + 2H₂O（硫黄ができてにごる）。このとき SO₂ は酸化剤。", ["SO2", "H2S"]],
    [3, "アンモニアと塩化水素が出会ってできる白煙の物質は？", "NH₄Cl（塩化アンモニウム）", ["NaCl（塩化ナトリウム）", "NH₄NO₃（硝酸アンモニウム）", "AgCl（塩化銀）"], "NH₃ + HCl → NH₄Cl", ["NH3", "HCl"]],
    [3, "硫化水素を酢酸鉛(II)水溶液に通してできる黒い沈殿は？", "PbS", ["PbSO₄", "PbCl₂", "S"], "H₂S + Pb²⁺ → PbS↓ + 2H⁺（PbS は黒）", "H2S"],
    [3, "塩素の検出に使える変化は？", "ヨウ化カリウムデンプン紙が青くなる", ["石灰水が白くにごる", "酢酸鉛紙が黒くなる", "濃塩酸を近づけると白煙"], "Cl₂ + 2I⁻ → I₂ + 2Cl⁻。漂白作用でも確かめられる。", "Cl2"],
    [3, "二酸化炭素を確かめる方法は？", "石灰水に通す", ["酢酸鉛(II)水溶液に通す", "ヨウ化カリウムデンプン紙に当てる", "濃塩酸を近づける"], "石灰水が白くにごれば CO₂。", "CO2"],

    /* ── 5 製法 ── */
    [4, "亜鉛に希硫酸をそそぐと発生する気体は？", "H₂", ["O₂", "SO₂", "H₂S"], "Zn + H₂SO₄ → ZnSO₄ + H₂（亜鉛は水素よりイオン化傾向が大きい）", "H2"],
    [4, "酸化マンガン(IV)に過酸化水素水をそそぐと発生する気体は？", "O₂", ["H₂", "Cl₂", "O₃"], "2H₂O₂ → 2H₂O + O₂（MnO₂ は触媒）", "O2"],
    [4, "亜硝酸アンモニウム水溶液を熱すると発生する気体は？", "N₂", ["NH₃", "NO", "NO₂"], "NH₄NO₂ → 2H₂O + N₂", "N2"],
    [4, "さらし粉に塩酸をそそぐと発生する気体は？", "Cl₂", ["HCl", "O₂", "H₂"], "CaCl(ClO)·H₂O + 2HCl → CaCl₂ + 2H₂O + Cl₂", "Cl2"],
    [4, "食塩に濃硫酸を加えて熱すると発生する気体は？", "HCl", ["Cl₂", "SO₂", "H₂"], "NaCl + H₂SO₄ → NaHSO₄ + HCl（揮発性の酸を、不揮発性の濃硫酸で追い出す）", "HCl"],
    [4, "硫化鉄(II)に希硫酸をそそぐと発生する気体は？", "H₂S", ["SO₂", "H₂", "O₂"], "FeS + H₂SO₄ → FeSO₄ + H₂S（弱酸の遊離）", "H2S"],
    [4, "塩化アンモニウムと水酸化カルシウムを混ぜて熱すると発生する気体は？", "NH₃", ["N₂", "HCl", "Cl₂"], "2NH₄Cl + Ca(OH)₂ → CaCl₂ + 2H₂O + 2NH₃（弱塩基の遊離）", "NH3"],
    [4, "銅に濃硫酸を加えて熱すると発生する気体は？", "SO₂", ["H₂", "H₂S", "O₂"], "Cu + 2H₂SO₄ → CuSO₄ + 2H₂O + SO₂（熱濃硫酸の酸化力）。銅に希硫酸では H₂ は出ない。", "SO2"],
    [4, "銅に<b class=\"hl\">希</b>硝酸をそそぐと発生する気体は？", "NO", ["NO₂", "H₂", "N₂"], "3Cu + 8HNO₃ → 3Cu(NO₃)₂ + 4H₂O + 2NO", "NO"],
    [4, "銅に<b class=\"hl\">濃</b>硝酸をそそぐと発生する気体は？", "NO₂", ["NO", "H₂", "N₂"], "Cu + 4HNO₃ → Cu(NO₃)₂ + 2H₂O + 2NO₂", "NO2"],
    [4, "熱した濃硫酸にギ酸を加えると発生する気体は？", "CO", ["CO₂", "H₂", "O₂"], "HCOOH → H₂O + CO（濃硫酸の脱水作用）", "CO"],
    [4, "石灰石（大理石）に塩酸をそそぐと発生する気体は？", "CO₂", ["CO", "Cl₂", "H₂"], "CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂（弱酸の遊離）", "CO2"],
    [4, "ホタル石に濃硫酸を加えて熱すると発生する気体は？", "HF", ["HCl", "SO₂", "H₂"], "CaF₂ + H₂SO₄ → CaSO₄ + 2HF", "HF"],
    [4, "亜硫酸ナトリウムに希硫酸をそそぐと発生する気体は？", "SO₂", ["H₂S", "H₂", "O₂"], "Na₂SO₃ + H₂SO₄ → Na₂SO₄ + H₂O + SO₂（弱酸の遊離）", "SO2"],
    [4, "酸素に紫外線を当てる（または無声放電する）とできる気体は？", "O₃", ["N₂", "H₂", "CO₂"], "3O₂ → 2O₃", ["O3", "O2"]],
    [4, "塩素を発生させる方法はどれ？", "酸化マンガン(IV)に濃塩酸を加えて熱する", ["食塩に濃硫酸を加えて熱する", "亜鉛に希塩酸をそそぐ", "石灰石に塩酸をそそぐ"], "MnO₂ + 4HCl → MnCl₂ + 2H₂O + Cl₂（MnO₂ は酸化剤・加熱が必要）。食塩と濃硫酸は HCl、亜鉛と希塩酸は H₂、石灰石と塩酸は CO₂。", "Cl2"],
    [4, "アンモニアを発生させる方法はどれ？", "塩化アンモニウムと水酸化カルシウムを混ぜて熱する", ["亜硝酸アンモニウム水溶液を熱する", "硫化鉄(II)に希硫酸をそそぐ", "銅に希硝酸をそそぐ"], "亜硝酸アンモニウムからは N₂、硫化鉄(II)と希硫酸からは H₂S、銅と希硝酸からは NO。", "NH3"],
    [4, "酸素を発生させる方法はどれ？", "塩素酸カリウムに酸化マンガン(IV)を加えて熱する", ["亜鉛に希硫酸をそそぐ", "さらし粉に塩酸をそそぐ", "熱した濃硫酸にギ酸を加える"], "2KClO₃ → 2KCl + 3O₂（MnO₂ は触媒）", "O2"],

    /* ── 6 反応式 ── */
    [5, "Zn + H₂SO₄ → ZnSO₄ + <b class=\"hl\">［？］</b>", "H₂", ["H₂O", "SO₂", "O₂"], "亜鉛は水素よりイオン化傾向が大きいので、酸の H⁺ が H₂ になる。", "H2"],
    [5, "2H₂O₂ → 2H₂O + <b class=\"hl\">［？］</b>（MnO₂ は触媒）", "O₂", ["H₂", "O₃", "2O"], "触媒の MnO₂ は反応式に書かない。", "O2"],
    [5, "2KClO₃ → 2KCl + <b class=\"hl\">［？］</b>", "3O₂", ["2O₂", "O₃", "3Cl₂"], "O の数をそろえる：左 6 個 → 右 3O₂。", "O2"],
    [5, "MnO₂ + 4HCl → MnCl₂ + 2H₂O + <b class=\"hl\">［？］</b>", "Cl₂", ["H₂", "O₂", "HClO"], "MnO₂ が酸化剤になって、Cl⁻ を Cl₂ に酸化する（加熱が必要）。", "Cl2"],
    [5, "NaCl + H₂SO₄ → NaHSO₄ + <b class=\"hl\">［？］</b>", "HCl", ["Cl₂", "H₂", "H₂S"], "揮発性の HCl を、不揮発性の濃硫酸で追い出す。", "HCl"],
    [5, "FeS + H₂SO₄ → FeSO₄ + <b class=\"hl\">［？］</b>", "H₂S", ["SO₂", "H₂", "S"], "弱酸の H₂S が遊離する（S²⁻ + 2H⁺ → H₂S）。", "H2S"],
    [5, "2NH₄Cl + Ca(OH)₂ → CaCl₂ + 2H₂O + <b class=\"hl\">［？］</b>", "2NH₃", ["NH₃", "N₂", "2HCl"], "N の数をそろえる：左 2 個 → 右 2NH₃（弱塩基の遊離）。", "NH3"],
    [5, "Cu + 2H₂SO₄ → CuSO₄ + 2H₂O + <b class=\"hl\">［？］</b>", "SO₂", ["H₂", "SO₃", "H₂S"], "熱濃硫酸が酸化剤（H₂SO₄ + 2e⁻ + 2H⁺ → SO₂ + 2H₂O）。", "SO2"],
    [5, "3Cu + 8HNO₃ → 3Cu(NO₃)₂ + 4H₂O + <b class=\"hl\">［？］</b>", "2NO", ["2NO₂", "NO", "N₂"], "希硝酸では NO。N の数：左 8 個 → 右 6＋2。", "NO"],
    [5, "Cu + 4HNO₃ → Cu(NO₃)₂ + 2H₂O + <b class=\"hl\">［？］</b>", "2NO₂", ["2NO", "NO₂", "4NO₂"], "濃硝酸では NO₂。N の数：左 4 個 → 右 2＋2。", "NO2"],
    [5, "HCOOH → H₂O + <b class=\"hl\">［？］</b>（濃硫酸で脱水）", "CO", ["CO₂", "H₂", "C"], "ギ酸から H₂O が取りのぞかれて CO が残る。", "CO"],
    [5, "CaCO₃ + 2HCl → CaCl₂ + H₂O + <b class=\"hl\">［？］</b>", "CO₂", ["CO", "Cl₂", "H₂"], "弱酸の炭酸 H₂CO₃ が遊離して、CO₂ と H₂O に分かれる。", "CO2"],
    [5, "CaF₂ + H₂SO₄ → CaSO₄ + <b class=\"hl\">［？］</b>", "2HF", ["HF", "F₂", "H₂"], "F の数をそろえる：左 2 個 → 右 2HF。", "HF"],
    [5, "NH₄NO₂ → 2H₂O + <b class=\"hl\">［？］</b>", "N₂", ["NH₃", "NO", "NO₂"], "亜硝酸アンモニウムを熱すると N₂ と水に分かれる。", "N2"],
    [5, "3O₂ → <b class=\"hl\">［？］</b>（紫外線・無声放電）", "2O₃", ["O₃", "3O₃", "6O"], "O の数：左 6 個 → 右 2O₃。", "O3"],
    [5, "Cu + 4HNO₃ → Cu(NO₃)₂ + 2H₂O + <b class=\"hl\">□</b>NO₂　□ に入る係数は？", "2", ["1", "3", "4"], "N の数：左 4 個 ＝ 右 Cu(NO₃)₂ の 2 個 ＋ NO₂ の 2 個。", "NO2"],
    [5, "Cl₂ + H₂O ⇄ HCl + <b class=\"hl\">［？］</b>", "HClO", ["HClO₃", "Cl₂O", "O₂"], "次亜塩素酸 HClO ができる（強い酸化力＝漂白・殺菌）。", "Cl2"],
    [5, "SO₂ + 2H₂S → <b class=\"hl\">［？］</b> + 2H₂O", "3S", ["2S", "S", "H₂SO₄"], "S の数：左 1＋2 ＝ 3 → 右 3S（白くにごる）。", ["SO2", "H2S"]],
    [5, "SiO₂ + 6HF → <b class=\"hl\">［？］</b> + 2H₂O", "H₂SiF₆", ["SiF₄", "H₂SiO₃", "SiH₄"], "ガラスが溶ける反応。H・F の数をそろえると H₂SiF₆（ヘキサフルオロケイ酸）。", "HF"],

    /* ── 7 しくみ ── */
    [6, "亜鉛に希硫酸をそそぐと水素が出るのはなぜ？", "亜鉛は水素よりイオン化傾向が大きいから", ["亜鉛が触媒としてはたらくから", "希硫酸が揮発性だから", "亜鉛が酸化剤としてはたらくから"], "Zn + 2H⁺ → Zn²⁺ + H₂（亜鉛は還元剤）", "H2"],
    [6, "過酸化水素水から酸素をつくるとき、酸化マンガン(IV)を反応式に書かないのはなぜ？", "触媒で、反応の前後で変わらないから", ["酸化剤として使い切るから", "気体になって出ていくから", "水に溶けてしまうから"], "触媒は反応を速くするが、自分は変わらない。", "O2"],
    [6, "食塩と濃硫酸から塩化水素ができるのは、どんなしくみ？", "揮発性の酸を、不揮発性の酸で追い出す", ["弱酸を強酸で追い出す", "酸化マンガン(IV)が触媒になる", "亜鉛が水素を追い出す"], "Cl⁻ + H₂SO₄ → HCl↑ + HSO₄⁻（加熱して HCl を追い出す）", "HCl"],
    [6, "硫化鉄(II)と希硫酸から硫化水素ができる反応は？", "弱酸の遊離", ["揮発性の酸の遊離", "弱塩基の遊離", "熱分解"], "S²⁻ + 2H⁺ → H₂S（強い酸が、弱い酸を追い出す）", "H2S"],
    [6, "塩化アンモニウムと水酸化カルシウムからアンモニアができる反応は？", "弱塩基の遊離", ["弱酸の遊離", "揮発性の酸の遊離", "熱分解"], "NH₄⁺ + OH⁻ → NH₃ + H₂O（強い塩基が、弱い塩基を追い出す）", "NH3"],
    [6, "酸化マンガン(IV)と濃塩酸から塩素をつくるとき、酸化マンガン(IV)のはたらきは？", "酸化剤", ["触媒", "還元剤", "乾燥剤"], "MnO₂ + 4H⁺ + 2e⁻ → Mn²⁺ + 2H₂O／2Cl⁻ → Cl₂ + 2e⁻。過酸化水素水の分解のときの MnO₂（触媒）とは、はたらきがちがう。", "Cl2"],
    [6, "銅と熱濃硫酸から SO₂ が出るとき、硫酸のはたらきは？", "酸化剤", ["還元剤", "触媒", "脱水剤"], "H₂SO₄ + 2e⁻ + 2H⁺ → SO₂ + 2H₂O。銅は水素よりイオン化傾向が小さいので、希硫酸とは反応しない。", "SO2"],
    [6, "ギ酸から一酸化炭素をつくるとき、濃硫酸のはたらきは？", "脱水作用", ["酸化作用", "触媒作用", "還元作用"], "HCOOH → H₂O + CO（濃硫酸が水を取りのぞく）", "CO"],
    [6, "さらし粉と塩酸から塩素が出る反応は、どの反応の逆向きと考えられる？", "Cl₂ + H₂O ⇄ HCl + HClO", ["2NO + O₂ → 2NO₂", "NH₃ + HCl → NH₄Cl", "2H₂O₂ → 2H₂O + O₂"], "ClO⁻ + Cl⁻ + 2H⁺ → Cl₂ + H₂O（Cl₂ と水の反応の逆向き）", "Cl2"],
    [6, "石灰石と塩酸から二酸化炭素ができる反応は？", "弱酸の遊離", ["揮発性の酸の遊離", "弱塩基の遊離", "酸化還元反応"], "CO₃²⁻ + 2H⁺ → (H₂CO₃) → CO₂ + H₂O", "CO2"],
    [6, "亜硫酸ナトリウムと希硫酸から二酸化硫黄ができる反応は？", "弱酸の遊離", ["酸化還元反応", "揮発性の酸の遊離", "弱塩基の遊離"], "SO₃²⁻ + 2H⁺ → (H₂SO₃) → SO₂ + H₂O", "SO2"],
    [6, "銅に希硝酸・濃硝酸をそそいだときに出る気体は？（希硝酸・濃硝酸の順）", "NO・NO₂", ["NO₂・NO", "H₂・NO₂", "NO・H₂"], "希硝酸 → NO／濃硝酸 → NO₂。硝酸は酸化力が強く、銅を溶かす（H₂ は出ない）。", ["NO", "NO2"]],
    [6, "ホタル石と濃硫酸からフッ化水素ができるしくみは？", "揮発性の酸を、不揮発性の酸で追い出す", ["弱塩基の遊離", "触媒による分解", "酸化還元反応"], "2F⁻ + H₂SO₄ → 2HF↑ + SO₄²⁻（加熱して HF を追い出す）", "HF"],
    [6, "銅に希硫酸をそそいでも水素が出ないのはなぜ？", "銅は水素よりイオン化傾向が小さいから", ["銅が触媒だから", "希硫酸が不揮発性だから", "銅が酸化剤だから"], "イオン化傾向が水素より小さい金属（Cu・Ag など）は、希硫酸・塩酸と反応して H₂ を出さない。", "H2"],
  ];
  const pool = (si) => QS.filter((q) => q[0] === si);
  const TOTAL = ST.length * PER;

  /* ══════════════ 気体のびん（ドット絵のフラスコ）══════════════ */
  const FL = ["....wwww....", ".....ww.....", ".....ww.....", "....w..w....", "...w....w...", "..wmmmmmmw..", ".wmmmmmmmmw.", ".wmmymmmmmw.", "wmmmmmmymmmw", "wmmmmmmmmmmw", "wwwwwwwwwwww", "............"];
  function flask(line, fill, bub) {
    let s = '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">';
    FL.forEach((row, y) => {
      for (let x = 0; x < 12;) {
        const ch = row.charAt(x);
        if (ch === ".") { x++; continue; }
        let w = 1; while (x + w < 12 && row.charAt(x + w) === ch) w++;
        const c = ch === "w" ? line : ch === "m" ? fill : bub;
        if (c) s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="1" fill="' + c + '"/>';
        x += w;
      }
    });
    return s + "</svg>";
  }
  /* 見えている気体のびん（色のない気体は、うすい光のびん） */
  const bottle = (id) => { const g = GAS[id]; return g.col ? flask("#eaf2ff", g.col, "#ffffff") : flask("#eaf2ff", "rgba(190,225,255,.22)", "rgba(255,255,255,.6)"); };
  const bottleHid = () => flask("#3a4590", "#0b1030", "");
  const ICON = flask("#ffffff", "#6dff9c", "#ffe14d");
  function shelfHTML(found, pops) {
    return ORDER.map((id) => {
      const on = !!found[id];
      return '<div class="gs-b' + (on ? " on" : "") + (pops && pops.indexOf(id) >= 0 ? " pop" : "") + '" data-g="' + id + '">' + (on ? bottle(id) : bottleHid()) +
        "<span>" + (on ? GAS[id].f : "?") + "</span></div>";
    }).join("");
  }

  /* ══════════════ 見た目（ここだけの CSS。土台は mcl-route.js の CSS）══════════════ */
  const CSS = `
.mclrt.gsx .rt-logo h2.l2{color:#6dff9c}
.gs-shelf{position:absolute;inset:0;display:grid;grid-template-columns:repeat(7,1fr);grid-template-rows:1fr 1fr;gap:2px 6px;padding:8px 10px 6px}
.gs-b{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;min-width:0;border-bottom:3px solid #2b3a8c;padding-bottom:3px}
.gs-b svg{width:min(44px,78%);height:auto;aspect-ratio:1;display:block}
.gs-b span{font:400 .66rem ui-monospace,"SF Mono",Menlo,Consolas,"DotGothic16",monospace;color:#4a548f;white-space:nowrap}
.gs-b.on span{color:#eaf6ff}
.gs-b.pop svg{animation:gsPop .7s steps(7) both}
.gs-b.pop span{color:#ffe14d}
@keyframes gsPop{0%{transform:scale(.55);filter:brightness(3)}55%{transform:scale(1.18);filter:brightness(1.6)}100%{transform:scale(1);filter:none}}
.gs-cnt{position:absolute;right:8px;top:6px;z-index:2;font:400 .56rem "Press Start 2P",ui-monospace,monospace;color:#6dff9c;letter-spacing:.06em}
.gs-ops.gs-long{grid-template-columns:1fr;min-height:0}
.gs-ops.gs-long .rt-op{min-height:46px;padding:7px 8px 7px 30px;align-items:flex-start;text-align:left}
.gs-tags{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:3px}
.gs-tag{display:inline-flex;align-items:center;gap:5px;font-size:.74rem;color:#cfe0ff}
.gs-tag svg{width:18px;height:18px;flex:none}
.gs-tag b{color:#eaf6ff;font-weight:400}
.gs-demo .gs-dm{display:flex;justify-content:center;gap:clamp(6px,2.4vw,16px);padding:4px 0 2px}
.gs-demo .gs-b{border:0;padding:0}
.gs-demo .gs-b svg{width:clamp(28px,8vw,40px)}
.gs-bk{gap:10px}
.gs-card{border:2px solid #2b3a8c;border-radius:6px;background:rgba(10,14,42,.9);padding:10px 12px 8px}
.gs-ch{display:flex;align-items:center;gap:10px;margin-bottom:6px}
.gs-ch svg{width:34px;height:34px;flex:none}
.gs-ch b{font:400 1.05rem "Press Start 2P","DotGothic16",ui-monospace,monospace;color:#6dff9c}
.gs-ch span{font-size:.98rem;color:#fff}
.gs-card dl{margin:0;display:grid;grid-template-columns:5.8em 1fr;gap:3px 8px;font-size:.8rem;font-family:ui-monospace,"SF Mono",Menlo,Consolas,"DotGothic16","MS Gothic",monospace}
.gs-card dt{color:#ff5fd2}
.gs-card dd{margin:0;color:#dbe6ff;overflow-wrap:anywhere}
.gs-card dd.eq{color:#ffe14d}
.gs-mr{padding:7px 2px;border-top:1px dashed #2b3a8c;font-size:.8rem}
.gs-mr:first-of-type{border-top:0}
.gs-mr b{display:block;color:#9fe9ff;font-weight:400}
.gs-mr p{margin:2px 0 0;color:#dbe6ff;font-family:ui-monospace,"SF Mono",Menlo,Consolas,"DotGothic16","MS Gothic",monospace}
.gs-mr p em{font-style:normal;color:#ffe14d}
.gs-mq{color:#cfe0ff}
@media (min-width:760px){.gs-shelf{padding:12px 18px 10px;gap:4px 14px}.gs-b svg{width:min(54px,70%)}.gs-b span{font-size:.78rem}}
@media (prefers-reduced-motion:reduce){.gs-b.pop svg{animation:none}}
`;
  function css() {
    const k = KIT(); if (k) k.css();   /* ドットの字（フォント）はゲームを開いたときだけ読む（root） */
    if ($("#mclGsCss")) return;
    const st = document.createElement("style"); st.id = "mclGsCss"; st.textContent = CSS; document.head.appendChild(st);
  }

  /* ══════════════ 記録・得点（反応経路と同じ）══════════════ */
  const SC = { base: 100, speed: 100, step: 20, max: 200, stageP: 500, stageC: 100, retry: 50, nomiss: 2000, hardMul: 1.5, life: 500 };
  const LIMIT = { n: 20, h: 12 };
  const REWARD = 150;   /* ★ ご提案「一度終えるごとに 150 XEVA」（最後までクリアしたとき） */
  function best() { let b = {}; try { b = M.get().best || {}; } catch (e) {} return { n: b.gsN || 0, h: b.gsH || 0, c: b.gsC || 0, p: b.gsP || 0, ok: b.gsOk || 0 }; }
  /* ランク（全42問。HARD は 1.5倍）：S＝ほぼノーミスで速く・A＝ミス少し・B・C・D */
  const RANKS = [["S", 18000], ["A", 14000], ["B", 10000], ["C", 6000], ["D", 0]];
  const rankAt = (r, mode) => Math.ceil(r[1] * (mode === "h" ? SC.hardMul : 1));
  function rankOf(score, mode) { for (const r of RANKS) if (score >= rankAt(r, mode)) return r[0]; return "D"; }
  function nextRank(score, mode) { const i = RANKS.findIndex((r) => r[0] === rankOf(score, mode)); return i > 0 ? { r: RANKS[i - 1][0], left: rankAt(RANKS[i - 1], mode) - score } : null; }
  function rankTableHTML(open) {
    return '<details class="rt-how rt-rkt"' + (open ? " open" : "") + '><summary>ランクの目安（どの点でどのランク）</summary><table><thead><tr><th>RANK</th><th>NORMAL</th><th>HARD</th></tr></thead><tbody>' +
      RANKS.map((r, i) => "<tr><td><i class=\"r" + r[0] + "\">" + r[0] + "</i></td>" + ["n", "h"].map((m) => "<td>" + (r[1] ? nf(rankAt(r, m)) + " 点〜" : nf(rankAt(RANKS[i - 1], m) - 1) + " 点まで") + "</td>").join("") + "</tr>").join("") +
      "</tbody></table><p>HARD は得点が 1.5倍なので、ランクの点も 1.5倍です。ゲームオーバー・ステージれんしゅうにはランクがつきません。</p></details>";
  }
  /* 全端末の最高（X2.tops の lexGas） */
  const TOPS = window.X2 && window.X2.tops;
  let WB = null;
  function wbText(m) { const x = WB && WB[m]; return x ? pad6(x.s) + "<i>" + rankOf(x.s, m) + "</i>" : "------"; }
  function wbPaint() {
    const t = $("#gsWbT");
    if (t) t.innerHTML = "<span>WORLD BEST・全端末の最高</span><b>NORMAL " + wbText("n") + "</b><b>HARD " + wbText("h") + "</b>";
    const r = $("#gsWbR");
    if (r && G) {
      const x = WB && WB[G.mode];
      r.innerHTML = G.wbRec ? "<em>WORLD RECORD!</em><small>全端末の最高を更新しました</small>" : x ? "<small>全端末の最高（" + (G.mode === "h" ? "HARD" : "NORMAL") + "）</small><b>" + pad6(x.s) + "<i>" + rankOf(x.s, G.mode) + "</i></b>" : "<small>全端末の最高</small><b>------</b>";
    }
  }
  function wbLoad() {
    if (!TOPS) return;
    TOPS.get("lexGas").then((v) => { if (v) { WB = { n: v.n || null, h: v.h || null }; wbPaint(); } }).catch(() => {});
  }
  function wbSubmit(g) {
    if (!TOPS || window.__MCL_GS_NOSAVE || g.practice || !(g.score > 0)) { wbLoad(); return; }
    TOPS.submit("lexGas", g.mode, g.score).then((r) => {
      if (r && r.best) { WB = Object.assign({}, WB || {}); WB[g.mode] = r.best; g.wbRec = !!r.rec; wbPaint(); if (r.rec && G === g) burst(40); }
      else wbLoad();
    }).catch(() => wbLoad());
  }
  function saveBest(g) {
    if (window.__MCL_GS_NOSAVE || g.practice) return false;
    let rec = false;
    try {
      M.mut((s) => {
        s.best = s.best || {};
        const k = g.mode === "h" ? "gsH" : "gsN";
        if (g.score > (s.best[k] || 0)) { s.best[k] = g.score; rec = true; }
        s.best.gsC = Math.max(s.best.gsC || 0, g.maxCombo);
        s.best.gsP = (s.best.gsP || 0) + 1;
        if (g.mode !== "h") s.best.gsOk = Math.max(s.best.gsOk || 0, g.ok);
      });
    } catch (e) {}
    return rec;
  }
  function reward(g) {
    if (window.__MCL_GS_NOSAVE || g.practice || g.over) return 0;
    try { return M.earn(REWARD, "気体スコアアタック クリア") || 0; } catch (e) { return 0; }
  }

  /* ══════════════ 画面の土台 ══════════════ */
  let G = null, VIEW = null;
  let tmr = [], tick = 0, banDone = null;
  const later = (fn, ms) => { const id = setTimeout(() => { tmr = tmr.filter((x) => x !== id); fn(); }, ms); tmr.push(id); return id; };
  const clearLater = () => { tmr.forEach(clearTimeout); tmr = []; };
  function stopTimer() { if (tick) { clearInterval(tick); tick = 0; } }
  function stopAll() { clearLater(); stopTimer(); const k = KIT(); if (k) k.bgmStop(); banDone = null; }
  const bgmOn = () => { const k = KIT(); return k ? k.bgmOn() : false; };
  const bgmStart = () => { const k = KIT(); if (k) k.bgmStart(); };
  function root() {
    css();
    const k = KIT(); if (k) k.font();
    let el = $("#mclGs");
    if (!el) {
      el = document.createElement("div"); el.id = "mclGs"; el.className = "mclrt gsx"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "気体スコアアタック（GAS LAB）");
      el.innerHTML = '<div class="rt-root" id="gsRoot"></div>'; document.body.appendChild(el);
    }
    if (el.hidden || !el.classList.contains("on")) { el.hidden = false; void el.offsetWidth; el.classList.add("on"); }
    document.body.classList.add("gs-open");
    return $("#gsRoot");
  }
  function open() { title(); }
  function close() {
    stopAll(); G = null; VIEW = null;
    const el = $("#mclGs"); if (!el) return;
    el.classList.remove("on"); document.body.classList.remove("gs-open");
    setTimeout(() => { if (!el.classList.contains("on")) { el.hidden = true; const r = $("#gsRoot"); if (r) r.innerHTML = ""; } }, 230);
    try { if (U.tab === "home") U.go("home", true); } catch (e) {}
  }
  function burst(n) {
    const host = $("#mclGs"); if (!host) return;
    const cols = ["#6dff9c", "#4de8ff", "#ffe14d", "#ff5fd2", "#ffffff"];
    for (let i = 0; i < (n || 40); i++) {
      const p = document.createElement("i"); p.className = "rt-cf";
      p.style.cssText = "left:" + (Math.random() * 100).toFixed(1) + "%;background:" + cols[i % cols.length] + ";animation-delay:" + (Math.random() * 0.5).toFixed(2) + "s;animation-duration:" + (1.4 + Math.random() * 1.2).toFixed(2) + "s";
      host.appendChild(p); setTimeout(() => p.remove(), 3400);
    }
  }

  /* ══ タイトル ══ */
  function title() {
    stopAll(); G = null; VIEW = null;
    const b = best(), r = root();
    const demo = ["Cl2", "NO2", "O3", "NH3", "CO2", "H2S"];
    r.innerHTML = '<div class="rt-ttl">' +
      '<button class="rt-x" data-a="gsClose" aria-label="閉じる">' + XI + "</button>" +
      '<div class="rt-logo"><small>MagiLex MINI GAME</small><h2>' + LOGO("CHEMICAL") + '</h2><h2 class="l2">' + LOGO("GAS LAB") + "</h2><p>気体スコアアタック</p></div>" +
      '<div class="rt-demo gs-demo" aria-hidden="true"><div class="gs-dm">' + demo.map((id) => '<div class="gs-b on">' + bottle(id) + "<span>" + GAS[id].f + "</span></div>").join("") + "</div></div>" +
      '<div class="rt-hi"><span>HI-SCORE</span><b>NORMAL ' + pad6(b.n) + (b.n ? "<i>" + rankOf(b.n, "n") + "</i>" : "") + "</b><b>HARD " + pad6(b.h) + (b.h ? "<i>" + rankOf(b.h, "h") + "</i>" : "") + "</b></div>" +
      (TOPS ? '<div class="rt-hi rt-wb" id="gsWbT"></div>' : "") +
      '<div class="rt-menu">' +
        '<button class="rt-btn pri" data-a="gsStart" data-m="n"><b>▶ NORMAL</b><small>化学式に名前つき・1問 ' + LIMIT.n + "秒・全" + TOTAL + "問を最後まで</small></button>" +
        '<button class="rt-btn hard" data-a="gsStart" data-m="h"><b>▶ HARD</b><small>化学式だけ・1問 ' + LIMIT.h + "秒・ライフ3・得点 1.5倍</small></button>" +
        '<div class="rt-row"><button class="rt-btn sm" data-a="gsStages"><b>ステージれんしゅう</b></button><button class="rt-btn sm" data-a="gsBook"><b>気体ずかん</b></button></div>' +
      "</div>" +
      '<details class="rt-how"><summary>あそびかた・得点</summary><ul>' +
        "<li>主な気体 <b>14種</b>の問題を、7つのステージ（色・におい／水と液性／性質／検出／製法／反応式／しくみ）で答えます。1回のプレイは各ステージ " + PER + "問ずつ・<b>全" + TOTAL + "問</b>（毎回ちがう組み合わせ）。</li>" +
        "<li>答えるたびに、その問題の<b>気体のびん</b>が棚に光ります。</li>" +
        "<li>得点：正解 <b>100</b> ＋ 速さ（最大 <b>100</b>）＋ コンボ（1問ごとに +20・最大 <b>+200</b>）。</li>" +
        "<li>ステージをノーミスで <b>+500</b>（ミスありは +100）。全問ノーミスで <b>+2,000</b>。</li>" +
        "<li>NORMAL：まちがえた問題は、ステージの終わりにもう一度（正解で +50）。</li>" +
        "<li>HARD：まちがい・時間切れでライフ −1。0 でゲームオーバー。残ったライフ1つにつき +500。</li>" +
        "<li>ごほうび：最後までクリアするたびに <b>" + REWARD + " XEVA</b>（れんしゅう・ゲームオーバーはなし）。</li>" +
        (TOPS ? "<li>WORLD BEST：XEVARION II のすべての端末でいちばん高い点です（だれの記録かは出ません）。</li>" : "") +
      "</ul></details>" +
      rankTableHTML(false) +
      '<p class="rt-cr">' + (b.p ? "あそんだ回数 " + b.p + "・最大コンボ " + b.c : "MagiLex 問題拡充アップデート 第一弾。主な気体 14種をマスターしよう！") + "</p></div>";
    wbPaint();
    wbLoad();
  }
  function stagesScreen() {
    stopAll(); G = null; VIEW = null;
    root().innerHTML = '<div class="rt-ttl rt-stl"><button class="rt-x" data-a="gsTitle" aria-label="タイトルへもどる">' + BI + "</button>" +
      '<div class="rt-logo sm"><small>PRACTICE</small><p>ステージれんしゅう</p></div>' +
      '<p class="rt-note">1ステージの問題を全部出します（NORMAL のルール・記録とごほうびはありません）。</p><div class="rt-stg">' +
      ST.map((s, i) => '<button class="rt-btn st" data-a="gsPrac" data-i="' + i + '"><i>STAGE ' + (i + 1) + "・" + s.t + "</i><b>" + esc(s.nm) + "</b><small>" + esc(s.sub) + "・" + pool(i).length + "問</small></button>").join("") + "</div></div>";
  }

  /* ══ 気体ずかん ══ */
  function cardHTML(id) {
    const g = GAS[id];
    return '<div class="gs-card"><div class="gs-ch">' + bottle(id) + "<b>" + g.f + "</b><span>" + esc(g.nm) + "</span></div><dl>" +
      "<dt>色・におい</dt><dd>" + esc(g.c + "・" + g.s) + "</dd>" +
      "<dt>水</dt><dd>" + esc(g.w) + "</dd>" +
      "<dt>性質</dt><dd>" + esc(g.p) + "</dd>" +
      (g.d ? "<dt>検出</dt><dd>" + esc(g.d) + "</dd>" : "") +
      "<dt>製法</dt><dd>" + g.m.map(esc).join("<br>") + "</dd>" +
      '<dt>反応式</dt><dd class="eq">' + g.eq.map(esc).join("<br>") + "</dd></dl></div>";
  }
  function book() {
    const back = G && G.phase === "end" ? "gsResult" : "gsTitle";
    stopAll(); VIEW = "book";
    root().innerHTML = '<div class="rt-ttl gs-bk"><button class="rt-x" data-a="' + back + '" aria-label="もどる">' + BI + "</button>" +
      '<div class="rt-logo sm"><small>GAS LAB</small><p>気体ずかん</p></div>' +
      '<p class="rt-note">主な気体 14種の色・におい・水への溶け方・性質・検出・製法・反応式</p>' +
      ORDER.map(cardHTML).join("") + "</div>";
  }

  /* ══ あそぶ画面 ══ */
  const KEYS = ["A", "B", "C", "D"];
  function newGame(mode, stages, practice) {
    stopAll(); VIEW = null;
    const plan = stages.map((si) => (practice ? shuffle(pool(si).slice()) : shuffle(pool(si).slice()).slice(0, PER)));
    G = { mode, stages, practice, plan, score: 0, combo: 0, maxCombo: 0, ok: 0, asked: 0, lives: mode === "h" ? 3 : 99, si: -1,
      found: {}, comp: false, log: [], miss: [], stMiss: 0, stageBonus: 0, extra: 0, t0: Date.now(), phase: "", cur: null,
      queue: [], retry: false, retryList: [], total: plan.reduce((a, p) => a + p.length, 0) };
    root().innerHTML = '<div class="rt-play" id="gsPlay">' +
      '<header class="rt-hud"><button class="rt-ib" data-a="gsPause" aria-label="一時停止">Ⅱ</button>' +
        '<div><small>SCORE</small><b id="gsScore">000000</b></div><div><small>STAGE</small><b id="gsStg">1/7</b></div>' +
        '<div><small>COMBO</small><b id="gsCombo">0</b></div><div><small id="gsQl">QUIZ</small><b id="gsQn">01/' + G.total + "</b></div>" +
        '<button class="rt-ib' + (bgmOn() ? "" : " off") + '" data-a="gsBgm" id="gsBgmB" aria-label="BGM の入／切">♪</button></header>' +
      '<div class="rt-view" id="gsView"><div class="gs-shelf" id="gsShelf"></div><span class="gs-cnt" id="gsCnt"></span>' +
        '<div class="rt-pop" id="gsPop"></div><div class="rt-ban" id="gsBan" data-a="gsBan" hidden></div></div>' +
      '<div class="rt-q" id="gsQ"></div><div class="rt-time"><i id="gsBar"></i></div><div class="rt-ops gs-ops" id="gsOps"></div><div class="rt-foot" id="gsFoot"></div>' +
      '<div class="rt-pz" id="gsPz" hidden></div></div>';
    paintShelf();
    bgmStart();
    SFX.start();
    nextStage();
  }
  function paintShelf(pops) {
    const box = $("#gsShelf"); if (!box || !G) return;
    box.innerHTML = shelfHTML(G.found, pops);
    const c = $("#gsCnt"); if (c) c.textContent = Object.keys(G.found).length + "/" + ORDER.length;
  }
  function hud() {
    if (!G || !$("#gsScore")) return;
    $("#gsScore").textContent = pad6(G.score);
    $("#gsStg").textContent = G.practice ? "練習" : (G.si + 1) + "/" + G.stages.length;
    $("#gsCombo").textContent = G.combo;
    if (G.mode === "h") { $("#gsQl").textContent = "LIFE"; $("#gsQn").innerHTML = '<span class="rt-life">' + "♥".repeat(Math.max(0, G.lives)) + "<s>" + "♥".repeat(3 - Math.max(0, G.lives)) + "</s></span>"; }
    else { $("#gsQl").textContent = G.retry ? "RETRY" : "QUIZ"; $("#gsQn").textContent = String(Math.min(G.asked + (G.phase === "ask" && !G.retry ? 1 : 0), G.total)).padStart(2, "0") + "/" + G.total; }
  }
  const flow = (fn) => () => { if (!G) return; if (G.paused) { G.pend = fn; return; } fn(); };
  function banner(t1, t2, ms, done, cls) {
    const b = $("#gsBan"); if (!b || !G) { if (done) done(); return; }
    b.className = "rt-ban " + (cls || ""); b.innerHTML = "<b>" + LOGO(t1) + "</b><span>" + esc(t2) + "</span>"; b.hidden = false;
    G.phase = "ban";
    banDone = () => { banDone = null; b.hidden = true; if (done) done(); };
    later(flow(() => { if (banDone) banDone(); }), ms);
  }
  function skipBan() { if (G && !G.paused && G.phase === "ban" && banDone) { clearLater(); banDone(); } }
  function popUp(txt, cls) {
    const p = $("#gsPop"); if (!p) return;
    const e = document.createElement("span"); e.className = "rt-pp " + (cls || ""); e.textContent = txt; p.appendChild(e);
    setTimeout(() => e.remove(), 1100);
  }

  function nextStage() {
    if (!G) return;
    G.si++;
    if (G.si >= G.stages.length) return finish(false);
    const S = ST[G.stages[G.si]];
    G.queue = G.plan[G.si].slice(); G.retry = false; G.retryList = []; G.stMiss = 0; G.cur = null;
    $("#gsQ").innerHTML = "<small>STAGE " + (G.stages[G.si] + 1) + "　" + esc(S.sub) + "</small>"; $("#gsQ").className = "rt-q";
    $("#gsOps").innerHTML = ""; $("#gsOps").className = "rt-ops gs-ops"; $("#gsFoot").innerHTML = "";
    hud(); SFX.sel();
    banner(G.practice ? "PRACTICE" : "STAGE " + (G.si + 1), S.nm + "　" + S.t, 1500, ask, "");
  }
  function ask() {
    if (!G) return;
    if (!G.queue.length) {
      if (!G.retry && G.retryList.length) {
        G.retry = true; G.queue = G.retryList.slice(); G.retryList = [];
        $("#gsOps").innerHTML = ""; $("#gsFoot").innerHTML = ""; hud(); SFX.sel();
        banner("RETRY!", "まちがえた " + G.queue.length + " 問を もう一度", 1400, ask, "retry");
        return;
      }
      return stageClear();
    }
    const it = G.queue.shift();
    const opts = shuffle([it[2]].concat(it[3]));
    const q = { it, opts, ans: opts.indexOf(it[2]), limit: LIMIT[G.mode], used: 0, t0: 0, left: 0 };
    G.cur = q; G.phase = "ask";
    $("#gsQ").innerHTML = (G.retry ? '<i class="rt-rd b">RETRY</i>' : "") + "<b>" + it[1] + "</b>"; $("#gsQ").className = "rt-q";
    const long = opts.some((o) => o.length > 12);
    $("#gsOps").className = "rt-ops gs-ops" + (long ? " gs-long" : "");
    $("#gsOps").innerHTML = opts.map((o, i) => {
      const id = BYF[o], nm = id && G.mode !== "h" ? "<small>" + esc(GAS[id].nm) + "</small>" : "";
      return '<button class="rt-op" data-a="gsPick" data-i="' + i + '"><i>' + KEYS[i] + "</i><b>" + esc(o) + "</b>" + nm + "</button>";
    }).join("");
    $("#gsFoot").innerHTML = '<span class="rt-hint">' + (G.retry ? "RETRY：正解で +" + SC.retry : U.isTouch ? "" : "A〜D・1〜4 キーでもえらべます") + "</span>";
    hud();
    startTimer();
  }
  function startTimer() {
    stopTimer();
    const q = G.cur; q.t0 = performance.now(); q.lastSec = 99;
    const bar = $("#gsBar"); if (bar) { bar.style.transition = "none"; bar.style.width = "100%"; bar.className = ""; }
    tick = setInterval(() => {
      if (!G || G.phase !== "ask" || G.paused || G.cur !== q) return;
      q.left = Math.max(0, q.limit - ((performance.now() - q.t0) / 1000 + q.used));
      const b = $("#gsBar");
      if (b) { b.style.transition = "width .12s linear"; b.style.width = (q.left / q.limit * 100).toFixed(1) + "%"; b.className = q.left / q.limit < 0.25 ? "low" : ""; }
      if (q.left > 0 && q.left <= 3 && Math.ceil(q.left) !== q.lastSec) { q.lastSec = Math.ceil(q.left); SFX.tick(); }
      if (q.left <= 0) judge(-1);
    }, 100);
  }
  /* 答え合わせ。i＝えらんだ番号（-1＝時間切れ） */
  function judge(i) {
    if (!G || G.phase !== "ask" || G.paused) return;
    const q = G.cur, it = q.it; stopTimer(); G.phase = "fb";
    q.left = i < 0 ? 0 : Math.max(0, q.limit - ((performance.now() - q.t0) / 1000 + q.used));
    const ok = i === q.ans, first = !G.retry;
    let gain = 0, parts = null;
    if (ok) {
      if (first) {
        G.ok++; G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo);
        const sp = Math.round(SC.speed * q.left / q.limit), cb = Math.min(SC.max, (G.combo - 1) * SC.step);
        parts = [SC.base, sp, cb]; gain = SC.base + sp + cb;
        if (G.mode === "h") gain = Math.round(gain * SC.hardMul);
      } else gain = SC.retry;
      G.score += gain;
    } else if (first) {
      G.combo = 0; G.stMiss++; G.miss.push(it);
      if (G.mode === "h") G.lives--; else G.retryList.push(it);
    }
    if (first) { G.asked++; G.log.push({ q: it[1], ok, sel: i, t: Math.round((q.limit - q.left) * 10) / 10, gain }); }
    /* 棚：その問題の気体のびんが光る（まちがえても正しい気体が光る） */
    const ids = [].concat(it[5] || []), fresh = ids.filter((id) => !G.found[id]);
    ids.forEach((id) => { G.found[id] = 1; });
    paintShelf(ids);
    /* 選択肢に ◯✕（HARD は答えたあとに名前も出す） */
    $$("#gsOps .rt-op").forEach((b, k) => {
      b.disabled = true; b.classList.add(k === q.ans ? "ok" : k === i ? "ng" : "dim");
      const id = BYF[q.opts[k]];
      if (id && G.mode === "h" && !$("small", b)) b.insertAdjacentHTML("beforeend", "<small>" + esc(GAS[id].nm) + "</small>");
    });
    const judgeHTML = ok
      ? '<span class="rt-j ok">◯ せいかい！ <b>+' + gain + "</b>" + (parts ? " <small>正解" + parts[0] + "・速さ" + parts[1] + (parts[2] ? "・コンボ" + parts[2] : "") + (G.mode === "h" ? "（×1.5）" : "") + "</small>" : "") + "</span>"
      : '<span class="rt-j ng">✕ ' + (i < 0 ? "時間切れ…" : "ざんねん…") + (G.mode === "h" ? " ライフ −1" : first ? " あとでもう一度！" : "") + "</span>";
    const tags = ids.length ? '<span class="gs-tags">' + ids.map((id) => '<span class="gs-tag">' + bottle(id) + "<b>" + GAS[id].f + "</b>" + esc(GAS[id].nm + "・" + GAS[id].c + "・" + GAS[id].s) + "</span>").join("") + "</span>" : "";
    $("#gsQ").innerHTML = judgeHTML + "<p>" + (ok ? "" : "正解は <em>" + esc(it[2]) + "</em>。") + esc(it[4]) + "</p>" + tags;
    $("#gsQ").className = "rt-q fb " + (ok ? "ok" : "ng");
    $("#gsFoot").innerHTML = '<button class="rt-next" data-a="gsNext">' + (G.mode === "h" && G.lives <= 0 ? "けっかへ ▶" : "つぎへ ▶") + "</button>";
    hud();
    if (fresh.length && !G.comp && Object.keys(G.found).length === ORDER.length) { G.comp = true; later(() => { popUp("ALL GASES!", "cb"); burst(30); }, 700); }
    if (ok) {
      SFX.ok(); popUp("+" + gain);
      if (first && G.combo >= 3) { popUp(G.combo + " COMBO!", "cb"); later(() => SFX.combo(G.combo), 190); }
      later(flow(next), 1700);
    } else {
      SFX.ng(); popUp(i < 0 ? "TIME UP" : "MISS", "ng");
      const v = $("#gsView"); if (v) { v.classList.remove("shake"); void v.offsetWidth; v.classList.add("shake"); }
    }
  }
  function next() {
    if (!G || G.phase !== "fb" || G.paused) return;
    clearLater(); G.phase = "";
    if (G.mode === "h" && G.lives <= 0) return finish(true);
    ask();
  }
  function stageClear() {
    const perfect = G.stMiss === 0, bonus = perfect ? SC.stageP : SC.stageC;
    G.score += bonus; G.stageBonus += bonus; G.cur = null; G.retry = false;
    $("#gsQ").innerHTML = '<span class="rt-j ok">' + (perfect ? "ノーミス！" : "ステージクリア！") + " ボーナス <b>+" + bonus + "</b></span><small>" + esc(ST[G.stages[G.si]].nm) + "</small>"; $("#gsQ").className = "rt-q fb ok";
    $("#gsOps").innerHTML = ""; $("#gsFoot").innerHTML = "";
    hud(); SFX.stage(); if (perfect) burst(26);
    banner(perfect ? "PERFECT!" : "STAGE CLEAR", "ボーナス +" + bonus, 2000, nextStage, perfect ? "perfect" : "clear");
  }
  function finish(over) {
    const g = G; stopAll();
    g.phase = "end"; g.over = !!over; g.ms = Date.now() - g.t0; g.extra = 0; g.noMiss = false;
    if (!over && !g.practice) {
      if (!g.miss.length) { g.noMiss = true; g.extra += SC.nomiss; }
      if (g.mode === "h") g.extra += Math.max(0, g.lives) * SC.life;
      g.score += g.extra;
    }
    g.rec = saveBest(g);
    g.reward = reward(g);
    result();
    wbSubmit(g);
  }
  function missRow(it) {
    return '<div class="gs-mr"><b>' + it[1] + "</b><p>正解：<em>" + esc(it[2]) + "</em>　" + esc(it[4]) + "</p></div>";
  }
  function result() {
    const g = G; if (!g) return title();
    VIEW = null;
    const rk = g.practice || g.over ? "" : rankOf(g.score, g.mode);
    const tm = Math.round(g.ms / 1000), miss = g.miss.filter((x, i) => g.miss.indexOf(x) === i);
    const nx = rk ? nextRank(g.score, g.mode) : null;
    root().innerHTML = '<div class="rt-res' + (g.over ? " over" : "") + '">' +
      '<h2 class="rt-rh">' + LOGO(g.over ? "GAME OVER" : g.practice ? "CLEAR!" : "ALL CLEAR!") + "</h2>" +
      (rk ? '<div class="rt-rank r' + rk + '"><small>RANK</small><b>' + rk + "</b></div>" : "") +
      '<div class="rt-rs"><small>' + (g.practice ? "PRACTICE" : g.mode === "h" ? "HARD" : "NORMAL") + " SCORE</small><b>" + pad6(g.score) + "</b>" + (g.rec ? "<em>NEW RECORD!</em>" : "") +
        (nx ? '<p class="rt-nx">次のランク ' + nx.r + " まで あと " + nf(nx.left) + " 点</p>" : "") + "</div>" +
      (TOPS && !g.practice ? '<div class="rt-wbr" id="gsWbR"><small>全端末の最高</small><b>……</b></div>' : "") +
      '<ul class="rt-st"><li><span>正解</span><b>' + g.ok + " / " + g.asked + (g.over ? "（全" + g.total + "問）" : "") + "</b></li><li><span>最大コンボ</span><b>" + g.maxCombo + "</b></li>" +
        "<li><span>タイム</span><b>" + Math.floor(tm / 60) + ":" + String(tm % 60).padStart(2, "0") + "</b></li><li><span>ステージのボーナス</span><b>+" + nf(g.stageBonus) + "</b></li>" +
        "<li><span>光った気体のびん</span><b>" + Object.keys(g.found).length + " / " + ORDER.length + "</b></li>" +
        (g.noMiss ? "<li><span>全問ノーミス</span><b>+" + nf(SC.nomiss) + "</b></li>" : "") +
        (g.mode === "h" && !g.over && !g.practice ? "<li><span>のこりライフ ×" + Math.max(0, g.lives) + "</span><b>+" + nf(Math.max(0, g.lives) * SC.life) + "</b></li>" : "") +
        (g.reward ? '<li class="rt-rw"><span>クリアのごほうび</span><b>+' + nf(g.reward) + " XEVA</b></li>" : "") + "</ul>" +
      (miss.length ? '<details class="rt-ms" open><summary>まちがえた問題（' + miss.length + "）</summary>" + miss.map(missRow).join("") + "</details>" : g.asked ? '<p class="rt-note">ノーミス！ すばらしい！</p>' : "") +
      (g.practice ? '<p class="rt-note">れんしゅうの記録とごほうびはありません。</p>' : "") +
      '<div class="rt-menu"><button class="rt-btn pri" data-a="gsAgain"><b>▶ もう一度</b></button>' +
        '<div class="rt-row"><button class="rt-btn sm" data-a="gsBook"><b>気体ずかん</b></button><button class="rt-btn sm" data-a="gsTitle"><b>タイトルへ</b></button></div></div>' +
      rankTableHTML(false) + "</div>";
    if (g.over) SFX.over(); else { SFX.clear(); burst(g.practice ? 30 : 70); }
    wbPaint();
  }

  /* ══ 一時停止 ══ */
  function pause() {
    if (!G || G.paused || G.phase === "end" || !$("#gsPlay")) return;
    G.paused = true;
    if (G.phase === "ask" && G.cur) G.cur.used += (performance.now() - G.cur.t0) / 1000;
    const k = KIT(); if (k) k.bgmStop();
    const p = $("#gsPz"); p.hidden = false;
    p.innerHTML = '<div class="rt-pzb"><h3>PAUSE</h3><button class="rt-btn pri" data-a="gsResume"><b>▶ つづける</b></button>' +
      '<button class="rt-btn sm" data-a="gsTitle"><b>やめてタイトルへ</b></button><p>' + (G.practice ? "" : "やめると、この回の記録とごほうびは残りません。") + "</p></div>";
  }
  function resume() {
    if (!G || !G.paused) return;
    G.paused = false; if (G.cur) G.cur.t0 = performance.now();
    const p = $("#gsPz"); if (p) { p.hidden = true; p.innerHTML = ""; }
    bgmStart();
    if (G.pend) { const f = G.pend; G.pend = null; f(); }
  }

  /* ══ ホームの入口（★ ホームの上の「スコアアタック」の段・mcl-ui.js の playHub）══ */
  function miniHTML() {
    css();
    const b = best(), hi = Math.max(b.n, b.h);
    return '<button class="rtm gs" data-a="gsOpen"><span class="rtm-ic" aria-hidden="true">' + ICON + "</span>" +
      '<span class="rtm-t"><small>GAS LAB' + (b.p ? "" : "<i>NEW</i>") + "</small><b>気体</b><em>" + (hi ? "HI <b>" + nf(hi) + "</b>" : "全" + TOTAL + "問") + "</em></span>" +
      '<span class="rtm-go">▶</span></button>';
  }

  /* ══ 操作 ══ */
  const A = U.act;
  A.gsOpen = () => { SFX.sel(); open(); };
  A.gsClose = () => close();
  A.gsTitle = () => { SFX.sel(); title(); };
  A.gsStages = () => { SFX.sel(); stagesScreen(); };
  A.gsStart = (el) => { newGame(el.dataset.m === "h" ? "h" : "n", ST.map((s, i) => i), false); };
  A.gsPrac = (el) => { newGame("n", [Number(el.dataset.i) || 0], true); };
  A.gsAgain = () => { const g = G; if (g) newGame(g.mode, g.stages, g.practice); else title(); };
  A.gsPick = (el) => { judge(Number(el.dataset.i)); };
  A.gsNext = () => next();
  A.gsBan = () => skipBan();
  A.gsPause = () => pause();
  A.gsResume = () => resume();
  A.gsBook = () => { SFX.sel(); book(); };
  A.gsResult = () => { SFX.sel(); result(); };
  A.gsBgm = () => {
    const on = !bgmOn();
    try { localStorage.setItem("x2a.lex.rtBgm", on ? "1" : "0"); } catch (e) {}
    const b = $("#gsBgmB"); if (b) b.classList.toggle("off", !on);
    const k = KIT();
    if (on && G && !G.paused) bgmStart(); else if (k) k.bgmStop();
    if (on && k && !k.soundOn()) U.toast("設定の「効果音」がオフのあいだは、BGM も鳴りません");
  };
  document.addEventListener("keydown", (e) => {
    if (!document.body.classList.contains("gs-open") || e.metaKey || e.ctrlKey || e.altKey) return;
    if (U.sheetOpen && U.sheetOpen()) return;
    const k = e.key;
    if (k === "Escape") {
      e.preventDefault();
      if (G && G.phase !== "end" && $("#gsPlay")) { if (G.paused) resume(); else pause(); }
      else if (VIEW) { if (G && G.phase === "end") result(); else title(); }
      else if ($(".rt-stl") || $(".rt-res")) title();
      else close();
      return;
    }
    if (!G || G.paused) return;
    if (G.phase === "ask") {
      const i = "1234".indexOf(k) >= 0 ? "1234".indexOf(k) : k.length === 1 ? "abcd".indexOf(k.toLowerCase()) : -1;
      if (i >= 0 && i < G.cur.opts.length) { e.preventDefault(); judge(i); }
    } else if (k === "Enter" || k === " ") {
      if (G.phase === "fb") { e.preventDefault(); next(); } else if (G.phase === "ban") { e.preventDefault(); skipBan(); }
    }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden && G && $("#gsPlay") && (G.phase === "ask" || G.phase === "fb" || G.phase === "ban")) pause(); });

  window.MCLGas = { open, close, miniHTML, GAS, ORDER, ST, QS, TOTAL,
    /* 確かめる用：いまの問題と正解の番号／えらぶ／つぎへ／帯を飛ばす */
    _peek: () => (G ? { phase: G.phase, q: G.cur && G.cur.it[1], ans: G.cur ? G.cur.ans : -1, score: G.score, combo: G.combo, si: G.si, asked: G.asked, ok: G.ok, lives: G.lives, retry: G.retry, paused: !!G.paused, over: !!G.over, found: Object.keys(G.found).length, total: G.total } : null),
    _pick: (i) => judge(i), _next: () => next(), _skip: () => skipBan() };
  /* 読みこみの順番で、ホームがこのファイルより先に描かれていたら描き直す（入口を出す） */
  if (document.readyState !== "loading" && U.tab === "home" && !document.querySelector(".rtm.gs")) { try { U.go("home", true); } catch (e) {} }
})();

// 作品モード定義
// champions: ポケモンチャンピオンズ仕様 (能力ポイント0〜32・個体値31固定・Lv50固定・技威力修正)
// それ以外: 従来仕様 (努力値0〜252)。習得技の参照世代が変わる

import learnsetsData from "./data/learnsets.json";
import { MOVES, normalizeQuery, type Move, type Pokemon } from "./pokedex";

export type LearnKey = "sv" | "swsh" | "usum";
const LEARNSETS = learnsetsData as Record<LearnKey, Record<string, number[]>>;

export type ModeKey = "champions" | "sv" | "swsh" | "usum";

// その世代のバトルギミック
// tera=テラスタル(SV) / dynamax=ダイマックス(剣盾) / zmove=Zワザ(USUM) / mega=メガシンカ(チャンピオンズ, フォーム選択で対応)
export type Gimmick = "tera" | "dynamax" | "zmove" | "mega";

export type Mode = {
  key: ModeKey;
  label: string;
  evLabel: string; // "能力P" or "努力値"
  evMax: number;
  evStep: number;
  evTotal: number;
  fixedIv: boolean; // 個体値31固定
  fixedLevel: boolean; // Lv50固定
  learnKeys: LearnKey[]; // 習得技の参照優先順
  powerOverride: boolean; // チャンピオンズの技威力修正を適用
  gimmick: Gimmick;
};

export const MODES: Mode[] = [
  {
    key: "champions",
    label: "チャンピオンズ (全ポケモン・最新)",
    evLabel: "能力P",
    evMax: 32,
    evStep: 1,
    evTotal: 66,
    fixedIv: true,
    fixedLevel: true,
    learnKeys: ["sv", "swsh", "usum"],
    powerOverride: true,
    gimmick: "mega",
  },
  {
    key: "sv",
    label: "スカーレット・バイオレット",
    evLabel: "努力値",
    evMax: 252,
    evStep: 4,
    evTotal: 510,
    fixedIv: false,
    fixedLevel: false,
    learnKeys: ["sv"],
    powerOverride: false,
    gimmick: "tera",
  },
  {
    key: "swsh",
    label: "ソード・シールド",
    evLabel: "努力値",
    evMax: 252,
    evStep: 4,
    evTotal: 510,
    fixedIv: false,
    fixedLevel: false,
    learnKeys: ["swsh"],
    powerOverride: false,
    gimmick: "dynamax",
  },
  {
    key: "usum",
    label: "ウルトラサン・ムーン",
    evLabel: "努力値",
    evMax: 252,
    evStep: 4,
    evTotal: 510,
    fixedIv: false,
    fixedLevel: false,
    learnKeys: ["usum"],
    powerOverride: false,
    gimmick: "zmove",
  },
];

export function getMode(key: string): Mode {
  return MODES.find((m) => m.key === key) ?? MODES[0];
}

// チャンピオンズでの技威力変更 (徹底攻略「SVからの変更点」より)
export const CHAMPIONS_POWER: Record<string, number> = {
  ボーンラッシュ: 30,
  であいがしら: 100,
  かげぬい: 90,
  トロピカルキック: 85,
  くちばしキャノン: 120,
  ほのおのムチ: 90,
  Gのちから: 90,
  りんごさん: 90,
  ナイトバースト: 90,
  ひゃっきやこう: 65,
  バリアーラッシュ: 90,
  ひょうざんおろし: 120,
};

export function movePower(move: Move, mode: Mode): number {
  if (mode.powerOverride && CHAMPIONS_POWER[move.n] !== undefined) {
    return CHAMPIONS_POWER[move.n];
  }
  return move.p;
}

// ダイマックス技の威力 (元の技威力からの変換表)
// かくとう(2)・どく(4)技はダイナックル/ダイアシッドで低め
export function dynamaxPower(power: number, moveType: number): number {
  const low = moveType === 2 || moveType === 4;
  if (power <= 40) return low ? 70 : 90;
  if (power <= 50) return low ? 75 : 100;
  if (power <= 60) return low ? 80 : 110;
  if (power <= 70) return low ? 85 : 120;
  if (power <= 100) return low ? 90 : 130;
  if (power <= 140) return low ? 95 : 140;
  return low ? 100 : 150;
}

// ---- 技の特性 (連続技・可変威力) ----

// 回数固定の連続技
export const FIXED_HITS: Record<string, number> = {
  ダブルウイング: 2,
  ドラゴンアロー: 2,
  にどげり: 2,
  ダブルチョップ: 2,
  ダブルアタック: 2,
  ホネブーメラン: 2,
  ダブルニードル: 2,
  ギアソーサー: 2,
  トリプルダイブ: 3,
  トリプルキック: 3,
  すいりゅうれんだ: 3,
};

// 確定急所技 (選んだ時点で急所ON)
export const ALWAYS_CRIT_MOVES = new Set([
  "こおりのいぶき",
  "やまあらし",
  "トリックフラワー",
  "あんこくきょうだ",
  "すいりゅうれんだ",
]);

// 条件を満たすと威力が上がる技 (チェックボックスで発動を選ぶ)
export const CONDITIONAL_POWER: Record<string, { mul: number; label: string }> = {
  はたきおとす: { mul: 6144, label: "持ち物あり相手 (威力×1.5)" },
  たたりめ: { mul: 8192, label: "状態異常の相手 (威力×2)" },
  ベノムショック: { mul: 8192, label: "どく状態の相手 (威力×2)" },
  からげんき: { mul: 8192, label: "自分が状態異常 (威力×2)" },
  アクロバット: { mul: 8192, label: "道具なし (威力×2)" },
  ゆきなだれ: { mul: 8192, label: "先に攻撃を受けた (威力×2)" },
  リベンジ: { mul: 8192, label: "先に攻撃を受けた (威力×2)" },
  しっぺがえし: { mul: 8192, label: "後攻のとき (威力×2)" },
  ダメおし: { mul: 8192, label: "ダメージを受けた相手 (威力×2)" },
  うっぷんばらし: { mul: 8192, label: "能力を下げられた後 (威力×2)" },
  じだんだ: { mul: 8192, label: "直前に技が失敗 (威力×2)" },
  ウェザーボール: { mul: 8192, label: "天候あり (威力×2)" },
  Gのちから: { mul: 6144, label: "じゅうりょく時 (威力×1.5)" },
  ワイドフォース: { mul: 6144, label: "サイコフィールド時 (威力×1.5)" },
  ライジングボルト: { mul: 8192, label: "エレキF+接地相手 (威力×2)" },
  だいちのはどう: { mul: 6144, label: "グラスフィールド時 (威力×1.5)" },
};

// 2〜5回のランダム連続技 (選択時はまず2回をセット)
export const MULTI_HIT_MOVES = new Set([
  "つららばり",
  "ロックブラスト",
  "タネマシンガン",
  "ミサイルばり",
  "スケイルショット",
  "みずしゅりけん",
  "ボーンラッシュ",
  "スイープビンタ",
  "おうふくビンタ",
  "つっぱり",
  "たまなげ",
  "ネズミざん",
]);

// 能力上昇の段階数で威力が変わる技 (威力 = 20 + 20×合計段階)
export const BOOST_POWER_MOVES = new Set(["アシストパワー", "つけあがり"]);

export function boostMovePower(stages: number): number {
  return 20 + 20 * stages;
}

export function defaultHits(moveName: string): number {
  if (FIXED_HITS[moveName]) return FIXED_HITS[moveName];
  if (MULTI_HIT_MOVES.has(moveName)) return 2;
  return 1;
}

// Zワザの威力 (元の技威力からの変換表)
export function zMovePower(power: number): number {
  if (power <= 55) return 100;
  if (power <= 65) return 120;
  if (power <= 75) return 140;
  if (power <= 85) return 160;
  if (power <= 95) return 175;
  if (power <= 100) return 180;
  if (power <= 110) return 185;
  if (power <= 125) return 190;
  if (power <= 130) return 195;
  return 200;
}

// そのポケモンが覚える技のインデックス集合 (最新世代優先、フォームはベースフォームへフォールバック)
export function learnedMoveSet(poke: Pokemon | undefined, mode: Mode): Set<number> {
  if (!poke) return new Set();
  for (const key of mode.learnKeys) {
    const set = LEARNSETS[key][String(poke.i)] ?? LEARNSETS[key][String(poke.sp)];
    if (set && set.length > 0) return new Set(set);
  }
  return new Set();
}

// 技検索: 覚える技を先頭に、覚えない技は「別枠」として後ろに返す
export function searchMovesFor(
  poke: Pokemon | undefined,
  mode: Mode,
  query: string,
  limit = 16
): { move: Move; learned: boolean }[] {
  const learned = learnedMoveSet(poke, mode);
  const toKatakana = (s: string) =>
    s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
  const q = normalizeQuery(query); // ひらがな・ローマ字対応

  const matches = (m: Move) => q === "" || toKatakana(m.n).includes(q);

  const learnedHits: { move: Move; learned: boolean }[] = [];
  const otherHits: { move: Move; learned: boolean }[] = [];
  for (let i = 0; i < MOVES.length; i++) {
    const m = MOVES[i];
    if (!matches(m)) continue;
    if (learned.has(i)) learnedHits.push({ move: m, learned: true });
    else otherHits.push({ move: m, learned: false });
  }
  // 覚える技が無い(ポケモン未選択)場合は全技から
  if (learned.size === 0) return q === "" ? [] : otherHits.slice(0, limit * 2);
  // 空クエリ: 覚える技一覧を表示
  if (q === "") return learnedHits.slice(0, 60);
  return [...learnedHits.slice(0, limit), ...otherHits.slice(0, limit)];
}

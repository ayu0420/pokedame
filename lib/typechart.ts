// タイプ定義 (idはPokeAPI準拠: 1=ノーマル 〜 18=フェアリー)

export const TYPE_NAMES: Record<number, string> = {
  1: "ノーマル",
  2: "かくとう",
  3: "ひこう",
  4: "どく",
  5: "じめん",
  6: "いわ",
  7: "むし",
  8: "ゴースト",
  9: "はがね",
  10: "ほのお",
  11: "みず",
  12: "くさ",
  13: "でんき",
  14: "エスパー",
  15: "こおり",
  16: "ドラゴン",
  17: "あく",
  18: "フェアリー",
};

export const TYPE_COLORS: Record<number, string> = {
  1: "#9fa19f",
  2: "#ff8000",
  3: "#81b9ef",
  4: "#9141cb",
  5: "#915121",
  6: "#afa981",
  7: "#91a119",
  8: "#704170",
  9: "#60a1b8",
  10: "#e62829",
  11: "#2980ef",
  12: "#3fa129",
  13: "#fac000",
  14: "#ef4179",
  15: "#3fd8ff",
  16: "#5060e1",
  17: "#50413f",
  18: "#ef70ef",
};

export const TYPE_IDS = Object.keys(TYPE_NAMES).map(Number);

// 攻撃タイプ → {防御タイプ: 倍率} (記載なしは×1)
const CHART: Record<number, Record<number, number>> = {
  1: { 6: 0.5, 8: 0, 9: 0.5 },
  2: { 1: 2, 3: 0.5, 4: 0.5, 6: 2, 7: 0.5, 8: 0, 9: 2, 14: 0.5, 15: 2, 17: 2, 18: 0.5 },
  3: { 2: 2, 6: 0.5, 7: 2, 9: 0.5, 12: 2, 13: 0.5 },
  4: { 4: 0.5, 5: 0.5, 6: 0.5, 8: 0.5, 9: 0, 12: 2, 18: 2 },
  5: { 3: 0, 4: 2, 6: 2, 7: 0.5, 9: 2, 10: 2, 12: 0.5, 13: 2 },
  6: { 2: 0.5, 3: 2, 5: 0.5, 7: 2, 9: 0.5, 10: 2, 15: 2 },
  7: { 2: 0.5, 3: 0.5, 4: 0.5, 8: 0.5, 9: 0.5, 10: 0.5, 12: 2, 14: 2, 17: 2, 18: 0.5 },
  8: { 1: 0, 8: 2, 14: 2, 17: 0.5 },
  9: { 6: 2, 9: 0.5, 10: 0.5, 11: 0.5, 13: 0.5, 15: 2, 18: 2 },
  10: { 6: 0.5, 7: 2, 9: 2, 10: 0.5, 11: 0.5, 12: 2, 15: 2, 16: 0.5 },
  11: { 5: 2, 6: 2, 10: 2, 11: 0.5, 12: 0.5, 16: 0.5 },
  12: { 3: 0.5, 4: 0.5, 5: 2, 6: 2, 7: 0.5, 9: 0.5, 10: 0.5, 11: 2, 12: 0.5, 16: 0.5 },
  13: { 3: 2, 5: 0, 11: 2, 12: 0.5, 13: 0.5, 16: 0.5 },
  14: { 2: 2, 4: 2, 9: 0.5, 14: 0.5, 17: 0 },
  15: { 3: 2, 5: 2, 9: 0.5, 10: 0.5, 11: 0.5, 12: 2, 15: 0.5, 16: 2 },
  16: { 9: 0.5, 16: 2, 18: 0 },
  17: { 2: 0.5, 8: 2, 14: 2, 17: 0.5, 18: 0.5 },
  18: { 2: 2, 4: 0.5, 9: 0.5, 10: 0.5, 16: 2, 17: 2 },
};

export function effectiveness(moveType: number, defTypes: number[]): number {
  let mul = 1;
  for (const t of defTypes) mul *= CHART[moveType]?.[t] ?? 1;
  return mul;
}

// タイプ一致倍率 (テラスタル考慮)。返り値は4096ベース
export function stabMultiplier(
  moveType: number,
  attackerTypes: number[],
  teraType: number | null,
  adaptability: boolean
): number {
  const matchesOriginal = attackerTypes.includes(moveType);
  if (teraType !== null) {
    const matchesTera = teraType === moveType;
    if (matchesTera && matchesOriginal) return adaptability ? 9216 : 8192; // 2倍 (適応力2.25)
    if (matchesTera) return adaptability ? 8192 : 6144;
    if (matchesOriginal) return 6144; // テラス後も元タイプ一致は1.5倍
    return 4096;
  }
  if (matchesOriginal) return adaptability ? 8192 : 6144;
  return 4096;
}

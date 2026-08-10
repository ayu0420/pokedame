// 実数値計算

export function calcHP(base: number, iv: number, ev: number, level: number): number {
  if (base === 1) return 1; // ヌケニン
  return (
    Math.floor(((base * 2 + iv + Math.floor(ev / 4)) * level) / 100) + level + 10
  );
}

// nature: -1 (下降) / 0 (無補正) / +1 (上昇)
export function calcStat(
  base: number,
  iv: number,
  ev: number,
  level: number,
  nature: number
): number {
  const raw = Math.floor(((base * 2 + iv + Math.floor(ev / 4)) * level) / 100) + 5;
  const mul = nature > 0 ? 1.1 : nature < 0 ? 0.9 : 1;
  return Math.floor(raw * mul);
}

export const EV_MAX = 252;

export function clampEv(v: number): number {
  return Math.max(0, Math.min(EV_MAX, v));
}

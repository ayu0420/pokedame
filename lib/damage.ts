// ポケモン第9世代準拠のダメージ計算エンジン
// 補正値は本家同様の4096ベース整数で扱う (例: ×1.5 = 6144/4096)

export type CalcInput = {
  level: number;
  power: number;
  attack: number;
  defense: number;
  atkRank: number; // -6 〜 +6
  defRank: number; // -6 〜 +6
  stabMul: number; // 4096 (なし) / 6144 (×1.5) / 8192 (適応力×2)
  typeEff: number; // 0.25 / 0.5 / 1 / 2 / 4
  crit: boolean;
  burn: boolean;
  spread: boolean; // 複数対象 (ダブル)
  powerMods: number[]; // 威力補正 (4096ベース)
  attackMods: number[]; // 攻撃力補正
  defenseMods: number[]; // 防御力補正
  damageMods: number[]; // ダメージ補正
  weatherDmg: number; // 天候によるダメージ補正 (6144 / 2048 / 4096)
};

export type KoResult = {
  min: number;
  max: number;
  minPct: number;
  maxPct: number;
  verdict: string; // 例: "確定2発" / "乱数1発 (37.5%)"
  rolls: number[];
};

// 五捨五超入 (0.5ちょうどは切り捨て)
function pokeRound(n: number): number {
  return n % 1 > 0.5 ? Math.ceil(n) : Math.floor(n);
}

// 複数補正を4096ベースで連結する
function chainMods(mods: number[]): number {
  let cur = 4096;
  for (const m of mods) cur = pokeRound((cur * m) / 4096);
  return cur;
}

function applyChain(value: number, mods: number[]): number {
  const chain = chainMods(mods);
  return pokeRound((value * chain) / 4096);
}

function rankMultiplier(rank: number): number {
  return rank >= 0 ? (2 + rank) / 2 : 2 / (2 - rank);
}

export function calcRolls(i: CalcInput): number[] {
  if (i.power <= 0 || i.attack <= 0 || i.defense <= 0) return [];

  const power = Math.max(1, applyChain(i.power, i.powerMods));

  // 急所時は攻撃側の下降ランク・防御側の上昇ランクを無視する
  const atkRank = i.crit && i.atkRank < 0 ? 0 : i.atkRank;
  const defRank = i.crit && i.defRank > 0 ? 0 : i.defRank;

  let atk = Math.floor(i.attack * rankMultiplier(atkRank));
  atk = Math.max(1, applyChain(atk, i.attackMods));
  let def = Math.floor(i.defense * rankMultiplier(defRank));
  def = Math.max(1, applyChain(def, i.defenseMods));

  let base =
    Math.floor(
      Math.floor(
        (Math.floor((i.level * 2) / 5 + 2) * power * atk) / def
      ) / 50
    ) + 2;

  if (i.spread) base = pokeRound((base * 3072) / 4096);
  if (i.weatherDmg !== 4096) base = pokeRound((base * i.weatherDmg) / 4096);
  if (i.crit) base = pokeRound((base * 6144) / 4096);

  const rolls: number[] = [];
  for (let r = 85; r <= 100; r++) {
    let d = Math.floor((base * r) / 100);
    if (i.stabMul !== 4096) d = pokeRound((d * i.stabMul) / 4096);
    d = Math.floor(d * i.typeEff);
    if (i.burn) d = Math.floor(d / 2);
    d = applyChain(d, i.damageMods);
    rolls.push(Math.max(1, d));
  }
  return rolls;
}

// 複数の乱数セットを順に加算して、合計が target 以上になる確率 (DP)
function koProbSets(sets: number[][], target: number): number {
  if (target <= 0) return 1;
  let probs = new Float64Array(target + 1);
  probs[0] = 1;
  for (const rolls of sets) {
    const next = new Float64Array(target + 1);
    for (let s = 0; s < target; s++) {
      const p = probs[s];
      if (p === 0) continue;
      for (const d of rolls) {
        const t = Math.min(target, s + d);
        next[t] += p / rolls.length;
      }
    }
    next[target] += probs[target];
    probs = next;
  }
  return probs[target];
}

// オボンのみ等の条件付き回復 (残りHPがthreshold以下になったら1回だけheal回復)
export type BerryHeal = { threshold: number; heal: number };

// 1回の攻撃 = hitSets (連続技なら複数セット)。定数ダメージ・オボン込みで確定数を判定する
// entry: 登場時に受ける定数 (ステロ等) / residual: 毎ターン定数 (回復はマイナス)
export function analyzeHits(
  hitSets: number[][],
  hp: number,
  entry = 0,
  residual = 0,
  berry: BerryHeal | null = null
): KoResult | null {
  if (hitSets.length === 0 || hitSets.some((s) => s.length === 0) || hp <= 0)
    return null;
  let min = 0;
  let max = 0;
  for (const s of hitSets) {
    min += Math.min(...s);
    max += Math.max(...s);
  }
  const minPct = (min / hp) * 100;
  const maxPct = (max / hp) * 100;
  const hasConst = entry !== 0 || residual !== 0 || berry !== null;
  const suffix = hasConst ? " ※定数込み" : "";
  const base = { min, max, minPct, maxPct, rolls: hitSets[0] };

  if (hp - entry <= 0) {
    return { ...base, verdict: "定数のみで確定" };
  }

  // 残りHPを追いながらの決定的シミュレーション (全ロール固定でKOまでの攻撃回数)
  const simulate = (pick: (s: number[]) => number): number => {
    let r = hp - entry;
    let berryUsed = berry === null;
    const tryBerry = () => {
      if (!berryUsed && berry && r > 0 && r <= berry.threshold) {
        r = Math.min(hp, r + berry.heal);
        berryUsed = true;
      }
    };
    tryBerry();
    for (let u = 1; u <= 60; u++) {
      for (const s of hitSets) {
        r -= pick(s);
        if (r <= 0) return u;
        tryBerry();
      }
      r -= residual;
      if (r <= 0) return u;
      r = Math.min(hp, r);
      tryBerry();
    }
    return -1;
  };
  const nLow = simulate((s) => Math.max(...s));
  const nHigh = simulate((s) => Math.min(...s));
  if (nLow < 0) {
    return {
      ...base,
      verdict: residual < 0 ? "倒せない (回復量超過)" : "60発以上かかる",
    };
  }
  if (nLow > 50) return { ...base, verdict: "50発以上" };
  if (nLow === nHigh) return { ...base, verdict: `確定${nLow}発${suffix}` };

  // nLow回以内に倒せる確率: 残りHP×オボン使用済みフラグの2状態DP
  const p = koProbRemaining(hitSets, hp, entry, residual, berry, nLow) * 100;
  const pText = p >= 99.95 ? "99.9" : p < 0.05 ? "0.1" : p.toFixed(1);
  return { ...base, verdict: `乱数${nLow}発 (${pText}%)${suffix}` };
}

// nTurns回の攻撃でKOできる確率 (残りHPの分布をDPで追う)
function koProbRemaining(
  hitSets: number[][],
  hp: number,
  entry: number,
  residual: number,
  berry: BerryHeal | null,
  nTurns: number
): number {
  // probs[state][r] = オボン未使用(0)/使用済(1) で残りHPがrの確率
  let probs = [new Float64Array(hp + 1), new Float64Array(hp + 1)];
  let ko = 0;
  const applyBerry = (r: number, state: number): [number, number] => {
    if (state === 0 && berry && r > 0 && r <= berry.threshold) {
      return [Math.min(hp, r + berry.heal), 1];
    }
    return [r, state];
  };
  {
    const r0 = hp - entry;
    const [r1, s1] = applyBerry(r0, berry ? 0 : 1);
    probs[s1][r1] = 1;
  }
  for (let turn = 0; turn < nTurns; turn++) {
    for (const rolls of hitSets) {
      const next = [new Float64Array(hp + 1), new Float64Array(hp + 1)];
      for (let state = 0; state < 2; state++) {
        for (let r = 1; r <= hp; r++) {
          const p = probs[state][r];
          if (p === 0) continue;
          for (const d of rolls) {
            const r2 = r - d;
            if (r2 <= 0) {
              ko += p / rolls.length;
            } else {
              const [r3, s3] = applyBerry(r2, state);
              next[s3][r3] += p / rolls.length;
            }
          }
        }
      }
      probs = next;
    }
    // ターン終了時の定数ダメージ・回復
    if (residual !== 0) {
      const next = [new Float64Array(hp + 1), new Float64Array(hp + 1)];
      for (let state = 0; state < 2; state++) {
        for (let r = 1; r <= hp; r++) {
          const p = probs[state][r];
          if (p === 0) continue;
          const r2 = Math.min(hp, r - residual);
          if (r2 <= 0) {
            ko += p;
          } else {
            const [r3, s3] = applyBerry(r2, state);
            next[s3][r3] += p;
          }
        }
      }
      probs = next;
    }
  }
  return ko;
}

export function analyze(rolls: number[], hp: number): KoResult | null {
  return analyzeHits([rolls], hp);
}

// 複数攻撃の合算: 全攻撃を当てたときの合計ダメージ範囲とKO率
export function comboAnalyze(
  rollSets: number[][],
  hp: number
): { min: number; max: number; minPct: number; maxPct: number; ko: number } | null {
  if (rollSets.length === 0 || hp <= 0) return null;
  let min = 0;
  let max = 0;
  for (const rolls of rollSets) {
    min += Math.min(...rolls);
    max += Math.max(...rolls);
  }
  let probs = new Float64Array(hp + 1);
  probs[0] = 1;
  for (const rolls of rollSets) {
    const next = new Float64Array(hp + 1);
    for (let s = 0; s < hp; s++) {
      const p = probs[s];
      if (p === 0) continue;
      for (const d of rolls) {
        const t = Math.min(hp, s + d);
        next[t] += p / rolls.length;
      }
    }
    next[hp] += probs[hp];
    probs = next;
  }
  return {
    min,
    max,
    minPct: (min / hp) * 100,
    maxPct: (max / hp) * 100,
    ko: probs[hp],
  };
}

// 全角数字→半角変換 + 数字以外を除去
export function normalizeDigits(s: string): string {
  return s
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[^0-9]/g, "");
}

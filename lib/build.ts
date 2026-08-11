// UI状態からダメージ計算への組み立て

import { analyzeHits, calcRolls, type BerryHeal, type KoResult } from "./damage";
import {
  ATK_ABILITY_EFFECTS,
  ATK_ITEMS,
  DEF_ABILITY_EFFECTS,
  DEF_ITEMS,
  EXTRA_EFFECTS,
  activeEffects,
  type Effect,
  type EffectCtx,
  type Field,
  type Weather,
} from "./effects";
import { getPokemon } from "./pokedex";
import { calcHP, calcStat } from "./stats";
import { effectiveness, stabMultiplier } from "./typechart";
import { CONDITIONAL_POWER, dynamaxPower, zMovePower, type Mode } from "./modes";

export type AtkState = {
  pid: number | null;
  level: string;
  ev: string;
  iv: string;
  nature: number; // -1/0/1
  rank: number;
  manualStat: string; // ポケモン未選択時の実数値
  ability: string;
  item: string;
  manualFx: string[]; // 発動中の手動効果id
  tera: number | null; // SVモードのみ有効
  dyna: boolean; // 剣盾モード: ダイマックス技として計算
  zmove: boolean; // USUMモード: Zワザとして計算
  burn: boolean;
};

export type DefState = {
  pid: number | null;
  level: string;
  hpEv: string;
  hpIv: string;
  ev: string;
  iv: string;
  nature: number;
  rank: number;
  manualHp: string;
  manualStat: string;
  ability: string;
  item: string;
  manualFx: string[];
  tera: number | null; // SVモードのみ有効
  dyna: boolean; // 剣盾モード: ダイマックスでHP2倍
  consts: string[]; // 定数ダメージ・回復 (CONST_OPTIONSのid)
  foulAtk: string; // イカサマ用の攻撃実数値 (空なら無振り自動)
};

// ---- 定数ダメージ・回復 (確定数に反映) ----
export const CONST_OPTIONS = [
  { id: "rock", label: "ステルスロック" }, // 相性から自動計算
  { id: "poison", label: "どく (毎T 1/8)" },
  { id: "burn", label: "やけど (毎T 1/16)" },
  { id: "leech", label: "やどりぎ (毎T 1/8)" },
  { id: "weather", label: "砂・雪ダメ (毎T 1/16)" },
  { id: "leftovers", label: "たべのこし (回復 1/16)" },
  { id: "grassheal", label: "グラス回復 (1/16)" },
  { id: "sitrus", label: "オボンのみ (50%以下で25%回復)" },
] as const;

// まきびしは重ねた回数でダメージが変わる (1回=1/8, 2回=1/6, 3回=1/4)
export const SPIKES_OPTIONS = [
  { id: "spikes1", label: "まきびし1回 (1/8)", div: 8 },
  { id: "spikes2", label: "まきびし2回 (1/6)", div: 6 },
  { id: "spikes3", label: "まきびし3回 (1/4)", div: 4 },
] as const;

// 定数idの表示ラベル (旧形式 "spikes" も含む)
export function constLabel(id: string): string | undefined {
  if (id === "spikes") return "まきびし1回 (1/8)";
  return (
    CONST_OPTIONS.find((c) => c.id === id)?.label ??
    SPIKES_OPTIONS.find((c) => c.id === id)?.label
  );
}

// オボンのみ: 残りHPが半分以下になったら1回だけ1/4回復
export function sitrusBerry(ids: string[], hp: number): BerryHeal | null {
  if (!ids.includes("sitrus")) return null;
  return { threshold: Math.floor(hp / 2), heal: Math.max(1, Math.floor(hp / 4)) };
}

export function computeConsts(
  ids: string[],
  hp: number,
  defTypes: number[]
): { entry: number; residual: number; chips: Applied[] } {
  const on = new Set(ids);
  let entry = 0;
  let residual = 0;
  const chips: Applied[] = [];
  const frac = (n: number) => Math.max(1, Math.floor(hp / n));
  if (on.has("rock")) {
    const eff = defTypes.length > 0 ? effectiveness(6, defTypes) : 1;
    const dmg = Math.max(1, Math.floor((hp * eff) / 8));
    entry += dmg;
    chips.push({ name: "ステロ", label: `-${dmg}` });
  }
  // まきびし (旧形式 "spikes" は1回扱い)
  const spikesDiv = on.has("spikes3") ? 4 : on.has("spikes2") ? 6 : on.has("spikes1") || on.has("spikes") ? 8 : 0;
  if (spikesDiv > 0) {
    entry += frac(spikesDiv);
    chips.push({ name: "まきびし", label: `-${frac(spikesDiv)}` });
  }
  if (on.has("poison")) {
    residual += frac(8);
    chips.push({ name: "どく", label: `毎T-${frac(8)}` });
  }
  if (on.has("burn")) {
    residual += frac(16);
    chips.push({ name: "やけど(定数)", label: `毎T-${frac(16)}` });
  }
  if (on.has("leech")) {
    residual += frac(8);
    chips.push({ name: "やどりぎ", label: `毎T-${frac(8)}` });
  }
  if (on.has("weather")) {
    residual += frac(16);
    chips.push({ name: "天候ダメ", label: `毎T-${frac(16)}` });
  }
  if (on.has("leftovers")) {
    residual -= frac(16);
    chips.push({ name: "たべのこし", label: `毎T+${frac(16)}` });
  }
  if (on.has("grassheal")) {
    residual -= frac(16);
    chips.push({ name: "グラス回復", label: `毎T+${frac(16)}` });
  }
  return { entry, residual, chips };
}

export type MoveState = {
  name: string; // 表示用 (手入力時は "")
  type: number;
  power: string;
  cls: 0 | 1;
  crit: boolean;
  effOverride: number | null; // null=自動
  stabManual: number; // ポケモン未選択時のみ使用 (4096/6144/8192)
  hits: number; // 連続技の回数 (1〜)
  parental: boolean; // おやこあい (2発目×0.25)
  boost: number; // アシストパワー等の能力上昇合計段階
  boosted: boolean; // はたきおとす等の条件付き威力上昇を発動するか
};

export type GlobalCond = {
  weather: Weather;
  field: Field;
  wall: 0 | 1 | 2; // なし / あり / あり(ダブル)
  spread: boolean;
  extras: string[]; // EXTRA_EFFECTS の id
};

export type Applied = { name: string; label: string };

// 攻撃スロット (複数アタッカーの合算計算用)
export type AttackerSlot = {
  atk: AtkState;
  move: MoveState;
  enabled: boolean;
};

export type ComputeResult = {
  ko: KoResult | null;
  rolls: number[]; // 1発あたりの乱数
  hitSets: number[][]; // 1回の攻撃に含まれる全ヒットの乱数セット
  eff: number;
  stab: number;
  attackStat: number;
  defStat: number;
  hpStat: number;
  applied: Applied[];
};

export type Overrides = {
  atkEv?: number;
  atkNature?: number;
  defHpEv?: number;
  defEv?: number;
  defNature?: number;
};

const num = (s: string, fallback = 0) => {
  const n = parseInt(s, 10);
  return Number.isFinite(n) ? n : fallback;
};

export function compute(
  atk: AtkState,
  def: DefState,
  move: MoveState,
  glob: GlobalCond,
  mode: Mode,
  over: Overrides = {}
): ComputeResult | null {
  let power = num(move.power);
  if (power <= 0) return null;

  // ギミック (世代ごと): テラスタルはSV、ダイマックスは剣盾、ZワザはUSUMのみ
  const gimmickChips: Applied[] = [];
  const atkTera = mode.gimmick === "tera" ? atk.tera : null;
  const defTera = mode.gimmick === "tera" ? def.tera : null;
  if (mode.gimmick === "dynamax" && atk.dyna) {
    power = dynamaxPower(power, move.type);
    gimmickChips.push({ name: "ダイマックス技", label: `威力${power}` });
  }
  if (mode.gimmick === "zmove" && atk.zmove) {
    power = zMovePower(power);
    gimmickChips.push({ name: "Zワザ", label: `威力${power}` });
  }

  const atkPoke = getPokemon(atk.pid);
  const defPoke = getPokemon(def.pid);
  // チャンピオンズ: Lv50固定・個体値31固定・能力P(0〜32)は努力値×8相当
  const atkLevel = mode.fixedLevel ? 50 : Math.max(1, num(atk.level, 50));
  const defLevel = mode.fixedLevel ? 50 : Math.max(1, num(def.level, 50));
  const toEv = (v: number) => (mode.key === "champions" ? v * 8 : v);
  const atkIv = mode.fixedIv ? 31 : num(atk.iv, 31);
  const defIv = mode.fixedIv ? 31 : num(def.iv, 31);
  const defHpIv = mode.fixedIv ? 31 : num(def.hpIv, 31);

  // ---- 実数値 ----
  const atkStatIndex = move.cls === 0 ? 1 : 3; // A or C
  const defStatIndex = move.cls === 0 ? 2 : 4; // B or D
  let attackStat = atkPoke
    ? calcStat(
        atkPoke.s[atkStatIndex],
        atkIv,
        toEv(over.atkEv ?? num(atk.ev)),
        atkLevel,
        over.atkNature ?? atk.nature
      )
    : num(atk.manualStat);

  // イカサマ: 相手(防御側)の攻撃実数値で計算する
  // 手入力があればそれを、無ければ無振り(補正なし)の値を自動使用
  const isFoulPlay = move.name === "イカサマ";
  if (isFoulPlay) {
    const auto = defPoke ? calcStat(defPoke.s[1], defIv, 0, defLevel, 0) : 0;
    attackStat = num(def.foulAtk) || auto || attackStat;
    gimmickChips.push({ name: "イカサマ", label: `相手の攻撃${attackStat}で計算` });
  }
  const defStat = defPoke
    ? calcStat(
        defPoke.s[defStatIndex],
        defIv,
        toEv(over.defEv ?? num(def.ev)),
        defLevel,
        over.defNature ?? def.nature
      )
    : num(def.manualStat);
  let hpStat = defPoke
    ? calcHP(defPoke.s[0], defHpIv, toEv(over.defHpEv ?? num(def.hpEv)), defLevel)
    : num(def.manualHp);
  if (mode.gimmick === "dynamax" && def.dyna) {
    hpStat *= 2;
    gimmickChips.push({ name: "ダイマックス(相手)", label: "HP×2" });
  }

  if (attackStat <= 0 || defStat <= 0) return null;

  // ---- 相性・一致 ----
  const defTypes = defTera !== null ? [defTera] : (defPoke?.t ?? []);
  const autoEff = defTypes.length > 0 ? effectiveness(move.type, defTypes) : 1;
  const eff = move.effOverride ?? autoEff;
  const adaptability = atk.ability === "てきおうりょく";
  let stab = atkPoke
    ? stabMultiplier(move.type, atkPoke.t, atkTera, adaptability)
    : move.stabManual;
  // へんげんじざい/リベロ: 発動トグルONなら技タイプに変化して常に一致
  if (
    (atk.ability === "へんげんじざい" || atk.ability === "リベロ") &&
    atk.manualFx.includes("protean-on") &&
    stab < 6144
  ) {
    stab = 6144;
  }

  const ctx: EffectCtx = {
    moveType: move.type,
    moveClass: move.cls,
    power,
    eff,
    crit: move.crit,
    weather: glob.weather,
    field: glob.field,
  };

  // ---- 補正収集 ----
  const manualOn = new Set([...atk.manualFx, ...def.manualFx]);
  const applied: Applied[] = [...gimmickChips];
  const mods: Record<Effect["kind"], number[]> = {
    power: [],
    attack: [],
    defense: [],
    damage: [],
  };
  const add = (name: string, effects: Effect[]) => {
    for (const e of effects) {
      mods[e.kind].push(e.mul);
      applied.push({ name, label: e.label });
    }
  };

  add(atk.ability, activeEffects(ATK_ABILITY_EFFECTS[atk.ability], ctx, manualOn));
  const atkItem = ATK_ITEMS.find((i) => i.id === atk.item);
  if (atkItem) add(atkItem.name, activeEffects(atkItem.effects, ctx, manualOn));
  add(def.ability, activeEffects(DEF_ABILITY_EFFECTS[def.ability], ctx, manualOn));
  const defItem = DEF_ITEMS.find((i) => i.id === def.item);
  if (defItem) add(defItem.name, activeEffects(defItem.effects, ctx, manualOn));

  const extraSet = new Set(glob.extras);
  add(
    "状況補正",
    EXTRA_EFFECTS.filter((e) => extraSet.has(e.id))
  );

  // 条件付き威力上昇技 (はたきおとす・たたりめ等、チェックで発動)
  if (move.boosted && CONDITIONAL_POWER[move.name]) {
    const cp = CONDITIONAL_POWER[move.name];
    mods.power.push(cp.mul);
    applied.push({ name: move.name, label: cp.label });
  }

  // ---- 天候 ----
  let weatherDmg = 4096;
  if (glob.weather === "sun") {
    if (move.type === 10) weatherDmg = 6144;
    if (move.type === 11) weatherDmg = 2048;
  } else if (glob.weather === "rain") {
    if (move.type === 11) weatherDmg = 6144;
    if (move.type === 10) weatherDmg = 2048;
  } else if (glob.weather === "sand") {
    if (move.cls === 1 && defTypes.includes(6)) {
      mods.defense.push(6144);
      applied.push({ name: "すなあらし", label: "岩の特防×1.5" });
    }
  } else if (glob.weather === "snow") {
    if (move.cls === 0 && defTypes.includes(15)) {
      mods.defense.push(6144);
      applied.push({ name: "ゆき", label: "氷の防御×1.5" });
    }
  }
  if (weatherDmg !== 4096) {
    applied.push({
      name: glob.weather === "sun" ? "にほんばれ" : "あめ",
      label: `ダメ×${weatherDmg === 6144 ? "1.5" : "0.5"}`,
    });
  }

  // ---- フィールド ----
  const fieldBoost: Record<Field, number> = {
    none: 0,
    electric: 13,
    grassy: 12,
    psychic: 14,
    misty: 0,
  };
  if (glob.field !== "none" && glob.field !== "misty" && move.type === fieldBoost[glob.field]) {
    mods.power.push(5325);
    applied.push({ name: "フィールド", label: "威×1.3" });
  }
  if (glob.field === "misty" && move.type === 16) {
    mods.power.push(2048);
    applied.push({ name: "ミストフィールド", label: "ドラゴン威×0.5" });
  }

  // ---- 壁 (急所時は無視) ----
  if (glob.wall > 0 && !move.crit) {
    mods.damage.push(glob.wall === 1 ? 2048 : 2732);
    applied.push({ name: "壁", label: glob.wall === 1 ? "ダメ×0.5" : "ダメ×0.66" });
  }

  // ---- やけど (こんじょうは半減無効) ----
  const burn = atk.burn && move.cls === 0 && atk.ability !== "こんじょう";
  if (burn) applied.push({ name: "やけど", label: "ダメ×0.5" });
  if (glob.spread) applied.push({ name: "複数対象", label: "ダメ×0.75" });
  if (move.crit) applied.push({ name: "急所", label: "ダメ×1.5" });

  const calcInput = {
    level: atkLevel,
    power,
    attack: attackStat,
    defense: defStat,
    // イカサマは自分の攻撃ランク・攻撃側の攻撃力補正 (ハチマキ等) を使わない
    atkRank: isFoulPlay ? 0 : atk.rank,
    defRank: def.rank,
    stabMul: stab,
    typeEff: eff,
    crit: move.crit,
    burn,
    spread: glob.spread,
    powerMods: mods.power,
    attackMods: isFoulPlay ? [] : mods.attack,
    defenseMods: mods.defense,
    damageMods: mods.damage,
    weatherDmg,
  };
  const rolls = calcRolls(calcInput);

  // 連続技・おやこあい: 1回の攻撃を複数ヒットのセットにする
  let hitSets: number[][] = [rolls];
  if (move.parental) {
    const quarter = calcRolls({ ...calcInput, powerMods: [...mods.power, 1024] });
    hitSets = [rolls, quarter];
    applied.push({ name: "おやこあい", label: "2発目×0.25" });
  } else if (move.hits > 1) {
    hitSets = Array.from({ length: move.hits }, () => rolls);
    applied.push({ name: "連続技", label: `${move.hits}回` });
  }

  // 定数ダメージ・回復 (オボンのみは条件付き回復として別扱い)
  const { entry, residual, chips } = computeConsts(def.consts, hpStat, defTypes);
  applied.push(...chips);
  const berry = sitrusBerry(def.consts, hpStat);
  if (berry) {
    applied.push({ name: "オボンのみ", label: `50%以下で+${berry.heal}` });
  }

  return {
    ko: analyzeHits(hitSets, hpStat, entry, residual, berry),
    rolls,
    hitSets,
    eff,
    stab,
    attackStat,
    defStat,
    hpStat,
    applied,
  };
}

// ---- 複数攻撃の合算 ----
// 有効な全攻撃を1巡として、定数・オボン込みで合計ダメージと確定数を出す
export function combineResults(
  results: (ComputeResult | null)[],
  def: DefState,
  mode: Mode
): KoResult | null {
  const valid = results.filter((r): r is ComputeResult => !!r && !!r.ko);
  if (valid.length < 2) return null;
  const hp = valid[0].hpStat;
  const defPoke = getPokemon(def.pid);
  const defTypes =
    mode.gimmick === "tera" && def.tera !== null ? [def.tera] : (defPoke?.t ?? []);
  const { entry, residual } = computeConsts(def.consts, hp, defTypes);
  const berry = sitrusBerry(def.consts, hp);
  return analyzeHits(
    valid.flatMap((r) => r.hitSets),
    hp,
    entry,
    residual,
    berry
  );
}

// ---- 防御側 H+B(D) 合算スイープ ----
// 合計ポイントごとに「最も硬くなる配分」を探し、判定が変わるラインを返す

export type HBSegment = {
  from: number; // 合計ポイント
  to: number;
  hpEv: number; // 最適配分
  defEv: number;
  verdict: string;
  min: number;
  max: number;
  minPct: number;
  maxPct: number;
};

export function sweepDefenseHB(
  atk: AtkState,
  def: DefState,
  move: MoveState,
  glob: GlobalCond,
  mode: Mode
): HBSegment[] {
  const poke = getPokemon(def.pid);
  if (!poke) return [];
  const evMax = mode.evMax;
  const splitStep = mode.evStep;
  const totalStep = mode.key === "champions" ? 1 : 8;
  const level = mode.fixedLevel ? 50 : Math.max(1, parseInt(def.level, 10) || 50);
  const toEv = (v: number) => (mode.key === "champions" ? v * 8 : v);
  const hpIv = mode.fixedIv ? 31 : parseInt(def.hpIv, 10) || 31;

  // ダメージ乱数は防御ポイントのみ、HPはHPポイントのみに依存するので事前計算する
  const hitSetsBy = new Map<number, { hitSets: number[][]; maxUse: number }>();
  for (let b = 0; b <= evMax; b += splitStep) {
    const r = compute(atk, def, move, glob, mode, { defEv: b, defHpEv: 0 });
    if (!r || r.rolls.length === 0) return [];
    const maxUse = r.hitSets.reduce((sum, s) => sum + Math.max(...s), 0);
    hitSetsBy.set(b, { hitSets: r.hitSets, maxUse });
  }
  const defTypes =
    mode.gimmick === "tera" && def.tera !== null ? [def.tera] : poke.t;
  const hpBy = new Map<
    number,
    { hp: number; entry: number; residual: number; berry: BerryHeal | null }
  >();
  for (let h = 0; h <= evMax; h += splitStep) {
    let hp = calcHP(poke.s[0], hpIv, toEv(h), level);
    if (mode.gimmick === "dynamax" && def.dyna) hp *= 2;
    const { entry, residual } = computeConsts(def.consts, hp, defTypes);
    hpBy.set(h, { hp, entry, residual, berry: sitrusBerry(def.consts, hp) });
  }

  const segs: HBSegment[] = [];
  for (let t = 0; t <= evMax * 2; t += totalStep) {
    let best:
      | {
          h: number;
          b: number;
          hitSets: number[][];
          hpInfo: { hp: number; entry: number; residual: number; berry: BerryHeal | null };
          score: number;
        }
      | null = null;
    for (let h = Math.max(0, t - evMax); h <= Math.min(evMax, t); h += splitStep) {
      const b = t - h;
      if (b % splitStep !== 0) continue;
      const sets = hitSetsBy.get(b);
      const hpInfo = hpBy.get(h);
      if (!sets || !hpInfo) continue;
      const score = sets.maxUse / hpInfo.hp; // 小さいほど硬い
      if (!best || score < best.score) {
        best = { h, b, hitSets: sets.hitSets, hpInfo, score };
      }
    }
    if (!best) continue;
    const ko = analyzeHits(
      best.hitSets,
      best.hpInfo.hp,
      best.hpInfo.entry,
      best.hpInfo.residual,
      best.hpInfo.berry
    );
    if (!ko) continue;
    const last = segs[segs.length - 1];
    if (last && last.verdict === ko.verdict) {
      last.to = t;
    } else {
      segs.push({
        from: t,
        to: t,
        hpEv: best.h,
        defEv: best.b,
        verdict: ko.verdict,
        min: ko.min,
        max: ko.max,
        minPct: ko.minPct,
        maxPct: ko.maxPct,
      });
    }
  }
  return segs;
}

// ---- 努力値スイープ (乱数ラインの逆算) ----
// 確定数・乱数%の判定が変わるところで行を区切る
export type SweepSegment = {
  from: number;
  to: number;
  verdict: string;
  min: number;
  max: number;
  maxPct: number;
  minPct: number;
};

export function sweep(
  run: (ev: number) => ComputeResult | null,
  evMax = 252,
  evStep = 4
): SweepSegment[] {
  const segments: SweepSegment[] = [];
  for (let ev = 0; ev <= evMax; ev += evStep) {
    const r = run(ev);
    const ko = r?.ko;
    if (!ko) continue;
    const last = segments[segments.length - 1];
    if (last && last.verdict === ko.verdict) {
      last.to = ev;
    } else {
      segments.push({
        from: ev,
        to: ev,
        verdict: ko.verdict,
        min: ko.min,
        max: ko.max,
        maxPct: ko.maxPct,
        minPct: ko.minPct,
      });
    }
  }
  return segments;
}

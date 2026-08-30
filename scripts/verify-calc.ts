// ダメージ計算エンジンの検証: @smogon/calc (Pokemon Showdown公式ライブラリ) と乱数16個を突き合わせる
// 実行: node --experimental-strip-types scripts/verify-calc.ts
import { calculate, Generations, Pokemon, Move, Field } from "@smogon/calc";
import { calcRolls, type CalcInput } from "../lib/damage.ts";

const gen = Generations.get(9);

type Case = {
  name: string;
  attacker: Pokemon;
  defender: Pokemon;
  move: Move;
  field?: Field;
  // うちのエンジンへの入力 (実数値はsmogon側から取る)
  ours: Omit<CalcInput, "attack" | "defense" | "level">;
};

const P = (name: string, opts: ConstructorParameters<typeof Pokemon>[2] = {}) =>
  new Pokemon(gen, name, { level: 50, ...opts });
const M = (name: string, opts: ConstructorParameters<typeof Move>[2] = {}) =>
  new Move(gen, name, opts);

const base = {
  atkRank: 0,
  defRank: 0,
  crit: false,
  burn: false,
  spread: false,
  powerMods: [] as number[],
  attackMods: [] as number[],
  defenseMods: [] as number[],
  damageMods: [] as number[],
  weatherDmg: 4096,
};

const cases: Case[] = [
  {
    name: "基本: ガブじしん→ヒードラン (一致1.5 相性4)",
    attacker: P("Garchomp", { nature: "Adamant", evs: { atk: 252 } }),
    defender: P("Heatran", { evs: { hp: 252 } }),
    move: M("Earthquake"),
    ours: { ...base, power: 100, stabMul: 6144, typeEff: 4 },
  },
  {
    name: "こだわりハチマキ (攻×1.5)",
    attacker: P("Garchomp", { nature: "Adamant", evs: { atk: 252 }, item: "Choice Band" }),
    defender: P("Heatran", { evs: { hp: 252 } }),
    move: M("Earthquake"),
    ours: { ...base, power: 100, stabMul: 6144, typeEff: 4, attackMods: [6144] },
  },
  {
    name: "いのちのたま (ダメ×1.3)",
    attacker: P("Garchomp", { nature: "Adamant", evs: { atk: 252 }, item: "Life Orb" }),
    defender: P("Heatran", { evs: { hp: 252 } }),
    move: M("Earthquake"),
    ours: { ...base, power: 100, stabMul: 6144, typeEff: 4, damageMods: [5324] },
  },
  {
    name: "たつじんのおび (抜群ダメ×1.2)",
    attacker: P("Garchomp", { nature: "Adamant", evs: { atk: 252 }, item: "Expert Belt" }),
    defender: P("Heatran", { evs: { hp: 252 } }),
    move: M("Earthquake"),
    ours: { ...base, power: 100, stabMul: 6144, typeEff: 4, damageMods: [4915] },
  },
  {
    name: "急所",
    attacker: P("Garchomp", { nature: "Adamant", evs: { atk: 252 } }),
    defender: P("Heatran", { evs: { hp: 252 } }),
    move: M("Earthquake", { isCrit: true }),
    ours: { ...base, power: 100, stabMul: 6144, typeEff: 4, crit: true },
  },
  {
    name: "やけど物理",
    attacker: P("Garchomp", { nature: "Adamant", evs: { atk: 252 }, status: "brn" }),
    defender: P("Heatran", { evs: { hp: 252 } }),
    move: M("Earthquake"),
    ours: { ...base, power: 100, stabMul: 6144, typeEff: 4, burn: true },
  },
  {
    name: "リフレクター",
    attacker: P("Garchomp", { nature: "Adamant", evs: { atk: 252 } }),
    defender: P("Heatran", { evs: { hp: 252 } }),
    move: M("Earthquake"),
    field: new Field({ defenderSide: { isReflect: true } }),
    ours: { ...base, power: 100, stabMul: 6144, typeEff: 4, damageMods: [2048] },
  },
  {
    name: "ダブル複数対象 + 壁",
    attacker: P("Garchomp", { nature: "Adamant", evs: { atk: 252 } }),
    defender: P("Heatran", { evs: { hp: 252 } }),
    move: M("Earthquake"),
    field: new Field({ gameType: "Doubles", defenderSide: { isReflect: true } }),
    ours: { ...base, power: 100, stabMul: 6144, typeEff: 4, spread: true, damageMods: [2732] },
  },
  {
    name: "テクニシャン (威×1.5) バレットパンチ",
    attacker: P("Scizor", { nature: "Adamant", evs: { atk: 252 }, ability: "Technician" }),
    defender: P("Heatran", { evs: { hp: 252 } }),
    move: M("Bullet Punch"),
    ours: { ...base, power: 40, stabMul: 6144, typeEff: 0.25, powerMods: [6144] },
  },
  {
    name: "ちからもち (攻×2)",
    attacker: P("Azumarill", { nature: "Adamant", evs: { atk: 252 }, ability: "Huge Power" }),
    defender: P("Heatran", { evs: { hp: 252 } }),
    move: M("Waterfall"),
    ours: { ...base, power: 80, stabMul: 6144, typeEff: 2, attackMods: [8192] },
  },
  {
    name: "マルチスケイル (被ダメ×0.5)",
    attacker: P("Garchomp", { nature: "Adamant", evs: { atk: 252 } }),
    defender: P("Dragonite", { evs: { hp: 252 }, ability: "Multiscale" }),
    move: M("Outrage"),
    ours: { ...base, power: 120, stabMul: 6144, typeEff: 2, damageMods: [2048] },
  },
  {
    name: "晴れ+炎技 (ダメ×1.5)",
    attacker: P("Heatran", { nature: "Modest", evs: { spa: 252 } }),
    defender: P("Garchomp", { evs: { hp: 252 } }),
    move: M("Flamethrower"),
    field: new Field({ weather: "Sun" }),
    ours: { ...base, power: 90, stabMul: 6144, typeEff: 0.5, weatherDmg: 6144 },
  },
  {
    name: "砂+岩の特防1.5 (特殊技)",
    attacker: P("Heatran", { nature: "Modest", evs: { spa: 252 } }),
    defender: P("Tyranitar", { evs: { hp: 252 } }),
    move: M("Flamethrower"),
    field: new Field({ weather: "Sand" }),
    ours: { ...base, power: 90, stabMul: 6144, typeEff: 0.5, defenseMods: [6144] },
  },
  {
    name: "ランク+2 vs ランク-1",
    attacker: P("Garchomp", { nature: "Adamant", evs: { atk: 252 }, boosts: { atk: 2 } }),
    defender: P("Heatran", { evs: { hp: 252 }, boosts: { def: -1 } }),
    move: M("Earthquake"),
    ours: { ...base, power: 100, stabMul: 6144, typeEff: 4, atkRank: 2, defRank: -1 },
  },
  {
    name: "急所はランク-1(防御上昇側)無視: atk-1 def+2 crit",
    attacker: P("Garchomp", { nature: "Adamant", evs: { atk: 252 }, boosts: { atk: -1 } }),
    defender: P("Heatran", { evs: { hp: 252 }, boosts: { def: 2 } }),
    move: M("Earthquake", { isCrit: true }),
    ours: { ...base, power: 100, stabMul: 6144, typeEff: 4, crit: true, atkRank: -1, defRank: 2 },
  },
  {
    name: "適応力 (一致×2)",
    attacker: P("Basculegion", { nature: "Adamant", evs: { atk: 252 }, ability: "Adaptability" }),
    defender: P("Heatran", { evs: { hp: 252 } }),
    move: M("Wave Crash"),
    ours: { ...base, power: 120, stabMul: 8192, typeEff: 2 },
  },
  {
    name: "はたきおとす (持ち物あり相手 威×1.5)",
    attacker: P("Weavile", { nature: "Adamant", evs: { atk: 252 } }),
    defender: P("Heatran", { evs: { hp: 252 }, item: "Leftovers" }),
    move: M("Knock Off"),
    ours: { ...base, power: 65, stabMul: 6144, typeEff: 1, powerMods: [6144] },
  },
  {
    name: "アクロバット (道具なし 威×2)",
    attacker: P("Talonflame", { nature: "Adamant", evs: { atk: 252 } }),
    defender: P("Heatran", { evs: { hp: 252 } }),
    move: M("Acrobatics"),
    ours: { ...base, power: 55, stabMul: 6144, typeEff: 0.5, powerMods: [8192] },
  },
  {
    name: "からげんき (状態異常 威×2)",
    attacker: P("Ursaluna", { nature: "Adamant", evs: { atk: 252 }, status: "brn", ability: "Guts" }),
    defender: P("Garchomp", { evs: { hp: 252 } }),
    move: M("Facade"),
    ours: {
      ...base,
      power: 70,
      stabMul: 6144,
      typeEff: 1,
      powerMods: [8192],
      attackMods: [6144], // こんじょう
      burn: false, // こんじょうはやけど半減無効
    },
  },
  {
    name: "複合: ハチマキ+抜群おび相当なし+やけど+壁",
    attacker: P("Garchomp", { nature: "Adamant", evs: { atk: 252 }, item: "Choice Band", status: "brn" }),
    defender: P("Heatran", { evs: { hp: 252 } }),
    move: M("Earthquake"),
    field: new Field({ defenderSide: { isReflect: true } }),
    ours: { ...base, power: 100, stabMul: 6144, typeEff: 4, attackMods: [6144], burn: true, damageMods: [2048] },
  },
];

let fails = 0;
for (const c of cases) {
  const result = calculate(gen, c.attacker, c.defender, c.move, c.field ?? new Field({}));
  const smogon = Array.isArray(result.damage)
    ? (result.damage as number[])
    : [result.damage as number];

  // 攻撃/防御の実数値はsmogonの生ステータスを使用 (ランク補正はエンジン側で処理)
  const isPhys = c.move.category === "Physical";
  const attack = isPhys ? c.attacker.rawStats.atk : c.attacker.rawStats.spa;
  const defense = isPhys ? c.defender.rawStats.def : c.defender.rawStats.spd;

  const ours = calcRolls({ ...c.ours, level: 50, attack, defense });

  const match = smogon.length === ours.length && smogon.every((v, i) => v === ours[i]);
  if (!match) {
    fails++;
    console.log(`✗ ${c.name}`);
    console.log(`  smogon: ${smogon.join(",")}`);
    console.log(`  ours  : ${ours.join(",")}`);
  } else {
    console.log(`✓ ${c.name} (${ours[0]}〜${ours[15]})`);
  }
}
console.log(fails === 0 ? "\nALL PASS" : `\n${fails} case(s) FAILED`);

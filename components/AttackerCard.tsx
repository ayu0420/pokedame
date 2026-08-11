"use client";

import Combobox from "./Combobox";
import NiceSelect from "./NiceSelect";
import { EvControl, NatureToggle, RankSelect, SmallInput, TeraSelect, TypeBadge } from "./controls";
import { Section, ToggleChip } from "./ui";
import { getPokemon, searchPokemon, type Pokemon } from "@/lib/pokedex";
import {
  ATK_ABILITY_EFFECTS,
  ATK_ITEMS,
  effectSummary,
  type Effect,
  type ItemDef,
} from "@/lib/effects";
import { calcStat } from "@/lib/stats";
import { TYPE_IDS, TYPE_NAMES } from "@/lib/typechart";
import {
  ALWAYS_CRIT_MOVES,
  BOOST_POWER_MOVES,
  boostMovePower,
  CONDITIONAL_POWER,
  defaultHits,
  movePower,
  searchMovesFor,
  type Mode,
} from "@/lib/modes";
import type { AtkState, MoveState } from "@/lib/build";

export function ManualToggles({
  effects,
  manualFx,
  onToggle,
}: {
  effects: Effect[] | undefined;
  manualFx: string[];
  onToggle: (id: string, on: boolean) => void;
}) {
  const manuals = (effects ?? []).filter((e) => e.manual);
  if (manuals.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {manuals.map((e) => (
        <ToggleChip
          key={e.id}
          label={`${e.manual} (${e.label})`}
          checked={manualFx.includes(e.id)}
          onChange={(on) => onToggle(e.id, on)}
        />
      ))}
    </div>
  );
}

// 特性セレクト: 効果を () で併記
export function AbilitySelect({
  pokemonAbilities,
  effectMap,
  value,
  onChange,
}: {
  pokemonAbilities: string[];
  effectMap: Record<string, Effect[]>;
  value: string;
  onChange: (v: string) => void;
}) {
  const effectAbilities = Object.keys(effectMap).filter(
    (a) => !pokemonAbilities.includes(a)
  );
  const opt = (a: string, group: string) => ({
    value: a,
    label: effectMap[a]
      ? `${a} (${effectSummary(effectMap[a])})`
      : a === "てきおうりょく"
        ? `${a} (一致×2)`
        : `${a} (補正なし)`,
    group,
  });
  const options = [
    { value: "", label: "なし / 影響なし" },
    ...pokemonAbilities.map((a) => opt(a, "このポケモンの特性")),
    ...effectAbilities.map((a) => opt(a, "補正のある特性一覧")),
  ];
  return (
    <NiceSelect
      label="特性"
      value={value}
      onChange={onChange}
      options={options}
      active={!!value && (!!effectMap[value] || value === "てきおうりょく")}
    />
  );
}

// 持ち物セレクト: 効果を () で併記
export function ItemSelect({
  items,
  value,
  onChange,
}: {
  items: ItemDef[];
  value: string;
  onChange: (v: string) => void;
}) {
  const options = [
    { value: "", label: "なし" },
    ...items.map((i) => ({
      value: i.id,
      label: `${i.name} (${effectSummary(i.effects)})`,
    })),
  ];
  return (
    <NiceSelect
      label="持ち物"
      value={value}
      onChange={onChange}
      options={options}
      active={!!value}
    />
  );
}

export default function AttackerCard({
  atk,
  setAtk,
  move,
  setMove,
  mode,
}: {
  atk: AtkState;
  setAtk: (p: Partial<AtkState>) => void;
  move: MoveState;
  setMove: (p: Partial<MoveState>) => void;
  mode: Mode;
}) {
  const poke = getPokemon(atk.pid);
  const statIndex = move.cls === 0 ? 1 : 3;
  const statLabel = move.cls === 0 ? "攻撃" : "特攻";
  const level = mode.fixedLevel ? 50 : parseInt(atk.level, 10) || 50;
  const iv = mode.fixedIv ? 31 : parseInt(atk.iv, 10) || 0;
  const evRaw = parseInt(atk.ev, 10) || 0;
  const ev = mode.key === "champions" ? evRaw * 8 : evRaw;
  const realStat = poke
    ? calcStat(poke.s[statIndex], iv, ev, level, atk.nature)
    : null;

  const abilityEffects = ATK_ABILITY_EFFECTS[atk.ability];
  const itemEffects = ATK_ITEMS.find((i) => i.id === atk.item)?.effects;

  const toggleFx = (id: string, on: boolean) =>
    setAtk({
      manualFx: on ? [...atk.manualFx, id] : atk.manualFx.filter((f) => f !== id),
    });

  return (
    <Section
      title="攻撃側"
      badge={
        poke ? (
          <span className="flex gap-1">
            {poke.t.map((t) => (
              <TypeBadge key={t} type={t} />
            ))}
          </span>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-3">
        {/* ポケモン + レベル */}
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <Combobox<Pokemon>
              label="ポケモン"
              placeholder="名前で検索 (例: ガブリアス)"
              selectedLabel={poke?.n ?? null}
              search={(q) => searchPokemon(q)}
              renderItem={(p) => (
                <span className="flex items-center justify-between gap-2">
                  <span>{p.n}</span>
                  <span className="flex gap-1">
                    {p.t.map((t) => (
                      <TypeBadge key={t} type={t} />
                    ))}
                  </span>
                </span>
              )}
              onSelect={(p) =>
                setAtk({ pid: p.i, ability: p.a[0] ?? "", manualFx: [] })
              }
              onClear={() => setAtk({ pid: null, ability: "", manualFx: [] })}
            />
          </div>
          {!mode.fixedLevel && (
            <SmallInput
              label="Lv"
              value={atk.level}
              onChange={(v) => setAtk({ level: v })}
              width="w-14"
            />
          )}
        </div>
        {poke && (
          <p className="-mt-1 font-mono text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">
            種族値 H{poke.s[0]} A{poke.s[1]} B{poke.s[2]} C{poke.s[3]} D{poke.s[4]} S{poke.s[5]}
          </p>
        )}

        {/* 技: 覚える技を優先表示、覚えない技も別枠で選択可 */}
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <Combobox<{ move: import("@/lib/pokedex").Move; learned: boolean }>
              label={poke ? "技 (クリックで覚える技一覧)" : "技"}
              placeholder="技名で検索 (例: じしん)"
              selectedLabel={move.name || null}
              search={(q) => searchMovesFor(poke, mode, q)}
              renderItem={({ move: m, learned }) => (
                <span
                  className={`flex items-center justify-between gap-2 ${learned ? "" : "opacity-70"}`}
                >
                  <span>
                    {m.n}
                    {!learned && poke && (
                      <span className="ml-1.5 rounded bg-zinc-200 px-1 py-0.5 text-[10px] text-zinc-500 dark:bg-zinc-700 dark:text-zinc-400">
                        習得外
                      </span>
                    )}
                  </span>
                  <span className="flex items-center gap-1">
                    <TypeBadge type={m.t} />
                    <span className="font-mono text-xs text-zinc-500">
                      {movePower(m, mode)} {m.c === 0 ? "物理" : "特殊"}
                    </span>
                  </span>
                </span>
              )}
              onSelect={({ move: m }) =>
                setMove({
                  name: m.n,
                  type: m.t,
                  power: BOOST_POWER_MOVES.has(m.n)
                    ? String(boostMovePower(move.boost))
                    : String(movePower(m, mode)),
                  cls: m.c,
                  hits: defaultHits(m.n),
                  parental: false,
                  boosted: false,
                  // 確定急所技は選んだ時点で急所ON (急所技→通常技に変えたらOFFに戻す)
                  crit: ALWAYS_CRIT_MOVES.has(m.n)
                    ? true
                    : ALWAYS_CRIT_MOVES.has(move.name)
                      ? false
                      : move.crit,
                })
              }
              onClear={() => setMove({ name: "" })}
            />
          </div>
          <SmallInput
            label="威力"
            value={move.power}
            onChange={(v) => setMove({ power: v, name: move.name })}
            placeholder="80"
            width="w-14"
          />
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <span className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              分類
            </span>
            <div className="flex overflow-hidden rounded-lg border border-zinc-300 dark:border-zinc-600/50">
              {([0, 1] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setMove({ cls: c })}
                  className={`px-2.5 py-1.5 text-xs font-medium ${
                    move.cls === c
                      ? "bg-red-500 text-white"
                      : "bg-white text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400"
                  }`}
                >
                  {c === 0 ? "物理" : "特殊"}
                </button>
              ))}
            </div>
          </div>
          <NiceSelect
            label="技タイプ"
            className="w-28"
            small
            value={String(move.type)}
            onChange={(v) => setMove({ type: Number(v) })}
            options={TYPE_IDS.map((t) => ({ value: String(t), label: TYPE_NAMES[t] }))}
          />
          {/* 連続技の回数 (おやこあい含む) */}
          <NiceSelect
            label="回数"
            className="w-24"
            small
            value={move.parental ? "pb" : String(move.hits)}
            onChange={(v) =>
              v === "pb"
                ? setMove({ parental: true, hits: 1 })
                : setMove({ parental: false, hits: Number(v) })
            }
            active={move.parental || move.hits > 1}
            options={[
              ...[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n}回` })),
              { value: "pb", label: "おやこあい" },
            ]}
          />
          {/* アシストパワー等の能力上昇段階 */}
          {BOOST_POWER_MOVES.has(move.name) && (
            <NiceSelect
              label="上昇合計"
              className="w-28"
              small
              value={String(move.boost)}
              onChange={(v) => {
                const n = Number(v);
                setMove({ boost: n, power: String(boostMovePower(n)) });
              }}
              active={move.boost > 0}
              options={Array.from({ length: 13 }, (_, n) => ({
                value: String(n),
                label: `${n}段階 (威力${boostMovePower(n)})`,
              }))}
            />
          )}
          <ToggleChip
            label="急所"
            checked={move.crit}
            onChange={(v) => setMove({ crit: v })}
          />
          <ToggleChip
            label="やけど"
            checked={atk.burn}
            onChange={(v) => setAtk({ burn: v })}
          />
          {/* はたきおとす・たたりめ等の条件付き威力上昇 */}
          {CONDITIONAL_POWER[move.name] && (
            <ToggleChip
              label={CONDITIONAL_POWER[move.name].label}
              checked={move.boosted}
              onChange={(v) => setMove({ boosted: v })}
            />
          )}
        </div>

        {/* 能力値 */}
        <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-700/30">
          {poke ? (
            <div className="flex flex-wrap items-end gap-3">
              <EvControl
                label={`${statLabel}${mode.evLabel}`}
                value={atk.ev}
                onChange={(v) => setAtk({ ev: v })}
                max={mode.evMax}
                step={mode.evStep}
              />
              <NatureToggle value={atk.nature} onChange={(v) => setAtk({ nature: v })} />
              <RankSelect value={atk.rank} onChange={(v) => setAtk({ rank: v })} />
              {!mode.fixedIv && (
                <SmallInput
                  label="個体値"
                  value={atk.iv}
                  onChange={(v) => setAtk({ iv: v })}
                  width="w-12"
                />
              )}
              <div className="ml-auto text-right">
                <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                  {statLabel}実数値
                </span>
                <span className="font-mono text-2xl font-bold tabular-nums text-red-600 dark:text-red-400">
                  {realStat}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-end gap-3">
              <SmallInput
                label={`${statLabel}実数値 (直接入力)`}
                value={atk.manualStat}
                onChange={(v) => setAtk({ manualStat: v })}
                placeholder="182"
                width="w-20"
              />
              <RankSelect value={atk.rank} onChange={(v) => setAtk({ rank: v })} />
              <div>
                <span className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  タイプ一致
                </span>
                <div className="flex overflow-hidden rounded-lg border border-zinc-300 dark:border-zinc-600/50">
                  {[
                    { v: 4096, l: "なし" },
                    { v: 6144, l: "×1.5" },
                    { v: 8192, l: "×2" },
                  ].map((o) => (
                    <button
                      key={o.v}
                      type="button"
                      onClick={() => setMove({ stabManual: o.v })}
                      className={`px-2 py-1.5 text-xs font-medium ${
                        move.stabManual === o.v
                          ? "bg-red-500 text-white"
                          : "bg-white text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400"
                      }`}
                    >
                      {o.l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 特性・道具 */}
        <div className="grid grid-cols-2 gap-2">
          <AbilitySelect
            pokemonAbilities={poke?.a ?? []}
            effectMap={ATK_ABILITY_EFFECTS}
            value={atk.ability}
            onChange={(v) => setAtk({ ability: v, manualFx: [] })}
          />
          <ItemSelect
            items={ATK_ITEMS}
            value={atk.item}
            onChange={(v) => setAtk({ item: v })}
          />
        </div>
        <ManualToggles effects={abilityEffects} manualFx={atk.manualFx} onToggle={toggleFx} />
        <ManualToggles effects={itemEffects} manualFx={atk.manualFx} onToggle={toggleFx} />

        {/* 世代ギミック */}
        {mode.gimmick === "tera" && (
          <TeraSelect value={atk.tera} onChange={(v) => setAtk({ tera: v })} />
        )}
        {mode.gimmick === "dynamax" && (
          <div className="flex items-center gap-2">
            <ToggleChip
              label="ダイマックス (ダイマックス技の威力に変換)"
              checked={atk.dyna}
              onChange={(v) => setAtk({ dyna: v })}
            />
          </div>
        )}
        {mode.gimmick === "zmove" && (
          <div className="flex items-center gap-2">
            <ToggleChip
              label="Zワザ (Zワザの威力に変換)"
              checked={atk.zmove}
              onChange={(v) => setAtk({ zmove: v })}
            />
          </div>
        )}
        {mode.gimmick === "mega" && (
          <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
            メガシンカはポケモン欄で「メガ◯◯」の姿を選択 (テラスタル等は未解禁)
          </p>
        )}
      </div>
    </Section>
  );
}

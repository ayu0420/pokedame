"use client";

import Combobox from "./Combobox";
import { EvControl, NatureToggle, RankSelect, SmallInput, TeraSelect, TypeBadge } from "./controls";
import { Section, ToggleChip } from "./ui";
import { AbilitySelect, ItemSelect, ManualToggles } from "./AttackerCard";
import { getPokemon, searchPokemon, type Pokemon } from "@/lib/pokedex";
import { DEF_ABILITY_EFFECTS, DEF_ITEMS } from "@/lib/effects";
import { calcHP, calcStat } from "@/lib/stats";
import type { Mode } from "@/lib/modes";
import { CONST_OPTIONS, SPIKES_OPTIONS, type DefState, type MoveState } from "@/lib/build";
import NiceSelect from "./NiceSelect";

// 耐久プリセット (無振り〜最硬) の計算結果行
export type PresetRow = {
  key: string;
  label: string;
  hpEv: number;
  defEv: number;
  nature: number;
  hp: number;
  def: number;
  text: string; // ダメージ%表示
  verdict: string;
  active: boolean;
};

export default function DefenderCard({
  def,
  setDef,
  move,
  presets,
  mode,
}: {
  def: DefState;
  setDef: (p: Partial<DefState>) => void;
  move: MoveState;
  presets: PresetRow[];
  mode: Mode;
}) {
  const poke = getPokemon(def.pid);
  const statIndex = move.cls === 0 ? 2 : 4;
  const statLabel = move.cls === 0 ? "防御" : "特防";
  const level = mode.fixedLevel ? 50 : parseInt(def.level, 10) || 50;
  const toEv = (v: number) => (mode.key === "champions" ? v * 8 : v);
  const hpIv = mode.fixedIv ? 31 : parseInt(def.hpIv, 10) || 0;
  const defIv = mode.fixedIv ? 31 : parseInt(def.iv, 10) || 0;
  const hpEvRaw = parseInt(def.hpEv, 10) || 0;
  const defEvRaw = parseInt(def.ev, 10) || 0;
  const realStat = poke
    ? calcStat(poke.s[statIndex], defIv, toEv(defEvRaw), level, def.nature)
    : null;
  const realHp = poke ? calcHP(poke.s[0], hpIv, toEv(hpEvRaw), level) : null;
  const spTotal = hpEvRaw + defEvRaw;

  const toggleFx = (id: string, on: boolean) =>
    setDef({
      manualFx: on ? [...def.manualFx, id] : def.manualFx.filter((f) => f !== id),
    });

  return (
    <Section
      title="防御側"
      badge={
        poke ? (
          <span className="flex gap-1">
            {(mode.gimmick === "tera" && def.tera !== null
              ? [def.tera]
              : poke.t
            ).map((t) => (
              <TypeBadge key={t} type={t} />
            ))}
          </span>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <Combobox<Pokemon>
              label="ポケモン"
              placeholder="名前で検索 (例: カイリュー)"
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
                setDef({ pid: p.i, ability: p.a[0] ?? "", manualFx: [] })
              }
              onClear={() => setDef({ pid: null, ability: "", manualFx: [] })}
            />
          </div>
          {!mode.fixedLevel && (
            <SmallInput
              label="Lv"
              value={def.level}
              onChange={(v) => setDef({ level: v })}
              width="w-14"
            />
          )}
        </div>
        {poke && (
          <p className="-mt-1 font-mono text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">
            種族値 H{poke.s[0]} A{poke.s[1]} B{poke.s[2]} C{poke.s[3]} D{poke.s[4]} S{poke.s[5]}
          </p>
        )}

        {/* 能力値 */}
        <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-700/30">
          {poke ? (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-end gap-3">
                <EvControl
                  label={`HP${mode.evLabel}`}
                  value={def.hpEv}
                  onChange={(v) => setDef({ hpEv: v })}
                  max={mode.evMax}
                  step={mode.evStep}
                />
                {!mode.fixedIv && (
                  <SmallInput
                    label="個体値"
                    value={def.hpIv}
                    onChange={(v) => setDef({ hpIv: v })}
                    width="w-12"
                  />
                )}
                <div className="ml-auto text-right">
                  <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                    HP実数値
                  </span>
                  <span className="font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {realHp}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <EvControl
                  label={`${statLabel}${mode.evLabel}`}
                  value={def.ev}
                  onChange={(v) => setDef({ ev: v })}
                  max={mode.evMax}
                  step={mode.evStep}
                />
                <NatureToggle value={def.nature} onChange={(v) => setDef({ nature: v })} />
                <RankSelect value={def.rank} onChange={(v) => setDef({ rank: v })} />
                {!mode.fixedIv && (
                  <SmallInput
                    label="個体値"
                    value={def.iv}
                    onChange={(v) => setDef({ iv: v })}
                    width="w-12"
                  />
                )}
                <div className="ml-auto text-right">
                  <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                    {statLabel}実数値
                  </span>
                  <span className="font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    {realStat}
                  </span>
                </div>
              </div>
              {mode.key === "champions" && (
                <p
                  className={`text-[11px] ${
                    spTotal > mode.evTotal
                      ? "font-bold text-red-500"
                      : "text-zinc-400 dark:text-zinc-500"
                  }`}
                >
                  能力P合計 (H+{statLabel}): {spTotal} / {mode.evTotal}
                  {spTotal > mode.evTotal && " ← 上限オーバー"}
                </p>
              )}
              {/* イカサマ: この欄の攻撃実数値で計算 (ランク補正込みで入力) */}
              {move.name === "イカサマ" && (
                <SmallInput
                  label="攻撃実数値 (イカサマ用・ランク込み)"
                  value={def.foulAtk}
                  onChange={(v) => setDef({ foulAtk: v })}
                  placeholder={`無振り${calcStat(poke.s[1], defIv, 0, level, 0)}`}
                  width="w-36"
                />
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-end gap-3">
              <SmallInput
                label="HP実数値"
                value={def.manualHp}
                onChange={(v) => setDef({ manualHp: v })}
                placeholder="192"
                width="w-20"
              />
              <SmallInput
                label={`${statLabel}実数値`}
                value={def.manualStat}
                onChange={(v) => setDef({ manualStat: v })}
                placeholder="120"
                width="w-20"
              />
              <RankSelect value={def.rank} onChange={(v) => setDef({ rank: v })} />
              {move.name === "イカサマ" && (
                <SmallInput
                  label="攻撃実数値 (イカサマ用)"
                  value={def.foulAtk}
                  onChange={(v) => setDef({ foulAtk: v })}
                  placeholder="120"
                  width="w-28"
                />
              )}
            </div>
          )}
        </div>

        {/* 耐久プリセット一括表示 */}
        {presets.length > 0 && (
          <div>
            <span className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              耐久パターン別ダメージ (タップで反映)
            </span>
            <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-700/50">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-zinc-50 text-left text-[11px] text-zinc-500 dark:bg-zinc-700/40 dark:text-zinc-400">
                    <th className="px-2 py-1 font-medium">配分</th>
                    <th className="px-2 py-1 font-medium">実数値</th>
                    <th className="px-2 py-1 font-medium">ダメージ</th>
                    <th className="px-2 py-1 font-medium">判定</th>
                  </tr>
                </thead>
                <tbody>
                  {presets.map((p) => (
                    <tr
                      key={p.key}
                      onClick={() =>
                        setDef({
                          hpEv: String(p.hpEv),
                          ev: String(p.defEv),
                          nature: p.nature,
                        })
                      }
                      className={`cursor-pointer border-t border-zinc-100 transition-colors hover:bg-red-50 dark:border-zinc-700/50 dark:hover:bg-red-500/10 ${
                        p.active ? "bg-red-50 dark:bg-red-500/10" : ""
                      }`}
                    >
                      <td className="px-2 py-1.5">{p.label}</td>
                      <td className="px-2 py-1.5 font-mono tabular-nums">
                        {p.hp}-{p.def}
                      </td>
                      <td className="px-2 py-1.5 font-mono tabular-nums">{p.text}</td>
                      <td className="px-2 py-1.5 font-bold text-red-600 dark:text-red-400">
                        {p.verdict}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 特性・道具 */}
        <div className="grid grid-cols-2 gap-2">
          <AbilitySelect
            pokemonAbilities={poke?.a ?? []}
            effectMap={DEF_ABILITY_EFFECTS}
            value={def.ability}
            onChange={(v) => setDef({ ability: v, manualFx: [] })}
          />
          <ItemSelect
            items={DEF_ITEMS}
            value={def.item}
            onChange={(v) => setDef({ item: v })}
          />
        </div>
        <ManualToggles
          effects={DEF_ABILITY_EFFECTS[def.ability]}
          manualFx={def.manualFx}
          onToggle={toggleFx}
        />
        <ManualToggles
          effects={DEF_ITEMS.find((i) => i.id === def.item)?.effects}
          manualFx={def.manualFx}
          onToggle={toggleFx}
        />

        {/* 世代ギミック */}
        {mode.gimmick === "tera" && (
          <TeraSelect value={def.tera} onChange={(v) => setDef({ tera: v })} />
        )}
        {mode.gimmick === "dynamax" && (
          <div className="flex items-center gap-2">
            <ToggleChip
              label="ダイマックス (HP×2)"
              checked={def.dyna}
              onChange={(v) => setDef({ dyna: v })}
            />
          </div>
        )}

        {/* 定数ダメージ・回復 (確定数に反映) */}
        <details open={def.consts.length > 0}>
          <summary className="cursor-pointer text-xs font-medium text-zinc-500 hover:text-red-500 dark:text-zinc-400">
            定数ダメージ・回復 (確定数に反映)
            {def.consts.length > 0 && (
              <span className="ml-1 rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                {def.consts.length}
              </span>
            )}
          </summary>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {CONST_OPTIONS.map((c) => (
              <ToggleChip
                key={c.id}
                label={c.label}
                checked={def.consts.includes(c.id)}
                onChange={(on) =>
                  setDef({
                    consts: on
                      ? [...def.consts, c.id]
                      : def.consts.filter((x) => x !== c.id),
                  })
                }
              />
            ))}
            {/* まきびしは回数選択 (1回=1/8, 2回=1/6, 3回=1/4) */}
            <NiceSelect
              className="w-40"
              small
              value={
                SPIKES_OPTIONS.find((s) => def.consts.includes(s.id))?.id ??
                (def.consts.includes("spikes") ? "spikes1" : "")
              }
              onChange={(v) =>
                setDef({
                  consts: [
                    ...def.consts.filter(
                      (x) => !x.startsWith("spikes")
                    ),
                    ...(v ? [v] : []),
                  ],
                })
              }
              active={def.consts.some((x) => x.startsWith("spikes"))}
              options={[
                { value: "", label: "まきびし: なし" },
                ...SPIKES_OPTIONS.map((s) => ({ value: s.id, label: s.label })),
              ]}
            />
          </div>
          <p className="mt-1 text-[10px] text-zinc-400 dark:text-zinc-500">
            ステロは防御側のタイプ相性から自動計算。毎ターン分は攻撃間に挟んで確定数を判定します
          </p>
        </details>
      </div>
    </Section>
  );
}

"use client";

import NiceSelect from "./NiceSelect";
import { TypeBadge } from "./controls";
import { getPokemon } from "@/lib/pokedex";
import { TYPE_NAMES } from "@/lib/typechart";
import { constLabel, type AtkState, type ComputeResult, type DefState, type MoveState } from "@/lib/build";
import { ATK_ITEMS, DEF_ITEMS } from "@/lib/effects";
import type { Mode } from "@/lib/modes";

export type ResultDetailProps = {
  atk: AtkState;
  move: MoveState;
  def: DefState;
  mode: Mode;
  result: ComputeResult;
  title?: string;
  setMove: (p: Partial<MoveState>) => void;
  onSaveHistory: () => void;
  copied: "" | "text" | "url";
  onCopy: (kind: "text" | "url") => void;
};

const natureText = (n: number) => (n > 0 ? "↑1.1" : n < 0 ? "↓0.9" : "補正無");
const rankText = (r: number) => (r > 0 ? `ランク+${r}` : r < 0 ? `ランク${r}` : "");

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  if (!v) return null;
  return (
    <div className="flex gap-2 py-0.5">
      <span className="w-14 shrink-0 text-zinc-400 dark:text-zinc-500">{k}</span>
      <span className="min-w-0 flex-1">{v}</span>
    </div>
  );
}

// 詳細レポート: 何vs何・振り・補正・乱数まで全部書く画面
export default function ResultDetail({
  atk,
  move,
  def,
  mode,
  result,
  title,
  setMove,
  onSaveHistory,
  copied,
  onCopy,
}: ResultDetailProps) {
  const ko = result.ko;
  const atkPoke = getPokemon(atk.pid);
  const defPoke = getPokemon(def.pid);
  const atkStatLabel = move.cls === 0 ? "A" : "C";
  const defStatLabel = move.cls === 0 ? "B" : "D";

  const remainMin = ko ? Math.max(0, 100 - ko.maxPct) : 100;
  const remainMax = ko ? Math.max(0, 100 - ko.minPct) : 100;

  // 攻撃側の振り表記 例 "能力P32・↑1.1・ランク+1"
  const atkSpread = atkPoke
    ? [`${mode.evLabel}${atk.ev || 0}`, natureText(atk.nature), rankText(atk.rank)]
        .filter(Boolean)
        .join("・")
    : "実数値直接入力";
  const defSpread = defPoke
    ? `H: ${mode.evLabel}${def.hpEv || 0} / ${defStatLabel}: ${[`${mode.evLabel}${def.ev || 0}`, natureText(def.nature), rankText(def.rank)].filter(Boolean).join("・")}`
    : "実数値直接入力";

  const constLabels = def.consts
    .map((id) => constLabel(id))
    .filter(Boolean)
    .join(" / ");

  const hitsText = move.parental
    ? "おやこあい (2発目×0.25)"
    : move.hits > 1
      ? `${move.hits}回連続`
      : "";

  if (!ko) return null;

  return (
    <div className="flex flex-col gap-3">
      {title && (
        <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-200">{title}</h3>
      )}

      {/* 対戦カード: 何 vs 何 */}
      <div className="rounded-xl bg-white p-3 dark:bg-zinc-800">
        <div className="flex items-center justify-between gap-2 text-sm font-bold">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate">{atkPoke?.n ?? `実数値${atk.manualStat}`}</span>
            <span className="flex shrink-0 gap-1">
              {(atkPoke?.t ?? []).map((t) => (
                <TypeBadge key={t} type={t} />
              ))}
            </span>
          </span>
          <span className="shrink-0 text-xs text-zinc-400">vs</span>
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="flex shrink-0 gap-1">
              {(mode.gimmick === "tera" && def.tera !== null
                ? [def.tera]
                : (defPoke?.t ?? [])
              ).map((t) => (
                <TypeBadge key={t} type={t} />
              ))}
            </span>
            <span className="truncate">{defPoke?.n ?? `H${def.manualHp}-${def.manualStat}`}</span>
          </span>
        </div>

        <div className="mt-2 grid gap-x-4 text-[11px] leading-relaxed sm:grid-cols-2">
          {/* 攻撃側の内訳 */}
          <div className="border-zinc-100 dark:border-zinc-700/50 max-sm:border-b max-sm:pb-2 sm:border-r sm:pr-4">
            <p className="mb-0.5 font-bold text-red-500">攻撃側</p>
            <Row
              k="技"
              v={
                <>
                  {move.name || "(手入力)"} 威力{move.power || "-"}{" "}
                  <TypeBadge type={move.type} /> {move.cls === 0 ? "物理" : "特殊"}
                  {hitsText && ` / ${hitsText}`}
                  {move.crit && " / 急所"}
                </>
              }
            />
            <Row
              k={`${atkStatLabel}実数値`}
              v={
                <>
                  <span className="font-mono font-bold">{result.attackStat}</span>
                  <span className="text-zinc-400"> ({atkSpread})</span>
                </>
              }
            />
            <Row k="特性" v={atk.ability || "なし"} />
            <Row
              k="持ち物"
              v={ATK_ITEMS.find((i) => i.id === atk.item)?.name ?? "なし"}
            />
            {mode.gimmick === "tera" && atk.tera !== null && (
              <Row k="テラス" v={TYPE_NAMES[atk.tera]} />
            )}
            {atk.burn && <Row k="状態" v="やけど" />}
          </div>

          {/* 防御側の内訳 */}
          <div className="max-sm:pt-2">
            <p className="mb-0.5 font-bold text-emerald-600 dark:text-emerald-400">防御側</p>
            <Row
              k="HP"
              v={
                <span className="font-mono font-bold">{result.hpStat}</span>
              }
            />
            <Row
              k={`${defStatLabel}実数値`}
              v={
                <>
                  <span className="font-mono font-bold">{result.defStat}</span>
                  <span className="text-zinc-400"> ({defSpread})</span>
                </>
              }
            />
            <Row k="特性" v={def.ability || "なし"} />
            <Row
              k="持ち物"
              v={DEF_ITEMS.find((i) => i.id === def.item)?.name ?? "なし"}
            />
            {mode.gimmick === "tera" && def.tera !== null && (
              <Row k="テラス" v={TYPE_NAMES[def.tera]} />
            )}
            {constLabels && <Row k="定数" v={constLabels} />}
          </div>
        </div>
      </div>

      {/* 結果 */}
      <div className="rounded-xl bg-red-50 p-4 text-center dark:bg-red-500/10">
        <div className="text-3xl font-bold text-red-600 dark:text-red-400">{ko.verdict}</div>
        <div className="mt-1 font-mono text-lg tabular-nums">
          {ko.min}〜{ko.max}
          <span className="ml-2 text-sm text-zinc-500 dark:text-zinc-400">
            ({ko.minPct.toFixed(1)}〜{ko.maxPct.toFixed(1)}%)
          </span>
        </div>
      </div>

      {/* 一致・相性・発動した補正 */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="rounded-full bg-zinc-200/70 px-2 py-0.5 text-zinc-600 dark:bg-zinc-700/50 dark:text-zinc-300">
          一致×{(result.stab / 4096).toFixed(2).replace(/\.?0+$/, "")}
        </span>
        <span className="rounded-full bg-zinc-200/70 px-2 py-0.5 text-zinc-600 dark:bg-zinc-700/50 dark:text-zinc-300">
          相性×{result.eff}
        </span>
        <NiceSelect
          className="w-24"
          small
          value={move.effOverride === null ? "auto" : String(move.effOverride)}
          onChange={(v) => setMove({ effOverride: v === "auto" ? null : Number(v) })}
          active={move.effOverride !== null}
          options={[
            { value: "auto", label: "相性:自動" },
            ...[0.25, 0.5, 1, 2, 4].map((v) => ({ value: String(v), label: `相性×${v}` })),
          ]}
        />
        {result.applied.map((a, i) => (
          <span
            key={i}
            className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
          >
            {a.name}: {a.label}
          </span>
        ))}
      </div>

      {/* 残りHPバー */}
      <div>
        <div className="mb-1 flex justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
          <span>被弾後の残りHP</span>
          <span className="font-mono tabular-nums">
            {remainMin.toFixed(1)}〜{remainMax.toFixed(1)}%
          </span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700/50">
          <div className="relative h-full">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-emerald-500/40"
              style={{ width: `${remainMax}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-emerald-500"
              style={{ width: `${remainMin}%` }}
            />
          </div>
        </div>
      </div>

      {/* 乱数一覧 */}
      <div>
        <span className="mb-1 block text-[11px] text-zinc-500 dark:text-zinc-400">
          {move.parental || move.hits > 1
            ? `ダメージ乱数 (1発あたり / 上の合計は${move.parental ? "おやこあい2発" : `${move.hits}発`}分)`
            : "ダメージ乱数 (85〜100%)"}
        </span>
        <div className="grid grid-cols-8 gap-1 font-mono text-xs tabular-nums">
          {ko.rolls.map((d, i) => (
            <div
              key={i}
              className="rounded bg-zinc-200/70 py-1 text-center text-zinc-600 dark:bg-zinc-700/50 dark:text-zinc-300"
            >
              {d}
            </div>
          ))}
        </div>
      </div>

      {/* アクション */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onCopy("text")}
          className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-600 hover:border-red-400 hover:text-red-500 dark:border-zinc-600/50 dark:text-zinc-300"
        >
          {copied === "text" ? "コピー済 ✓" : "結果コピー"}
        </button>
        <button
          type="button"
          onClick={() => onCopy("url")}
          className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-600 hover:border-red-400 hover:text-red-500 dark:border-zinc-600/50 dark:text-zinc-300"
        >
          {copied === "url" ? "コピー済 ✓" : "URL共有"}
        </button>
        <button
          type="button"
          onClick={onSaveHistory}
          className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-600"
        >
          履歴に保存
        </button>
      </div>
    </div>
  );
}

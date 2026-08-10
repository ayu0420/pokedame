"use client";

import { Section } from "./ui";
import type { Mode } from "@/lib/modes";
import type { AdjustMode } from "@/hooks/useAdjust";
import type { HBSegment, SweepSegment } from "@/lib/build";

type Row = {
  key: number;
  range: string;
  applyLabel: string; // タップ時に入る値の表示
  split?: string; // HB合算モードの最適配分
  min: number;
  max: number;
  minPct: number;
  maxPct: number;
  verdict: string;
  active: boolean;
  onApply: () => void;
};

// 努力値調整 (乱数ライン) カード
// ダメージ乱数が変わる境目を漏れなく全行表示し、行タップでその値を入力に反映する
export default function AdjustCard({
  mode,
  moveCls,
  adjustMode,
  setAdjustMode,
  available,
  segments,
  hbSegments,
  currentEv,
  onApply,
  onApplyHB,
}: {
  mode: Mode;
  moveCls: 0 | 1;
  adjustMode: AdjustMode;
  setAdjustMode: (m: AdjustMode) => void;
  available: boolean;
  segments: SweepSegment[];
  hbSegments: HBSegment[];
  currentEv: number;
  onApply: (mode: AdjustMode, ev: number) => void;
  onApplyHB: (hpEv: number, defEv: number) => void;
}) {
  const defLabel = moveCls === 0 ? "B" : "D";
  const tabs: { v: AdjustMode; l: string }[] = [
    { v: "atk", l: `攻撃側 ${moveCls === 0 ? "A" : "C"}` },
    { v: "hp", l: "防御側 HP" },
    { v: "def", l: `防御側 ${defLabel}` },
    { v: "hb", l: `防御側 H+${defLabel}合算` },
  ];
  const isHB = adjustMode === "hb";

  const rows: Row[] =
    isHB
      ? hbSegments.map((seg) => ({
          key: seg.from,
          range: seg.from === seg.to ? `${seg.from}` : `${seg.from}〜${seg.to}`,
          applyLabel: `H${seg.hpEv} ${defLabel}${seg.defEv}`,
          split: `H${seg.hpEv} ${defLabel}${seg.defEv}`,
          min: seg.min,
          max: seg.max,
          minPct: seg.minPct,
          maxPct: seg.maxPct,
          verdict: seg.verdict,
          active: currentEv >= seg.from && currentEv <= seg.to,
          onApply: () => onApplyHB(seg.hpEv, seg.defEv),
        }))
      : segments.map((seg) => ({
          key: seg.from,
          range: seg.from === seg.to ? `${seg.from}` : `${seg.from}〜${seg.to}`,
          applyLabel: `${seg.from}`,
          min: seg.min,
          max: seg.max,
          minPct: seg.minPct,
          maxPct: seg.maxPct,
          verdict: seg.verdict,
          active: currentEv >= seg.from && currentEv <= seg.to,
          onApply: () => onApply(adjustMode, seg.from),
        }));

  return (
    <Section title={`${mode.evLabel}調整 (乱数ライン)`}>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {tabs.map((o) => (
          <button
            key={o.v}
            type="button"
            onClick={() => setAdjustMode(o.v)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              adjustMode === o.v
                ? "border-transparent bg-red-500 text-white"
                : "border-transparent bg-zinc-200/70 text-zinc-600 hover:bg-zinc-300/70 dark:bg-zinc-700/50 dark:text-zinc-300 dark:hover:bg-zinc-600/50"
            }`}
          >
            {o.l}
          </button>
        ))}
      </div>
      {!available || rows.length === 0 ? (
        <p className="py-6 text-center text-xs text-zinc-400 dark:text-zinc-500">
          {adjustMode === "atk" ? "攻撃側" : "防御側"}
          のポケモンを選択すると、{mode.evLabel}ごとの乱数の変わり目を一覧できます
        </p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-700/50">
          <div className="max-h-96 overflow-y-auto overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 z-10">
                <tr className="bg-zinc-50 text-left text-[11px] text-zinc-500 dark:bg-zinc-700/50 dark:text-zinc-400">
                  <th className="px-2 py-1 font-medium">
                    {isHB ? `合計${mode.evLabel}` : mode.evLabel}
                  </th>
                  {isHB && <th className="px-2 py-1 font-medium">最適配分</th>}
                  <th className="px-2 py-1 font-medium">ダメージ</th>
                  <th className="px-2 py-1 font-medium">割合</th>
                  <th className="px-2 py-1 font-medium">判定</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.key}
                    onClick={row.onApply}
                    title={`タップで ${row.applyLabel} を入力に反映`}
                    className={`cursor-pointer border-t border-zinc-100 transition-colors hover:bg-red-50 active:bg-red-100 dark:border-zinc-700/50 dark:hover:bg-red-500/10 dark:active:bg-red-500/20 ${
                      row.active ? "bg-red-50 dark:bg-red-500/10" : ""
                    }`}
                  >
                    <td className="whitespace-nowrap px-2 py-1.5 font-mono tabular-nums">
                      {row.range}
                      {row.active && (
                        <span className="ml-1 text-[10px] font-bold text-red-500">
                          ◀ 現在
                        </span>
                      )}
                    </td>
                    {isHB && (
                      <td className="whitespace-nowrap px-2 py-1.5 font-mono tabular-nums">
                        {row.split}
                      </td>
                    )}
                    <td className="whitespace-nowrap px-2 py-1.5 font-mono tabular-nums">
                      {row.min}〜{row.max}
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5 font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                      {row.minPct.toFixed(1)}〜{row.maxPct.toFixed(1)}%
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5 font-bold text-red-600 dark:text-red-400">
                      {row.verdict}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-zinc-100 px-2 py-1 text-[10px] text-zinc-400 dark:border-zinc-700/50 dark:text-zinc-500">
            {isHB
              ? `合計${mode.evLabel}ごとに最も硬くなるH/${defLabel}配分を自動探索しています。行をタップすると配分がそのまま入力されます`
              : `行をタップすると、その${mode.evLabel}がそのまま入力されます`}
          </p>
        </div>
      )}
    </Section>
  );
}

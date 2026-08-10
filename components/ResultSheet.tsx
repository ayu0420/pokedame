"use client";

import { useState } from "react";
import ResultDetail, { type ResultDetailProps } from "./ResultDetail";
import type { KoResult } from "@/lib/damage";

export type SlotSummary = {
  label: string; // 例 "ガブリアスのじしん"
  enabled: boolean;
  ko: KoResult | null;
};

// 残りHP割合に応じたゲージ色 (ゲーム準拠: 緑/黄/赤)
function gaugeColor(remainPct: number): { solid: string; band: string } {
  if (remainPct > 50) return { solid: "bg-emerald-500", band: "bg-emerald-500/40" };
  if (remainPct > 20) return { solid: "bg-amber-400", band: "bg-amber-400/40" };
  return { solid: "bg-red-500", band: "bg-red-500/40" };
}

// HPゲージ: 確定で残る分を濃く、乱数で変わる幅を薄く表示
function HpGauge({ ko, height = "h-2" }: { ko: KoResult; height?: string }) {
  const remainMin = Math.max(0, 100 - ko.maxPct);
  const remainMax = Math.max(0, 100 - ko.minPct);
  const c = gaugeColor(remainMin);
  return (
    <div className={`${height} w-full overflow-hidden rounded-full bg-zinc-300/70 dark:bg-zinc-700`}>
      <div className="relative h-full">
        <div
          className={`absolute inset-y-0 left-0 ${c.band}`}
          style={{ width: `${remainMax}%` }}
        />
        <div
          className={`absolute inset-y-0 left-0 rounded-r-full ${c.solid}`}
          style={{ width: `${remainMin}%` }}
        />
      </div>
    </div>
  );
}

// 画面下に常時固定される結果バー (HPゲージ付き) + タップで開く詳細レポート
export default function ResultSheet({
  slotSummaries,
  activeIdx,
  onSelectSlot,
  combined,
  ...detailProps
}: {
  slotSummaries: SlotSummary[];
  activeIdx: number;
  onSelectSlot: (i: number) => void;
  combined: KoResult | null;
} & Omit<ResultDetailProps, "result" | "title"> & {
    result: ResultDetailProps["result"] | null;
  }) {
  const [open, setOpen] = useState(false);
  const activeKo = detailProps.result?.ko ?? null;
  const anyKo = combined ?? activeKo ?? slotSummaries.find((s) => s.ko)?.ko ?? null;

  if (!anyKo) return null;

  const main = combined ?? activeKo ?? anyKo;
  const multi = combined !== null;

  const fmt = (k: KoResult) =>
    `${k.min}〜${k.max} (${k.minPct.toFixed(1)}〜${k.maxPct.toFixed(1)}%)`;

  return (
    <>
      {/* 詳細レポートシート */}
      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />
          <div className="fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-2xl bg-zinc-100 shadow-2xl dark:bg-zinc-900">
            <div
              className="mx-auto max-w-2xl p-3"
              style={{
                paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))",
                paddingLeft: "max(0.75rem, env(safe-area-inset-left))",
                paddingRight: "max(0.75rem, env(safe-area-inset-right))",
              }}
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="閉じる"
                className="mx-auto mb-2 block rounded-full px-8 py-1"
              >
                <span className="block h-1.5 w-12 rounded-full bg-zinc-300 dark:bg-zinc-600" />
              </button>

              {/* 合計 + 攻撃別の内訳 (複数攻撃時) */}
              {multi && (
                <div className="mb-3 flex flex-col gap-1">
                  <div className="rounded-xl bg-red-500 px-3 py-2.5 text-white shadow-sm">
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 text-sm font-bold">合計ダメージ</span>
                      <span className="min-w-0 flex-1 truncate text-right font-mono text-sm tabular-nums">
                        {fmt(combined)}
                      </span>
                      <span className="shrink-0 text-sm font-bold">{combined.verdict}</span>
                    </div>
                  </div>
                  {slotSummaries.map((s, i) => {
                    const active = i === activeIdx;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => onSelectSlot(i)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                          active
                            ? "border-red-400 bg-white dark:border-red-500/60 dark:bg-zinc-800"
                            : "border-transparent bg-white/70 hover:bg-white dark:bg-zinc-800/60 dark:hover:bg-zinc-800"
                        } ${s.enabled ? "" : "opacity-50"}`}
                      >
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            active
                              ? "bg-red-500 text-white"
                              : "bg-zinc-200 text-zinc-600 dark:bg-zinc-600/50 dark:text-zinc-200"
                          }`}
                        >
                          攻撃{i + 1}
                        </span>
                        <span className="min-w-0 flex-1 truncate">{s.label}</span>
                        {s.ko ? (
                          <>
                            <span className="shrink-0 font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                              {fmt(s.ko)}
                            </span>
                            <span className="shrink-0 font-bold text-red-600 dark:text-red-400">
                              {s.ko.verdict}
                            </span>
                          </>
                        ) : (
                          <span className="shrink-0 text-zinc-400">
                            {s.enabled ? "未入力" : "OFF"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                  <p className="px-1 text-[10px] text-zinc-400 dark:text-zinc-500">
                    行をタップすると、その攻撃の詳細を下に表示します
                  </p>
                </div>
              )}

              {detailProps.result && (
                <ResultDetail
                  {...detailProps}
                  result={detailProps.result}
                  title={
                    multi
                      ? `攻撃${activeIdx + 1}: ${slotSummaries[activeIdx]?.label ?? ""} の詳細`
                      : undefined
                  }
                />
              )}
            </div>
          </div>
        </>
      )}

      {/* 常時表示の結果バー (HPゲージ付き)。セーフエリア分を下に確保してホームバーと被らないようにする */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="fixed inset-x-0 bottom-0 z-30 select-none touch-manipulation border-t border-zinc-200 bg-white/95 pt-2 text-left backdrop-blur transition-colors hover:bg-zinc-50 dark:border-zinc-700/50 dark:bg-zinc-800/95 dark:hover:bg-zinc-800"
        style={{
          paddingBottom: "calc(0.625rem + env(safe-area-inset-bottom))",
          paddingLeft: "max(1rem, env(safe-area-inset-left))",
          paddingRight: "max(1rem, env(safe-area-inset-right))",
        }}
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-1.5">
          <div className="flex items-center gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              {multi && (
                <span className="shrink-0 rounded bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  合計
                </span>
              )}
              <span className="shrink-0 text-base font-bold text-red-600 dark:text-red-400">
                {main.verdict}
              </span>
              <span className="truncate font-mono text-sm tabular-nums">{fmt(main)}</span>
            </div>
            <span className="flex shrink-0 items-center gap-1 text-[11px] text-zinc-400 dark:text-zinc-500">
              詳細
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`transition-transform ${open ? "rotate-180" : ""}`}
              >
                <path d="m18 15-6-6-6 6" />
              </svg>
            </span>
          </div>
          {/* 相手の残りHPゲージ */}
          <HpGauge ko={main} />
        </div>
      </button>
    </>
  );
}

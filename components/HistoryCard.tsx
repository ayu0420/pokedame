"use client";

import { Section } from "./ui";
import type { HistoryEntry, Snapshot } from "@/lib/snapshot";

// 計算履歴カード
export default function HistoryCard({
  history,
  onRestore,
  onRemove,
  onClear,
}: {
  history: HistoryEntry[];
  onRestore: (snap: Snapshot) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
}) {
  return (
    <Section
      title="計算履歴"
      badge={
        history.length > 0 ? (
          <button
            type="button"
            onClick={onClear}
            className="text-xs text-zinc-400 transition-colors hover:text-red-500"
          >
            全削除
          </button>
        ) : undefined
      }
    >
      {history.length === 0 ? (
        <p className="py-2 text-center text-xs text-zinc-400 dark:text-zinc-500">
          「履歴に保存」した計算はここに残ります (タップで復元)
        </p>
      ) : (
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {history.map((h) => (
            <li key={h.id} className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onRestore(h.snap)}
                className="min-w-0 flex-1 rounded-lg border border-zinc-200 px-3 py-2 text-left text-xs transition-colors hover:border-red-300 dark:border-zinc-700/50 dark:hover:border-red-500/50"
              >
                <div className="truncate font-medium">{h.title}</div>
                <div className="mt-0.5 font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                  {h.detail}{" "}
                  <span className="font-sans font-bold text-red-500 dark:text-red-400">
                    {h.verdict}
                  </span>
                </div>
              </button>
              <button
                type="button"
                aria-label="この履歴を削除"
                onClick={() => onRemove(h.id)}
                className="rounded p-1.5 text-zinc-400 transition-colors hover:text-red-500"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

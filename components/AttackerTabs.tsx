"use client";

import { getPokemon } from "@/lib/pokedex";
import type { AttackerSlot } from "@/lib/build";

// 攻撃スロットの切替タブ (攻撃1 / 攻撃2 / ＋追加)
export default function AttackerTabs({
  slots,
  activeIdx,
  onSelect,
  onAdd,
  onToggle,
  onRemove,
}: {
  slots: AttackerSlot[];
  activeIdx: number;
  onSelect: (i: number) => void;
  onAdd: () => void;
  onToggle: (i: number) => void;
  onRemove: (i: number) => void;
}) {
  return (
    <div className="mb-2 flex flex-wrap items-center gap-1.5">
      {slots.map((s, i) => {
        const active = i === activeIdx;
        const name = getPokemon(s.atk.pid)?.n ?? "未選択";
        return (
          <div
            key={i}
            className={`flex items-center overflow-hidden rounded-full border border-transparent text-xs font-medium transition-colors ${
              active
                ? "bg-red-500 text-white shadow-sm"
                : s.enabled
                  ? "bg-zinc-200/70 text-zinc-600 dark:bg-zinc-700/50 dark:text-zinc-300"
                  : "bg-zinc-200/40 text-zinc-400 dark:bg-zinc-700/30 dark:text-zinc-500"
            }`}
          >
            <button
              type="button"
              onClick={() => onSelect(i)}
              className="max-w-36 truncate py-1.5 px-3 text-center"
              title={name}
            >
              攻撃{i + 1}
              {slots.length > 1 && (
                <span className="ml-1 opacity-80">{name}</span>
              )}
            </button>
            {slots.length > 1 && (
              <>
                <button
                  type="button"
                  title={s.enabled ? "この攻撃を合算から外す" : "この攻撃を合算に含める"}
                  onClick={() => onToggle(i)}
                  className={`px-1 py-1.5 text-[10px] ${active ? "text-white/80 hover:text-white" : "hover:text-red-500"}`}
                >
                  {s.enabled ? "ON" : "OFF"}
                </button>
                <button
                  type="button"
                  title="この攻撃を削除"
                  onClick={() => onRemove(i)}
                  className={`py-1.5 pl-0.5 pr-2 ${active ? "text-white/80 hover:text-white" : "hover:text-red-500"}`}
                >
                  ×
                </button>
              </>
            )}
          </div>
        );
      })}
      <button
        type="button"
        onClick={onAdd}
        className="rounded-full border border-dashed border-zinc-400 px-3 py-1.5 text-xs font-medium text-zinc-500 transition-colors hover:border-red-400 hover:text-red-500 dark:border-zinc-600 dark:text-zinc-400"
      >
        ＋攻撃を追加
      </button>
    </div>
  );
}

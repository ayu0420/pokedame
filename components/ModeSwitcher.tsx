"use client";

import { MODES, type Mode, type ModeKey } from "@/lib/modes";

// 作品モード切替チップ
export default function ModeSwitcher({
  mode,
  onSwitch,
}: {
  mode: Mode;
  onSwitch: (key: ModeKey) => void;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-1.5">
      {MODES.map((m) => (
        <button
          key={m.key}
          type="button"
          onClick={() => onSwitch(m.key)}
          className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
            mode.key === m.key
              ? "border-transparent bg-red-500 text-white shadow-sm"
              : "border-transparent bg-zinc-200/70 text-zinc-600 hover:bg-zinc-300/70 dark:bg-zinc-700/50 dark:text-zinc-300 dark:hover:bg-zinc-600/50"
          }`}
        >
          {m.label}
        </button>
      ))}
      <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
        {mode.key === "champions"
          ? "能力P 0〜32 / 個体値31固定 / Lv50 / チャンピオンズ技威力"
          : "努力値 0〜252 / 個体値・Lv自由"}
      </span>
    </div>
  );
}

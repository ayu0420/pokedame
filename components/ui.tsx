"use client";

import { normalizeDigits } from "@/lib/damage";
import { useNumericInput } from "@/hooks/useNumericInput";

export function Section({
  title,
  children,
  badge,
}: {
  title: string;
  children: React.ReactNode;
  badge?: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-700/50 dark:bg-zinc-800">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-bold text-zinc-700 dark:text-zinc-200">
          {title}
        </h2>
        {badge}
      </div>
      {children}
    </section>
  );
}

// 全角数字も受け付ける数値入力 + ステッパー
export function NumberField({
  label,
  value,
  onChange,
  step = 1,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  step?: number;
  placeholder?: string;
}) {
  const nudge = (d: number) => {
    const n = parseInt(value || "0", 10) || 0;
    onChange(String(Math.max(0, n + d)));
  };
  const ime = useNumericInput(value, onChange, normalizeDigits);
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
        {label}
      </span>
      <div className="flex items-stretch overflow-hidden rounded-lg border border-zinc-300 bg-white focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-500/20 dark:border-zinc-600/50 dark:bg-zinc-900">
        <button
          type="button"
          tabIndex={-1}
          onClick={() => nudge(-step)}
          className="w-8 shrink-0 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-600/40 dark:hover:text-zinc-300"
        >
          −
        </button>
        <input
          type="text"
          inputMode="numeric"
          placeholder={placeholder}
          {...ime}
          className="w-full min-w-0 bg-transparent py-2 text-center font-mono text-base tabular-nums outline-none"
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => nudge(step)}
          className="w-8 shrink-0 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-600/40 dark:hover:text-zinc-300"
        >
          ＋
        </button>
      </div>
    </label>
  );
}

// 単一選択のチップ列
export function ChipGroup<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label?: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div>
      {label && (
        <span className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
          {label}
        </span>
      )}
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button
              key={String(o.value)}
              type="button"
              onClick={() => onChange(o.value)}
              className={`rounded-full border border-transparent px-3 py-1.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-red-500 text-white shadow-sm"
                  : "bg-zinc-200/70 text-zinc-600 hover:bg-zinc-300/70 dark:bg-zinc-700/50 dark:text-zinc-300 dark:hover:bg-zinc-600/50"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ON/OFFトグルのチップ
export function ToggleChip({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      className={`rounded-full border border-transparent px-3 py-1.5 text-sm font-medium transition-colors ${
        checked
          ? "bg-red-500 text-white shadow-sm"
          : "bg-zinc-200/70 text-zinc-600 hover:bg-zinc-300/70 dark:bg-zinc-700/50 dark:text-zinc-300 dark:hover:bg-zinc-600/50"
      }`}
    >
      {label}
    </button>
  );
}


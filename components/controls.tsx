"use client";

import NiceSelect from "./NiceSelect";
import { normalizeDigits } from "@/lib/damage";
import { useNumericInput } from "@/hooks/useNumericInput";
import { TYPE_COLORS, TYPE_IDS, TYPE_NAMES } from "@/lib/typechart";

export function TypeBadge({ type }: { type: number }) {
  return (
    <span
      className="inline-block rounded px-1.5 py-0.5 text-[11px] font-bold text-white"
      style={{ backgroundColor: TYPE_COLORS[type] }}
    >
      {TYPE_NAMES[type]}
    </span>
  );
}

// 努力値/能力ポイント入力: [0][最大]クイックボタン + ±ステッパー
export function EvControl({
  label,
  value,
  onChange,
  max = 252,
  step = 4,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  max?: number;
  step?: number;
}) {
  const n = parseInt(value || "0", 10) || 0;
  const setNum = (v: number) => onChange(String(Math.max(0, Math.min(max, v))));
  const ime = useNumericInput(value, onChange, (raw) => {
    const d = normalizeDigits(raw);
    return d === "" ? "" : String(Math.min(max, parseInt(d, 10)));
  });
  const quick = (v: number) => (
    <button
      type="button"
      tabIndex={-1}
      onClick={() => setNum(v)}
      className={`rounded px-1.5 py-1 text-[11px] font-medium transition-colors ${
        n === v
          ? "bg-red-500 text-white"
          : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200 dark:bg-zinc-700/50 dark:text-zinc-400 dark:hover:bg-zinc-600/40"
      }`}
    >
      {v}
    </button>
  );
  return (
    <div>
      <span className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
        {label}
      </span>
      <div className="flex items-center gap-1">
        <div className="flex items-stretch overflow-hidden rounded-lg border border-zinc-300 bg-white focus-within:border-red-500 dark:border-zinc-600/50 dark:bg-zinc-900">
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setNum(n - step)}
            className="w-6 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-600/40"
          >
            −
          </button>
          <input
            type="text"
            inputMode="numeric"
            {...ime}
            className="w-10 bg-transparent py-1.5 text-center font-mono text-sm tabular-nums outline-none"
          />
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setNum(n + step)}
            className="w-6 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-600/40"
          >
            ＋
          </button>
        </div>
        {quick(0)}
        {quick(max)}
      </div>
    </div>
  );
}

// 性格補正: ↓ / − / ↑
export function NatureToggle({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  const opts = [
    { v: -1, label: "↓0.9" },
    { v: 0, label: "無" },
    { v: 1, label: "↑1.1" },
  ];
  return (
    <div>
      <span className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
        性格
      </span>
      <div className="flex overflow-hidden rounded-lg border border-zinc-300 dark:border-zinc-600/50">
        {opts.map((o) => (
          <button
            key={o.v}
            type="button"
            onClick={() => onChange(o.v)}
            className={`px-2 py-1.5 text-xs font-medium transition-colors ${
              value === o.v
                ? o.v > 0
                  ? "bg-red-500 text-white"
                  : o.v < 0
                    ? "bg-sky-500 text-white"
                    : "bg-zinc-500 text-white"
                : "bg-white text-zinc-500 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-600/40"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function RankSelect({
  label = "ランク",
  value,
  onChange,
}: {
  label?: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <NiceSelect
      label={label}
      className="w-[72px]"
      small
      value={String(value)}
      onChange={(v) => onChange(Number(v))}
      active={value !== 0}
      options={Array.from({ length: 13 }, (_, i) => 6 - i).map((r) => ({
        value: String(r),
        label: r > 0 ? `+${r}` : r === 0 ? "±0" : `${r}`,
      }))}
    />
  );
}

// テラスタイプ選択
export function TeraSelect({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
        テラスタル
      </span>
      <NiceSelect
        className="w-32"
        small
        value={value === null ? "" : String(value)}
        onChange={(v) => onChange(v === "" ? null : Number(v))}
        active={value !== null}
        options={[
          { value: "", label: "なし" },
          ...TYPE_IDS.map((t) => ({ value: String(t), label: TYPE_NAMES[t] })),
        ]}
      />
    </div>
  );
}

export function SmallInput({
  label,
  value,
  onChange,
  placeholder,
  width = "w-16",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  width?: string;
}) {
  const ime = useNumericInput(value, onChange, normalizeDigits);
  return (
    <div>
      <span className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
        {label}
      </span>
      <input
        type="text"
        inputMode="numeric"
        placeholder={placeholder}
        {...ime}
        className={`${width} rounded-lg border border-zinc-300 bg-white py-1.5 text-center font-mono text-sm tabular-nums outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/20 dark:border-zinc-600/50 dark:bg-zinc-900`}
      />
    </div>
  );
}

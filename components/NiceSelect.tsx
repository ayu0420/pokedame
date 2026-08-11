"use client";

import { useRef, useState } from "react";

export type NiceOption = {
  value: string;
  label: string;
  group?: string; // グループ見出し (同じ文字列が連続する部分をまとめる)
};

// ネイティブselectの代わりの角丸ドロップダウン
export default function NiceSelect({
  value,
  onChange,
  options,
  label,
  active = false,
  className = "",
  buttonClassName = "",
  small = false,
}: {
  value: string;
  onChange: (v: string) => void;
  options: NiceOption[];
  label?: string;
  active?: boolean; // 選択中を赤で強調
  className?: string;
  buttonClassName?: string;
  small?: boolean;
}) {
  const [open, setOpen] = useState(false);
  // 画面右端で開いたときにはみ出さないよう、開く方向を自動判定する
  const [alignRight, setAlignRight] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const toggleOpen = () => {
    if (!open && btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      setAlignRight(r.left + 300 > window.innerWidth - 8);
    }
    setOpen((o) => !o);
  };
  const selected = options.find((o) => o.value === value);

  // group見出しを挟みながら描画
  const rows: React.ReactNode[] = [];
  let lastGroup: string | undefined;
  for (const o of options) {
    if (o.group && o.group !== lastGroup) {
      rows.push(
        <div
          key={`g-${o.group}`}
          className="px-2.5 pb-0.5 pt-2 text-[10px] font-medium text-zinc-400 dark:text-zinc-500"
        >
          {o.group}
        </div>
      );
    }
    lastGroup = o.group;
    const sel = o.value === value;
    rows.push(
      <button
        key={o.value}
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          onChange(o.value);
          setOpen(false);
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-700/50 ${
          small ? "text-xs" : "text-sm"
        } ${sel ? "font-medium text-red-600 dark:text-red-400" : "text-zinc-700 dark:text-zinc-200"}`}
      >
        <span className="min-w-0 flex-1 truncate">{o.label}</span>
        {sel && (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        )}
      </button>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {label && (
        <span className="mb-1 block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          {label}
        </span>
      )}
      <button
        ref={btnRef}
        type="button"
        onClick={toggleOpen}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
        className={`flex w-full items-center justify-between gap-1.5 rounded-lg border bg-white text-left outline-none transition-colors focus:border-red-500 focus:ring-2 focus:ring-red-500/20 dark:bg-zinc-900 ${
          small ? "px-2 py-1.5 text-xs" : "px-2.5 py-1.5 text-sm"
        } ${
          active
            ? "border-red-400 text-red-600 dark:border-red-500/60 dark:text-red-400"
            : "border-zinc-300 text-zinc-700 dark:border-zinc-600/50 dark:text-zinc-200"
        } ${buttonClassName}`}
      >
        <span className="min-w-0 flex-1 truncate">{selected?.label ?? "—"}</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 text-zinc-400 transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div
          className={`absolute z-40 mt-1 max-h-72 w-max min-w-full max-w-[min(300px,calc(100vw-2rem))] overflow-auto rounded-xl border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-600/50 dark:bg-zinc-800 ${
            alignRight ? "right-0" : "left-0"
          }`}
        >
          {rows}
        </div>
      )}
    </div>
  );
}

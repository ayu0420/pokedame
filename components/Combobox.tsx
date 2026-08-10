"use client";

import { useRef, useState } from "react";

// 検索付きセレクト (ポケモン名・技名の入力に使用)
export default function Combobox<T>({
  label,
  placeholder,
  selectedLabel,
  search,
  renderItem,
  onSelect,
  onClear,
}: {
  label?: string;
  placeholder: string;
  selectedLabel: string | null;
  search: (q: string) => T[];
  renderItem: (item: T) => React.ReactNode;
  onSelect: (item: T) => void;
  onClear?: () => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items = open ? search(query) : [];

  const select = (item: T) => {
    onSelect(item);
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
  };

  return (
    <div className="relative">
      {label && (
        <span className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
          {label}
        </span>
      )}
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={open ? query : (selectedLabel ?? "")}
          placeholder={selectedLabel ?? placeholder}
          onFocus={() => {
            setOpen(true);
            setQuery("");
            setHighlight(0);
          }}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onChange={(e) => {
            setQuery(e.target.value);
            setHighlight(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setHighlight((h) => Math.min(h + 1, items.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setHighlight((h) => Math.max(h - 1, 0));
            } else if (e.key === "Enter" && items[highlight]) {
              e.preventDefault();
              select(items[highlight]);
            } else if (e.key === "Escape") {
              setOpen(false);
              inputRef.current?.blur();
            }
          }}
          className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-3 pr-8 text-sm outline-none transition-colors placeholder:text-zinc-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 dark:border-zinc-600/50 dark:bg-zinc-900 dark:placeholder:text-zinc-600"
        />
        {selectedLabel && onClear && !open && (
          <button
            type="button"
            aria-label="選択を解除"
            onClick={onClear}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-red-500"
          >
            ×
          </button>
        )}
      </div>
      {open && items.length > 0 && (
        <ul className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-lg border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-600/50 dark:bg-zinc-800">
          {items.map((item, i) => (
            <li key={i}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  select(item);
                }}
                onMouseEnter={() => setHighlight(i)}
                className={`block w-full px-3 py-1.5 text-left text-sm ${
                  i === highlight
                    ? "bg-red-50 dark:bg-red-500/10"
                    : ""
                }`}
              >
                {renderItem(item)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

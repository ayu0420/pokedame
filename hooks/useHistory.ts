"use client";

import { useCallback } from "react";
import { useLocalStorageState } from "./useLocalStorageState";
import type { HistoryEntry } from "@/lib/snapshot";

const MAX_ENTRIES = 30;

export function useHistory() {
  const [history, setHistory] = useLocalStorageState<HistoryEntry[]>(
    "dmg-history-v2",
    []
  );

  const add = useCallback(
    (entry: Omit<HistoryEntry, "id">) => {
      setHistory((prev) =>
        [{ ...entry, id: `${Date.now()}` }, ...prev].slice(0, MAX_ENTRIES)
      );
    },
    [setHistory]
  );

  const remove = useCallback(
    (id: string) => setHistory((prev) => prev.filter((e) => e.id !== id)),
    [setHistory]
  );

  const clear = useCallback(() => setHistory([]), [setHistory]);

  return { history, add, remove, clear };
}

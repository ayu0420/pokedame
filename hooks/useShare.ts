"use client";

import { useCallback, useState } from "react";
import { encodeSnap, type Snapshot } from "@/lib/snapshot";

// 結果テキスト / 共有URL のクリップボードコピー
export function useShare() {
  const [copied, setCopied] = useState<"" | "text" | "url">("");

  const copy = useCallback(
    async (kind: "text" | "url", summary: string, snap: Snapshot) => {
      try {
        const payload =
          kind === "text"
            ? summary
            : `${location.origin}${location.pathname}?s=${encodeURIComponent(encodeSnap(snap))}`;
        await navigator.clipboard.writeText(payload);
        setCopied(kind);
        setTimeout(() => setCopied(""), 1500);
      } catch {}
    },
    []
  );

  return { copied, copy };
}

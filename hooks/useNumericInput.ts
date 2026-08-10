"use client";

import { useState } from "react";

// IME対応の数値入力プロパティを返すフック
// 日本語IMEの変換中はReactが入力欄の表示を書き換えられないため、
// 変換中はローカルの下書きを表示し、確定時に変換して反映する
export function useNumericInput(
  value: string,
  commit: (v: string) => void,
  transform: (raw: string) => string
) {
  const [draft, setDraft] = useState<string | null>(null);

  return {
    value: draft ?? value,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const native = e.nativeEvent as unknown as { isComposing?: boolean };
      if (native.isComposing) {
        setDraft(e.target.value);
        return;
      }
      setDraft(null);
      commit(transform(e.target.value));
    },
    onCompositionEnd: (e: React.CompositionEvent<HTMLInputElement>) => {
      setDraft(null);
      commit(transform(e.currentTarget.value));
    },
    onBlur: () => setDraft(null),
  };
}

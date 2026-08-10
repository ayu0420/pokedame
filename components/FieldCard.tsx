"use client";

import NiceSelect from "./NiceSelect";
import { Section, ToggleChip } from "./ui";
import { EXTRA_EFFECTS, type Field, type Weather } from "@/lib/effects";
import type { GlobalCond } from "@/lib/build";

function CondSelect<T extends string | number>({
  label,
  value,
  active,
  options,
  onChange,
}: {
  label: string;
  value: T;
  active: boolean;
  options: { value: T; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <NiceSelect
      label={label}
      className="w-44"
      value={String(value)}
      onChange={onChange}
      active={active}
      options={options.map((o) => ({ value: String(o.value), label: o.label }))}
    />
  );
}

// 場の状態 (天気・フィールド・壁・その他補正)
export default function FieldCard({
  glob,
  setGlob,
}: {
  glob: GlobalCond;
  setGlob: (g: GlobalCond) => void;
}) {
  return (
    <Section title="場の状態">
      <div className="flex flex-wrap items-end gap-3">
        <CondSelect
          label="天気"
          value={glob.weather}
          active={glob.weather !== "none"}
          onChange={(v) => setGlob({ ...glob, weather: v as Weather })}
          options={[
            { value: "none", label: "なし" },
            { value: "sun", label: "にほんばれ" },
            { value: "rain", label: "あめ" },
            { value: "sand", label: "すなあらし" },
            { value: "snow", label: "ゆき" },
          ]}
        />
        <CondSelect
          label="フィールド"
          value={glob.field}
          active={glob.field !== "none"}
          onChange={(v) => setGlob({ ...glob, field: v as Field })}
          options={[
            { value: "none", label: "なし" },
            { value: "electric", label: "エレキフィールド" },
            { value: "grassy", label: "グラスフィールド" },
            { value: "psychic", label: "サイコフィールド" },
            { value: "misty", label: "ミストフィールド" },
          ]}
        />
        <CondSelect
          label="壁 (リフレクター等)"
          value={glob.wall}
          active={glob.wall !== 0}
          onChange={(v) => setGlob({ ...glob, wall: Number(v) as 0 | 1 | 2 })}
          options={[
            { value: 0, label: "なし" },
            { value: 1, label: "あり (×0.5)" },
            { value: 2, label: "あり・ダブル (×0.66)" },
          ]}
        />
        <ToggleChip
          label="複数対象 (ダブル)"
          checked={glob.spread}
          onChange={(v) => setGlob({ ...glob, spread: v })}
        />
      </div>
      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-medium text-zinc-500 hover:text-red-500 dark:text-zinc-400">
          その他の補正 (てだすけ / わざわい / 条件付き威力UP など)
          {glob.extras.length > 0 && (
            <span className="ml-1 rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
              {glob.extras.length}
            </span>
          )}
        </summary>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {EXTRA_EFFECTS.map((e) => (
            <ToggleChip
              key={e.id}
              label={e.label}
              checked={glob.extras.includes(e.id)}
              onChange={(on) =>
                setGlob({
                  ...glob,
                  extras: on
                    ? [...glob.extras, e.id]
                    : glob.extras.filter((x) => x !== e.id),
                })
              }
            />
          ))}
        </div>
      </details>
    </Section>
  );
}

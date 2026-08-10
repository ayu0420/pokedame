"use client";

import { useMemo } from "react";
import {
  compute,
  type AtkState,
  type DefState,
  type GlobalCond,
  type MoveState,
} from "@/lib/build";
import type { Mode } from "@/lib/modes";
import { getPokemon } from "@/lib/pokedex";
import type { PresetRow } from "@/components/DefenderCard";

// メインの計算結果と耐久プリセット
export function useCalc(
  atk: AtkState,
  def: DefState,
  move: MoveState,
  glob: GlobalCond,
  mode: Mode
) {
  const result = useMemo(
    () => compute(atk, def, move, glob, mode),
    [atk, def, move, glob, mode]
  );
  const ko = result?.ko ?? null;

  const presets = useMemo<PresetRow[]>(() => {
    if (!getPokemon(def.pid)) return [];
    const defLabel = move.cls === 0 ? "B" : "D";
    const max = mode.evMax;
    const defs = [
      { key: "none", label: "無振り", hpEv: 0, defEv: 0, nature: 0 },
      { key: "h", label: `H${max}`, hpEv: max, defEv: 0, nature: 0 },
      { key: "hb", label: `H${max} ${defLabel}${max}`, hpEv: max, defEv: max, nature: 0 },
      { key: "hbp", label: `H${max} ${defLabel}${max}↑`, hpEv: max, defEv: max, nature: 1 },
    ];
    return defs.map((p) => {
      const r = compute(atk, def, move, glob, mode, {
        defHpEv: p.hpEv,
        defEv: p.defEv,
        defNature: p.nature,
      });
      return {
        ...p,
        hp: r?.hpStat ?? 0,
        def: r?.defStat ?? 0,
        text: r?.ko ? `${r.ko.minPct.toFixed(1)}〜${r.ko.maxPct.toFixed(1)}%` : "-",
        verdict: r?.ko?.verdict ?? "-",
        active:
          parseInt(def.hpEv, 10) === p.hpEv &&
          parseInt(def.ev, 10) === p.defEv &&
          def.nature === p.nature,
      };
    });
  }, [atk, def, move, glob, mode]);

  return { result, ko, presets };
}

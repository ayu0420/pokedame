"use client";

import { useMemo, useState } from "react";
import {
  compute,
  sweep,
  sweepDefenseHB,
  type AtkState,
  type ComputeResult,
  type DefState,
  type GlobalCond,
  type MoveState,
} from "@/lib/build";
import type { Mode } from "@/lib/modes";
import { getPokemon } from "@/lib/pokedex";

export type AdjustMode = "atk" | "hp" | "def" | "hb";

// 努力値調整 (乱数ライン) のスイープ計算
export function useAdjust(
  atk: AtkState,
  def: DefState,
  move: MoveState,
  glob: GlobalCond,
  mode: Mode,
  result: ComputeResult | null
) {
  const [adjustMode, setAdjustMode] = useState<AdjustMode>("atk");

  const available =
    adjustMode === "atk"
      ? getPokemon(atk.pid) !== undefined
      : getPokemon(def.pid) !== undefined;

  // 1軸スイープ (攻撃A/C・防御HP・防御B/D)
  const segments = useMemo(() => {
    if (!available || !result || adjustMode === "hb") return [];
    return sweep(
      (ev) =>
        compute(
          atk,
          def,
          move,
          glob,
          mode,
          adjustMode === "atk"
            ? { atkEv: ev }
            : adjustMode === "hp"
              ? { defHpEv: ev }
              : { defEv: ev }
        ),
      mode.evMax,
      mode.evStep
    );
  }, [atk, def, move, glob, mode, adjustMode, available, result]);

  // H+B合算スイープ (合計ポイントごとに最適配分を探索)
  const hbSegments = useMemo(() => {
    if (!available || !result || adjustMode !== "hb") return [];
    return sweepDefenseHB(atk, def, move, glob, mode);
  }, [atk, def, move, glob, mode, adjustMode, available, result]);

  const currentEv =
    adjustMode === "atk"
      ? parseInt(atk.ev, 10) || 0
      : adjustMode === "hp"
        ? parseInt(def.hpEv, 10) || 0
        : adjustMode === "def"
          ? parseInt(def.ev, 10) || 0
          : (parseInt(def.hpEv, 10) || 0) + (parseInt(def.ev, 10) || 0); // hb: 合計

  return { adjustMode, setAdjustMode, available, segments, hbSegments, currentEv };
}

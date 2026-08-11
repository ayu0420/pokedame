// 入力状態のスナップショット (URL共有・履歴の復元に使用)

import type { AtkState, AttackerSlot, DefState, GlobalCond, MoveState } from "./build";
import type { ModeKey } from "./modes";

export type Snapshot = {
  a: AtkState; // 後方互換: アクティブな攻撃スロット
  d: DefState;
  m: MoveState;
  g: GlobalCond;
  mo?: ModeKey;
  as?: AttackerSlot[]; // 複数攻撃スロット (無い場合はa/mから1スロット作る)
};

export type HistoryEntry = {
  id: string;
  title: string;
  detail: string;
  verdict: string;
  snap: Snapshot;
};

export const initialAtk: AtkState = {
  pid: null,
  level: "50",
  ev: "32", // デフォルトはチャンピオンズの能力P最大
  iv: "31",
  nature: 0,
  rank: 0,
  manualStat: "",
  ability: "",
  item: "",
  manualFx: [],
  tera: null,
  dyna: false,
  zmove: false,
  burn: false,
};

export const initialDef: DefState = {
  pid: null,
  level: "50",
  hpEv: "0",
  hpIv: "31",
  ev: "0",
  iv: "31",
  nature: 0,
  rank: 0,
  manualHp: "",
  manualStat: "",
  ability: "",
  item: "",
  manualFx: [],
  tera: null,
  dyna: false,
  consts: [],
  foulAtk: "",
};

export const initialMove: MoveState = {
  name: "",
  type: 1,
  power: "",
  cls: 0,
  crit: false,
  effOverride: null,
  stabManual: 4096,
  hits: 1,
  parental: false,
  boost: 0,
  boosted: false,
};

export const initialGlob: GlobalCond = {
  weather: "none",
  field: "none",
  wall: 0,
  spread: false,
  extras: [],
};

export function encodeSnap(s: Snapshot): string {
  return btoa(unescape(encodeURIComponent(JSON.stringify(s))));
}

// スナップショットから攻撃スロット一覧を復元 (旧形式はa/mから1スロット)
export function snapshotSlots(s: Snapshot): AttackerSlot[] {
  if (s.as && s.as.length > 0) {
    return s.as.map((slot) => ({
      atk: { ...initialAtk, ...slot.atk },
      move: { ...initialMove, ...slot.move },
      enabled: slot.enabled ?? true,
    }));
  }
  return [
    {
      atk: { ...initialAtk, ...s.a },
      move: { ...initialMove, ...s.m },
      enabled: true,
    },
  ];
}

export function decodeSnap(b64: string): Snapshot | null {
  try {
    const s = JSON.parse(decodeURIComponent(escape(atob(b64))));
    return {
      a: { ...initialAtk, ...s.a },
      d: { ...initialDef, ...s.d },
      m: { ...initialMove, ...s.m },
      g: { ...initialGlob, ...s.g },
      mo: s.mo ?? "champions",
      as: s.as,
    };
  } catch {
    return null;
  }
}

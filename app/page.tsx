"use client";

import { useEffect, useMemo, useState } from "react";
import {
  combineResults,
  compute,
  type AtkState,
  type AttackerSlot,
  type DefState,
  type GlobalCond,
  type MoveState,
} from "@/lib/build";
import { getPokemon, MOVES } from "@/lib/pokedex";
import { getMode, MODES, movePower, type ModeKey } from "@/lib/modes";
import {
  decodeSnap,
  initialAtk,
  initialDef,
  initialGlob,
  initialMove,
  snapshotSlots,
  type Snapshot,
} from "@/lib/snapshot";
import { useCalc } from "@/hooks/useCalc";
import { useAdjust, type AdjustMode } from "@/hooks/useAdjust";
import { useHistory } from "@/hooks/useHistory";
import { useShare } from "@/hooks/useShare";
import ThemeToggle from "@/components/ThemeToggle";
import ModeSwitcher from "@/components/ModeSwitcher";
import AttackerCard from "@/components/AttackerCard";
import AttackerTabs from "@/components/AttackerTabs";
import DefenderCard from "@/components/DefenderCard";
import FieldCard from "@/components/FieldCard";
import ResultSheet, { type SlotSummary } from "@/components/ResultSheet";
import AdjustCard from "@/components/AdjustCard";
import HistoryCard from "@/components/HistoryCard";

const initialSlot = (evMax = 32): AttackerSlot => ({
  atk: { ...initialAtk, ev: String(evMax) },
  move: { ...initialMove },
  enabled: true,
});

export default function Home() {
  const [slots, setSlots] = useState<AttackerSlot[]>([initialSlot()]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [def, setDefState] = useState<DefState>(initialDef);
  const [glob, setGlob] = useState<GlobalCond>(initialGlob);
  const [modeKey, setModeKey] = useState<ModeKey>("champions");

  const mode = getMode(modeKey);
  const active = slots[activeIdx] ?? slots[0];
  const atk = active.atk;
  const move = active.move;

  const updateSlot = (i: number, patch: Partial<AttackerSlot>) =>
    setSlots((prev) => prev.map((s, x) => (x === i ? { ...s, ...patch } : s)));
  const setAtk = (p: Partial<AtkState>) =>
    updateSlot(activeIdx, { atk: { ...atk, ...p } });
  const setMove = (p: Partial<MoveState>) =>
    updateSlot(activeIdx, { move: { ...move, ...p } });
  const setDef = (p: Partial<DefState>) => setDefState((s) => ({ ...s, ...p }));

  // アクティブな攻撃の詳細結果 + 耐久プリセット
  const { result, ko, presets } = useCalc(atk, def, move, glob, mode);
  const adjust = useAdjust(atk, def, move, glob, mode, result);
  const { history, add: addHistory, remove: removeHistory, clear: clearHistory } = useHistory();
  const { copied, copy } = useShare();

  // 全攻撃スロットの結果 (有効なもののみ計算)
  const slotResults = useMemo(
    () =>
      slots.map((s) =>
        s.enabled ? compute(s.atk, def, s.move, glob, mode) : null
      ),
    [slots, def, glob, mode]
  );
  const combined = useMemo(
    () => combineResults(slotResults, def, mode),
    [slotResults, def, mode]
  );

  const slotLabel = (s: AttackerSlot) => {
    const name = getPokemon(s.atk.pid)?.n ?? (s.atk.manualStat ? `実数値${s.atk.manualStat}` : "未選択");
    const mv = s.move.name || (s.move.power ? `威力${s.move.power}` : "技未選択");
    return `${name}の${mv}`;
  };
  const slotSummaries: SlotSummary[] = slots.map((s, i) => ({
    label: slotLabel(s),
    enabled: s.enabled,
    ko: slotResults[i]?.ko ?? null,
  }));

  const snapshot = (): Snapshot => ({
    a: atk,
    d: def,
    m: move,
    g: glob,
    mo: modeKey,
    as: slots,
  });

  // ---- モード切替 (努力値⇔能力Pの換算 + 技威力の作品対応) ----
  const switchMode = (key: ModeKey) => {
    const next = getMode(key);
    if (next.key === modeKey) return;
    const conv = (v: string) => {
      const n = parseInt(v, 10) || 0;
      return String(Math.min(next.evMax, Math.round((n / mode.evMax) * next.evMax)));
    };
    setSlots((prev) =>
      prev.map((s) => {
        const m = s.move.name ? MOVES.find((x) => x.n === s.move.name) : undefined;
        return {
          ...s,
          atk: { ...s.atk, ev: conv(s.atk.ev) },
          move: m ? { ...s.move, power: String(movePower(m, next)) } : s.move,
        };
      })
    );
    setDefState((s) => ({ ...s, hpEv: conv(s.hpEv), ev: conv(s.ev) }));
    setModeKey(key);
    try {
      localStorage.setItem("dmg-mode", key);
    } catch {}
  };

  // ---- 初回読み込み: モード / URL共有パラメータ ----
  useEffect(() => {
    try {
      const savedMode = localStorage.getItem("dmg-mode");
      if (savedMode && MODES.some((m) => m.key === savedMode)) {
        setModeKey(savedMode as ModeKey);
      }
      const s = new URLSearchParams(location.search).get("s");
      if (s) {
        const snap = decodeSnap(s);
        if (snap) restore(snap);
      }
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 古い形式の履歴/URLでも安全に復元できるよう初期値とマージする
  const restore = (snap: Snapshot) => {
    setSlots(snapshotSlots(snap));
    setActiveIdx(0);
    setDefState({ ...initialDef, ...snap.d });
    setGlob({ ...initialGlob, ...snap.g });
    if (snap.mo) setModeKey(snap.mo);
  };

  const resetAll = () => {
    setSlots([initialSlot(mode.evMax)]);
    setActiveIdx(0);
    setDefState(initialDef);
    setGlob(initialGlob);
  };

  // ---- 攻撃スロット操作 ----
  const addSlot = () => {
    if (slots.length >= 6) return;
    setSlots([...slots, initialSlot(mode.evMax)]);
    setActiveIdx(slots.length);
  };
  const removeSlot = (i: number) => {
    if (slots.length <= 1) return;
    const next = slots.filter((_, x) => x !== i);
    setSlots(next);
    setActiveIdx(Math.min(activeIdx > i ? activeIdx - 1 : activeIdx, next.length - 1));
  };

  // ---- 攻防入替 (アクティブな攻撃側 ⇔ 防御側) ----
  // ポケモンごとに最後に選んだ技をlocalStorageへ記憶し、再入替時に復元する
  const MOVE_MEMO_KEY = "dmg-move-memo";
  const loadMoveMemo = (): Record<string, MoveState> => {
    try {
      return JSON.parse(localStorage.getItem(MOVE_MEMO_KEY) ?? "{}");
    } catch {
      return {};
    }
  };
  const swapSides = () => {
    const a = atk;
    const d = def;
    // 現在の攻撃側ポケモンの技を保存
    const memo = loadMoveMemo();
    if (a.pid !== null) {
      memo[String(a.pid)] = move;
      try {
        localStorage.setItem(MOVE_MEMO_KEY, JSON.stringify(memo));
      } catch {}
    }
    // 新しい攻撃側 (=旧防御側) が以前使っていた技があれば復元
    const remembered = d.pid !== null ? memo[String(d.pid)] : undefined;
    updateSlot(activeIdx, {
      atk: {
        ...a,
        pid: d.pid,
        level: d.level,
        ability: d.ability,
        item: "", // 道具は攻守で種類が違うためリセット
        manualFx: [],
        tera: d.tera,
        rank: d.rank,
        manualStat: d.manualStat,
      },
      move: remembered ? { ...initialMove, ...remembered } : move,
    });
    setDefState({
      ...d,
      pid: a.pid,
      level: a.level,
      ability: a.ability,
      item: "",
      manualFx: [],
      tera: a.tera,
      rank: a.rank,
      manualStat: a.manualStat,
    });
  };

  // ---- 表示用テキスト ----
  const atkName = getPokemon(atk.pid)?.n ?? `実数値${atk.manualStat}`;
  const defName = getPokemon(def.pid)?.n ?? `H${def.manualHp}-${def.manualStat}`;
  const moveName = move.name || `威力${move.power}`;
  const summaryText = useMemo(() => {
    const lines: string[] = [];
    slotSummaries.forEach((s, i) => {
      if (s.ko) {
        lines.push(
          `${slots.length > 1 ? `攻撃${i + 1} ` : ""}${s.label} → ${defName}: ${s.ko.min}〜${s.ko.max} (${s.ko.minPct.toFixed(1)}〜${s.ko.maxPct.toFixed(1)}%) ${s.ko.verdict}`
        );
      }
    });
    if (combined) {
      lines.push(
        `合計: ${combined.min}〜${combined.max} (${combined.minPct.toFixed(1)}〜${combined.maxPct.toFixed(1)}%) ${combined.verdict}`
      );
    }
    return lines.join("\n");
  }, [slotSummaries, combined, defName, slots.length]);

  // ---- 調整結果の反映 ----
  const applyAdjust = (m: AdjustMode, ev: number) => {
    if (m === "atk") setAtk({ ev: String(ev) });
    else if (m === "hp") setDef({ hpEv: String(ev) });
    else setDef({ ev: String(ev) });
  };
  const applyAdjustHB = (hpEv: number, defEv: number) =>
    setDef({ hpEv: String(hpEv), ev: String(defEv) });

  return (
    <div
      className="mx-auto w-full max-w-6xl flex-1 px-3 pt-4 sm:px-4"
      style={{ paddingBottom: "calc(7.5rem + env(safe-area-inset-bottom))" }}
    >
      <header className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/icon-192.png?v=3"
            alt="ポケダメ"
            className="h-9 w-9 shrink-0 rounded-lg"
          />
          <div className="min-w-0">
            <h1 className="text-lg font-bold leading-tight">ポケダメ</h1>
            <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
              シンプル・使いやすい・多機能なダメ計ツール
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={resetAll}
            className="whitespace-nowrap rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs text-zinc-500 transition-colors hover:border-red-400 hover:text-red-500 dark:border-zinc-600/50 dark:text-zinc-400"
          >
            リセット
          </button>
          <ThemeToggle />
        </div>
      </header>

      <ModeSwitcher mode={mode} onSwitch={switchMode} />

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <AttackerTabs
                slots={slots}
                activeIdx={activeIdx}
                onSelect={setActiveIdx}
                onAdd={addSlot}
                onToggle={(i) => updateSlot(i, { enabled: !slots[i].enabled })}
                onRemove={removeSlot}
              />
            </div>
            <button
              type="button"
              onClick={swapSides}
              title="アクティブな攻撃側と防御側のポケモンを入れ替える"
              className="flex shrink-0 items-center gap-1 rounded-full border border-transparent bg-zinc-200/70 px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-300/70 dark:bg-zinc-700/50 dark:text-zinc-300 dark:hover:bg-zinc-600/50"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 3 4 7l4 4" />
                <path d="M4 7h16" />
                <path d="m16 21 4-4-4-4" />
                <path d="M20 17H4" />
              </svg>
              攻防入替
            </button>
          </div>
          <AttackerCard atk={atk} setAtk={setAtk} move={move} setMove={setMove} mode={mode} />
        </div>
        <DefenderCard def={def} setDef={setDef} move={move} presets={presets} mode={mode} />
      </div>

      <div className="mt-4">
        <FieldCard glob={glob} setGlob={setGlob} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <AdjustCard
          mode={mode}
          moveCls={move.cls}
          adjustMode={adjust.adjustMode}
          setAdjustMode={adjust.setAdjustMode}
          available={adjust.available}
          segments={adjust.segments}
          hbSegments={adjust.hbSegments}
          currentEv={adjust.currentEv}
          onApply={applyAdjust}
          onApplyHB={applyAdjustHB}
        />
        <HistoryCard
          history={history}
          onRestore={restore}
          onRemove={removeHistory}
          onClear={clearHistory}
        />
      </div>

      <footer className="mt-6 text-center text-[10px] text-zinc-400 dark:text-zinc-600">
        ポケモンのデータは PokeAPI を使用。ポケットモンスター・ポケモンは任天堂・クリーチャーズ・ゲームフリークの登録商標です。
      </footer>

      {/* 画面下に常時固定される結果バー (タップで拡大表示、複数攻撃は合計+内訳) */}
      <ResultSheet
        slotSummaries={slotSummaries}
        activeIdx={activeIdx}
        onSelectSlot={setActiveIdx}
        combined={combined}
        result={result}
        atk={atk}
        move={move}
        def={def}
        mode={mode}
        setMove={setMove}
        onSaveHistory={() =>
          ko &&
          addHistory({
            title: `${atkName}の${moveName} → ${defName}`,
            detail: `${ko.min}〜${ko.max} (${ko.minPct.toFixed(1)}〜${ko.maxPct.toFixed(1)}%)`,
            verdict: ko.verdict,
            snap: snapshot(),
          })
        }
        copied={copied}
        onCopy={(kind) => copy(kind, summaryText, snapshot())}
      />
    </div>
  );
}

// ポケ徹のチャンピオンズ図鑑一覧から、PokeAPI未収録のポケモン (新メガシンカ等) を抽出する
// 実行: node scripts/fetch-champions-extra.mjs
// 出典: https://yakkun.com/ch/zukan/new_mega/ (ポケモン徹底攻略)
import { readFileSync, writeFileSync } from "node:fs";

const URL = "https://yakkun.com/ch/zukan/new_mega/";
const TYPE = {
  ノーマル: 1, かくとう: 2, ひこう: 3, どく: 4, じめん: 5, いわ: 6,
  むし: 7, ゴースト: 8, はがね: 9, ほのお: 10, みず: 11, くさ: 12,
  でんき: 13, エスパー: 14, こおり: 15, ドラゴン: 16, あく: 17, フェアリー: 18,
};

// ポケ徹の一覧はJSレンダリングのため直接fetchでは取れない。
// ブラウザで抽出したキャッシュ (lib/data/yakkun-mega-cache.json) を入力にする。
// 更新するときは https://yakkun.com/ch/zukan/new_mega/ を開き、READMEに記載の抽出スクリプトで再取得する。
void URL;
void TYPE;
const entries = JSON.parse(
  readFileSync("lib/data/yakkun-mega-cache.json", "utf8")
);
console.log(`cache: ${entries.length} entries`);
if (entries.length === 0) throw new Error("cache is empty");

// 既存データ (PokeAPI由来) にあるものは除外: 同じ種で同じ種族値なら既存とみなす
const existing = JSON.parse(readFileSync("lib/data/pokemon.json", "utf8"));
const existingKeys = new Set(existing.map((p) => `${p.sp}|${p.s.join(",")}`));
const baseAbilities = new Map(
  existing.filter((p) => p.i === p.sp).map((p) => [p.sp, p.a])
);

const extra = [];
let nextId = 900001;
const seen = new Set();
for (const e of entries) {
  const key = `${e.no}|${e.stats.join(",")}`;
  if (existingKeys.has(key) || seen.has(key)) continue;
  seen.add(key);
  extra.push({
    i: nextId++,
    sp: e.no, // 習得技はベースフォームを参照
    n: e.name,
    t: e.types,
    s: e.stats,
    a: e.ability ? [e.ability] : (baseAbilities.get(e.no) ?? []),
  });
}

writeFileSync("lib/data/extra-pokemon.json", JSON.stringify(extra));
console.log(`extra (PokeAPI未収録): ${extra.length}`);
console.log(extra.map((p) => p.n).join(", "));

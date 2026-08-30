import pokemonData from "./data/pokemon.json";
import extraPokemonData from "./data/extra-pokemon.json";
import movesData from "./data/moves.json";

export type Pokemon = {
  i: number;
  sp: number; // 種のid (フォーム違いの習得技フォールバック用)
  n: string;
  t: number[]; // タイプid
  s: number[]; // 種族値 [H,A,B,C,D,S]
  a: string[]; // 特性 (日本語)
};

export type Move = {
  id: number; // PokeAPIの技id
  n: string;
  t: number; // タイプid
  p: number; // 威力
  c: 0 | 1; // 0=物理 1=特殊
};

// PokeAPI由来のデータ + ポケ徹から取得したPokeAPI未収録分 (チャンピオンズの新メガシンカ等)
export const POKEMON = [
  ...(pokemonData as Pokemon[]),
  ...(extraPokemonData as Pokemon[]),
];
export const MOVES = movesData as Move[];

const byId = new Map(POKEMON.map((p) => [p.i, p]));
export function getPokemon(id: number | null): Pokemon | undefined {
  return id === null ? undefined : byId.get(id);
}

// ひらがな→カタカナ変換 (検索は両側をカタカナに正規化して比較する)
function toKatakana(s: string): string {
  return s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
}

// ローマ字→カタカナ変換 ("gaburiasu" → "ガブリアス")
const ROMAJI: Record<string, string> = {
  kya: "キャ", kyu: "キュ", kyo: "キョ", gya: "ギャ", gyu: "ギュ", gyo: "ギョ",
  sha: "シャ", shu: "シュ", sho: "ショ", sya: "シャ", syu: "シュ", syo: "ショ",
  cha: "チャ", chu: "チュ", cho: "チョ", tya: "チャ", tyu: "チュ", tyo: "チョ",
  nya: "ニャ", nyu: "ニュ", nyo: "ニョ", hya: "ヒャ", hyu: "ヒュ", hyo: "ヒョ",
  bya: "ビャ", byu: "ビュ", byo: "ビョ", pya: "ピャ", pyu: "ピュ", pyo: "ピョ",
  mya: "ミャ", myu: "ミュ", myo: "ミョ", rya: "リャ", ryu: "リュ", ryo: "リョ",
  ja: "ジャ", ju: "ジュ", jo: "ジョ", jya: "ジャ", jyu: "ジュ", jyo: "ジョ",
  zya: "ジャ", zyu: "ジュ", zyo: "ジョ",
  shi: "シ", chi: "チ", tsu: "ツ", thi: "ティ", dhi: "ディ",
  fa: "ファ", fi: "フィ", fe: "フェ", fo: "フォ",
  va: "ヴァ", vi: "ヴィ", vu: "ヴ", ve: "ヴェ", vo: "ヴォ",
  wi: "ウィ", we: "ウェ", wo: "ヲ", uxo: "ウォ",
  she: "シェ", che: "チェ", je: "ジェ",
  ka: "カ", ki: "キ", ku: "ク", ke: "ケ", ko: "コ",
  ga: "ガ", gi: "ギ", gu: "グ", ge: "ゲ", go: "ゴ",
  sa: "サ", si: "シ", su: "ス", se: "セ", so: "ソ",
  za: "ザ", zi: "ジ", zu: "ズ", ze: "ゼ", zo: "ゾ", ji: "ジ",
  ta: "タ", ti: "チ", tu: "ツ", te: "テ", to: "ト",
  da: "ダ", di: "ヂ", du: "ヅ", de: "デ", do: "ド",
  na: "ナ", ni: "ニ", nu: "ヌ", ne: "ネ", no: "ノ",
  ha: "ハ", hi: "ヒ", hu: "フ", he: "ヘ", ho: "ホ", fu: "フ",
  ba: "バ", bi: "ビ", bu: "ブ", be: "ベ", bo: "ボ",
  pa: "パ", pi: "ピ", pu: "プ", pe: "ペ", po: "ポ",
  ma: "マ", mi: "ミ", mu: "ム", me: "メ", mo: "モ",
  ya: "ヤ", yu: "ユ", yo: "ヨ",
  ra: "ラ", ri: "リ", ru: "ル", re: "レ", ro: "ロ",
  wa: "ワ", a: "ア", i: "イ", u: "ウ", e: "エ", o: "オ",
};

function romajiToKatakana(input: string): string {
  const s = input.toLowerCase();
  let out = "";
  let i = 0;
  while (i < s.length) {
    // 促音: 同じ子音の連続 (nn以外) → ッ
    if (
      i + 1 < s.length &&
      s[i] === s[i + 1] &&
      s[i] !== "n" &&
      /[bcdfghjkmpqrstvwyz]/.test(s[i])
    ) {
      out += "ッ";
      i++;
      continue;
    }
    let matched = false;
    for (const len of [3, 2, 1]) {
      const chunk = s.slice(i, i + len);
      if (ROMAJI[chunk]) {
        out += ROMAJI[chunk];
        i += len;
        matched = true;
        break;
      }
    }
    if (!matched) {
      if (s[i] === "n") {
        out += "ン";
      } else if (s[i] === "-") {
        out += "ー";
      } else {
        out += s[i]; // 変換できない文字はそのまま (カタカナ等)
      }
      i++;
    }
  }
  return out;
}

// 検索クエリの正規化: ひらがな→カタカナ、ローマ字が含まれていればカタカナ化
export function normalizeQuery(query: string): string {
  const q = toKatakana(query.trim());
  return /[a-zA-Z]/.test(q) ? romajiToKatakana(q) : q;
}

const pokemonNorm = POKEMON.map((p) => toKatakana(p.n));
const moveNorm = MOVES.map((m) => toKatakana(m.n));

function search<T>(list: T[], norm: string[], query: string, limit: number): T[] {
  const q = normalizeQuery(query);
  if (!q) return [];
  const starts: T[] = [];
  const includes: T[] = [];
  for (let i = 0; i < list.length; i++) {
    if (norm[i].startsWith(q)) starts.push(list[i]);
    else if (norm[i].includes(q)) includes.push(list[i]);
    if (starts.length >= limit) break;
  }
  return [...starts, ...includes].slice(0, limit);
}

export function searchPokemon(query: string, limit = 12): Pokemon[] {
  return search(POKEMON, pokemonNorm, query, limit);
}

export function searchMove(query: string, limit = 12): Move[] {
  return search(MOVES, moveNorm, query, limit);
}

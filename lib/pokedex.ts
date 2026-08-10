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

const pokemonNorm = POKEMON.map((p) => toKatakana(p.n));
const moveNorm = MOVES.map((m) => toKatakana(m.n));

function search<T>(list: T[], norm: string[], query: string, limit: number): T[] {
  const q = toKatakana(query.trim());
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

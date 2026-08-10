// PokeAPI GraphQL からポケモン・技・習得技データを取得して lib/data/*.json を生成する
// 実行: node scripts/fetch-data.mjs
import { writeFileSync, mkdirSync } from "node:fs";

const ENDPOINT = "https://beta.pokeapi.co/graphql/v1beta";

async function gql(query) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  const json = await res.json();
  if (json.errors) {
    console.error(JSON.stringify(json.errors, null, 2));
    throw new Error("GraphQL error");
  }
  return json.data;
}

// ---- ポケモン (全フォーム込み) ----
const POKEMON_QUERY = `{
  pokemon_v2_pokemon(order_by: {id: asc}) {
    id
    name
    is_default
    pokemon_species_id
    pokemon_v2_pokemonspecy {
      pokemon_v2_pokemonspeciesnames(where: {language_id: {_eq: 11}}) { name }
    }
    pokemon_v2_pokemonstats { stat_id base_stat }
    pokemon_v2_pokemontypes(order_by: {slot: asc}) { type_id }
    pokemon_v2_pokemonabilities(order_by: {slot: asc}) {
      is_hidden
      pokemon_v2_ability {
        pokemon_v2_abilitynames(where: {language_id: {_eq: 11}}) { name }
      }
    }
    pokemon_v2_pokemonforms {
      pokemon_v2_pokemonformnames(where: {language_id: {_eq: 11}}) { name pokemon_name }
    }
  }
}`;

// ---- ダメージ技 ----
const MOVE_QUERY = `{
  pokemon_v2_move(
    where: {power: {_is_null: false, _gt: 0}, type_id: {_lte: 18}}
    order_by: {id: asc}
  ) {
    id
    power
    type_id
    move_damage_class_id
    pokemon_v2_movenames(where: {language_id: {_eq: 11}}) { name }
  }
}`;

// 対戦で使わないフォームを除外
const EXCLUDE = [
  "-gmax", "-totem", "-starter", "-world-cap", "-cosplay", "-cap",
  "-battle-bond", "-ash", "busted", "-eternamax",
];

console.log("Fetching pokemon...");
const pdata = await gql(POKEMON_QUERY);
const pokemon = [];
for (const p of pdata.pokemon_v2_pokemon) {
  if (EXCLUDE.some((e) => p.name.includes(e))) continue;
  const speciesName = p.pokemon_v2_pokemonspecy?.pokemon_v2_pokemonspeciesnames[0]?.name;
  if (!speciesName) continue;
  const stats = new Array(6).fill(0);
  for (const s of p.pokemon_v2_pokemonstats) stats[s.stat_id - 1] = s.base_stat;
  if (stats.some((v) => v === 0)) continue;
  const formName = p.pokemon_v2_pokemonforms[0]?.pokemon_v2_pokemonformnames[0];
  let display = speciesName;
  if (!p.is_default && formName?.name) display = `${speciesName}(${formName.name})`;
  else if (!p.is_default) continue;
  pokemon.push({
    i: p.id,
    sp: p.pokemon_species_id, // 習得技フォールバック用 (基本フォームのid)
    n: display,
    t: p.pokemon_v2_pokemontypes.map((t) => t.type_id),
    s: stats,
    a: [
      ...new Set(
        p.pokemon_v2_pokemonabilities
          .map((a) => a.pokemon_v2_ability?.pokemon_v2_abilitynames[0]?.name)
          .filter(Boolean)
      ),
    ],
  });
}
console.log(`pokemon: ${pokemon.length}`);

console.log("Fetching moves...");
const mdata = await gql(MOVE_QUERY);
const moves = [];
const moveIndexById = new Map();
for (const m of mdata.pokemon_v2_move) {
  const name = m.pokemon_v2_movenames[0]?.name;
  if (!name) continue;
  moveIndexById.set(m.id, moves.length);
  moves.push({
    id: m.id,
    n: name,
    t: m.type_id,
    p: m.power,
    c: m.move_damage_class_id === 2 ? 0 : 1, // 0=物理 1=特殊
  });
}
console.log(`moves: ${moves.length}`);

// ---- 習得技 (バージョングループごと) ----
// sv: スカーレット・バイオレット(DLC込) / swsh: 剣盾(DLC込) / usum: ウルトラサンムーン
const LEARN_GROUPS = {
  sv: [25, 26, 27],
  swsh: [20, 21, 22],
  usum: [18],
};

async function fetchLearnset(vgIds) {
  const result = {}; // pokemon_id -> Set(move index)
  const PAGE = 10000;
  let offset = 0;
  for (;;) {
    const q = `{
      pokemon_v2_pokemonmove(
        where: {
          version_group_id: {_in: [${vgIds.join(",")}]},
          pokemon_v2_move: {power: {_is_null: false, _gt: 0}, type_id: {_lte: 18}}
        }
        distinct_on: [pokemon_id, move_id]
        order_by: [{pokemon_id: asc}, {move_id: asc}]
        limit: ${PAGE}
        offset: ${offset}
      ) { pokemon_id move_id }
    }`;
    const d = await gql(q);
    const rows = d.pokemon_v2_pokemonmove;
    for (const r of rows) {
      const idx = moveIndexById.get(r.move_id);
      if (idx === undefined) continue;
      (result[r.pokemon_id] ??= new Set()).add(idx);
    }
    if (rows.length < PAGE) break;
    offset += PAGE;
  }
  return Object.fromEntries(
    Object.entries(result).map(([pid, set]) => [pid, [...set].sort((a, b) => a - b)])
  );
}

const learnsets = {};
for (const [key, vgIds] of Object.entries(LEARN_GROUPS)) {
  console.log(`Fetching learnset: ${key} (vg ${vgIds.join(",")})...`);
  learnsets[key] = await fetchLearnset(vgIds);
  console.log(`  ${key}: ${Object.keys(learnsets[key]).length} pokemon`);
}

mkdirSync("lib/data", { recursive: true });
writeFileSync("lib/data/pokemon.json", JSON.stringify(pokemon));
writeFileSync("lib/data/moves.json", JSON.stringify(moves));
writeFileSync("lib/data/learnsets.json", JSON.stringify(learnsets));
console.log("done");

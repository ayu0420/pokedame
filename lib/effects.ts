// 特性・道具の補正効果定義
// when: 状況から自動判定できる条件 / manual: ユーザーが発動を選ぶ条件 (トグル表示)

export type Weather = "none" | "sun" | "rain" | "sand" | "snow";
export type Field = "none" | "electric" | "grassy" | "psychic" | "misty";

export type EffectCtx = {
  moveType: number;
  moveClass: 0 | 1; // 0=物理 1=特殊
  power: number;
  eff: number; // タイプ相性倍率
  crit: boolean;
  weather: Weather;
  field: Field;
};

export type ModKind = "power" | "attack" | "defense" | "damage";

export type Effect = {
  id: string;
  kind: ModKind;
  mul: number; // 4096ベース
  label: string; // 例 "攻×1.5"
  cond?: string; // 何に対する補正か 例 "炎・氷技" "威力60以下"
  when?: (c: EffectCtx) => boolean;
  manual?: string; // 手動発動トグルの説明
};

const fx = (
  id: string,
  kind: ModKind,
  mul: number,
  label: string,
  opts: { cond?: string; when?: (c: EffectCtx) => boolean; manual?: string } = {}
): Effect => ({ id, kind, mul, label, ...opts });

// ---- 攻撃側特性 ----
export const ATK_ABILITY_EFFECTS: Record<string, Effect[]> = {
  ちからもち: [fx("hugepower", "attack", 8192, "攻×2", { cond: "物理", when: (c) => c.moveClass === 0 })],
  ヨガパワー: [fx("purepower", "attack", 8192, "攻×2", { cond: "物理", when: (c) => c.moveClass === 0 })],
  こんじょう: [fx("guts", "attack", 6144, "攻×1.5", { cond: "状態異常時", when: (c) => c.moveClass === 0, manual: "状態異常のとき" })],
  はりきり: [fx("hustle", "attack", 6144, "攻×1.5", { cond: "物理", when: (c) => c.moveClass === 0 })],
  サンパワー: [fx("solarpower", "attack", 6144, "特攻×1.5", { cond: "晴れ時", when: (c) => c.moveClass === 1 && c.weather === "sun" })],
  しんりょく: [fx("overgrow", "attack", 6144, "攻×1.5", { cond: "草技・HP1/3", when: (c) => c.moveType === 12, manual: "HP1/3以下のとき" })],
  もうか: [fx("blaze", "attack", 6144, "攻×1.5", { cond: "炎技・HP1/3", when: (c) => c.moveType === 10, manual: "HP1/3以下のとき" })],
  げきりゅう: [fx("torrent", "attack", 6144, "攻×1.5", { cond: "水技・HP1/3", when: (c) => c.moveType === 11, manual: "HP1/3以下のとき" })],
  むしのしらせ: [fx("swarm", "attack", 6144, "攻×1.5", { cond: "虫技・HP1/3", when: (c) => c.moveType === 7, manual: "HP1/3以下のとき" })],
  もらいび: [fx("flashfire", "power", 6144, "威×1.5", { cond: "炎技・発動後", when: (c) => c.moveType === 10, manual: "発動後" })],
  トランジスタ: [fx("transistor", "attack", 5325, "攻×1.3", { cond: "電気技", when: (c) => c.moveType === 13 })],
  ハドロンエンジン: [fx("hadron", "attack", 5461, "特攻×1.33", { cond: "エレキF時", when: (c) => c.moveClass === 1 && c.field === "electric" })],
  ひひいろのこどう: [fx("orichalcum", "attack", 5461, "攻×1.33", { cond: "晴れ時", when: (c) => c.moveClass === 0 && c.weather === "sun" })],
  クォークチャージ: [fx("quark-a", "attack", 5325, "攻×1.3", { cond: "発動時", manual: "攻撃が最も高いとき (発動時)" })],
  こだいかっせい: [fx("proto-a", "attack", 5325, "攻×1.3", { cond: "発動時", manual: "攻撃が最も高いとき (発動時)" })],
  いわはこび: [fx("rockcarry", "attack", 6144, "攻×1.5", { cond: "岩技", when: (c) => c.moveType === 6 })],
  すいほう: [fx("waterbubble-a", "attack", 8192, "攻×2", { cond: "水技", when: (c) => c.moveType === 11 })],
  テクニシャン: [fx("technician", "power", 6144, "威×1.5", { cond: "威力60以下", when: (c) => c.power <= 60 })],
  エレキスキン: [fx("galvanize", "power", 4915, "威×1.2", { cond: "ノーマル技→電気", manual: "ノーマル技使用時 (でんき技に変化)" })],
  フェアリースキン: [fx("pixilate", "power", 4915, "威×1.2", { cond: "ノーマル技→妖", manual: "ノーマル技使用時 (フェアリー技に変化)" })],
  フリーズスキン: [fx("refrigerate", "power", 4915, "威×1.2", { cond: "ノーマル技→氷", manual: "ノーマル技使用時 (こおり技に変化)" })],
  スカイスキン: [fx("aerilate", "power", 4915, "威×1.2", { cond: "ノーマル技→飛", manual: "ノーマル技使用時 (ひこう技に変化)" })],
  ノーマルスキン: [fx("normalize", "power", 4915, "威×1.2", { cond: "全技→ノーマル", manual: "使用時 (ノーマル技に変化)" })],
  ドラゴンスキン: [fx("dragonskin", "power", 4915, "威×1.2", { cond: "ノーマル技→竜", manual: "ノーマル技使用時 (ドラゴン技に変化)" })],
  // 技タイプに変化して常に一致になる (倍率はSTAB側で処理、mul4096はチップ表示用)
  へんげんじざい: [fx("protean-on", "power", 4096, "一致×1.5", { cond: "タイプ変化", manual: "発動 (技タイプに変化して一致になる)" })],
  リベロ: [fx("protean-on", "power", 4096, "一致×1.5", { cond: "タイプ変化", manual: "発動 (技タイプに変化して一致になる)" })],
  てつのこぶし: [fx("ironfist", "power", 4915, "威×1.2", { cond: "パンチ技", manual: "パンチ技" })],
  すてみ: [fx("reckless", "power", 4915, "威×1.2", { cond: "反動技", manual: "反動技" })],
  かたいツメ: [fx("toughclaws", "power", 5325, "威×1.3", { cond: "接触技", manual: "接触技" })],
  ちからずく: [fx("sheerforce", "power", 5325, "威×1.3", { cond: "追加効果技", manual: "追加効果のある技" })],
  すなのちから: [fx("sandforce", "power", 5325, "威×1.3", { cond: "砂・岩/地/鋼技", when: (c) => c.weather === "sand", manual: "岩/地面/鋼技" })],
  アナライズ: [fx("analytic", "power", 5325, "威×1.3", { cond: "後攻時", manual: "後攻のとき" })],
  パンクロック: [fx("punk-a", "power", 5325, "威×1.3", { cond: "音技", manual: "音技" })],
  がんじょうあご: [fx("strongjaw", "power", 6144, "威×1.5", { cond: "牙技", manual: "牙技" })],
  メガランチャー: [fx("megalauncher", "power", 6144, "威×1.5", { cond: "波動技", manual: "波動技" })],
  きれあじ: [fx("sharpness", "power", 6144, "威×1.5", { cond: "切る技", manual: "切る技" })],
  ねつぼうそう: [fx("flareboost", "power", 6144, "威×1.5", { cond: "やけど時・特殊", when: (c) => c.moveClass === 1, manual: "やけどのとき" })],
  どくぼうそう: [fx("toxicboost", "power", 6144, "威×1.5", { cond: "どく時・物理", when: (c) => c.moveClass === 0, manual: "どくのとき" })],
  とうそうしん: [
    fx("rivalry-up", "power", 5120, "威×1.25", { cond: "同性相手", manual: "相手が同性のとき" }),
    fx("rivalry-down", "power", 3072, "威×0.75", { cond: "異性相手", manual: "相手が異性のとき" }),
  ],
  フェアリーオーラ: [fx("fairyaura", "power", 5461, "威×1.33", { cond: "妖技", when: (c) => c.moveType === 18 })],
  ダークオーラ: [fx("darkaura", "power", 5461, "威×1.33", { cond: "悪技", when: (c) => c.moveType === 17 })],
  そうだいしょう: [
    fx("commander1", "power", 4506, "威×1.1", { cond: "味方1体ひんし", manual: "味方が1体ひんし" }),
    fx("commander2", "power", 4915, "威×1.2", { cond: "味方2体ひんし", manual: "味方が2体ひんし" }),
    fx("commander3", "power", 5461, "威×1.33", { cond: "味方3体ひんし", manual: "味方が3体ひんし" }),
  ],
  いろめがね: [fx("tintedlens", "damage", 8192, "ダメ×2", { cond: "半減以下時", when: (c) => c.eff < 1 })],
  スナイパー: [fx("sniper", "damage", 6144, "ダメ×1.5", { cond: "急所時", when: (c) => c.crit })],
  わざわいのつるぎ: [fx("sword-ruin", "defense", 3072, "相手防×0.75", { cond: "物理", when: (c) => c.moveClass === 0 })],
  わざわいのたま: [fx("beads-ruin", "defense", 3072, "相手特防×0.75", { cond: "特殊", when: (c) => c.moveClass === 1 })],
};

// ---- 防御側特性 ----
export const DEF_ABILITY_EFFECTS: Record<string, Effect[]> = {
  あついしぼう: [fx("thickfat", "attack", 2048, "被ダメ実質×0.5", { cond: "炎・氷技", when: (c) => c.moveType === 10 || c.moveType === 15 })],
  たいねつ: [fx("heatproof", "attack", 2048, "被ダメ実質×0.5", { cond: "炎技", when: (c) => c.moveType === 10 })],
  きよめのしお: [fx("puresalt", "attack", 2048, "被ダメ実質×0.5", { cond: "ゴースト技", when: (c) => c.moveType === 8 })],
  すいほう: [fx("waterbubble-d", "attack", 2048, "被ダメ実質×0.5", { cond: "炎技", when: (c) => c.moveType === 10 })],
  かんそうはだ: [fx("dryskin", "power", 5120, "被ダメ×1.25", { cond: "炎技", when: (c) => c.moveType === 10 })],
  ふしぎなうろこ: [fx("marvelscale", "defense", 6144, "防×1.5", { cond: "状態異常時", when: (c) => c.moveClass === 0, manual: "状態異常のとき" })],
  くさのけがわ: [fx("grasspelt", "defense", 6144, "防×1.5", { cond: "グラスF時", when: (c) => c.moveClass === 0 && c.field === "grassy" })],
  ファーコート: [fx("furcoat", "defense", 8192, "防×2", { cond: "物理", when: (c) => c.moveClass === 0 })],
  クォークチャージ: [fx("quark-d", "defense", 5325, "防×1.3", { cond: "発動時", manual: "防御が最も高いとき (発動時)" })],
  こだいかっせい: [fx("proto-d", "defense", 5325, "防×1.3", { cond: "発動時", manual: "防御が最も高いとき (発動時)" })],
  マルチスケイル: [fx("multiscale", "damage", 2048, "被ダメ×0.5", { cond: "HP満タン時", manual: "HP満タンのとき" })],
  こおりのりんぷん: [fx("icescales", "damage", 2048, "被ダメ×0.5", { cond: "特殊", when: (c) => c.moveClass === 1 })],
  パンクロック: [fx("punk-d", "damage", 2048, "被ダメ×0.5", { cond: "音技", manual: "音技を受けたとき" })],
  もふもふ: [
    fx("fluffy-contact", "damage", 2048, "被ダメ×0.5", { cond: "接触技", manual: "接触技を受けたとき" }),
    fx("fluffy-fire", "damage", 8192, "被ダメ×2", { cond: "炎技", when: (c) => c.moveType === 10 }),
  ],
  ハードロック: [fx("solidrock", "damage", 3072, "被ダメ×0.75", { cond: "抜群時", when: (c) => c.eff > 1 })],
  フィルター: [fx("filter", "damage", 3072, "被ダメ×0.75", { cond: "抜群時", when: (c) => c.eff > 1 })],
  プリズムアーマー: [fx("prism", "damage", 3072, "被ダメ×0.75", { cond: "抜群時", when: (c) => c.eff > 1 })],
  わざわいのうつわ: [fx("vessel-ruin", "attack", 3072, "相手特攻×0.75", { cond: "特殊", when: (c) => c.moveClass === 1 })],
  わざわいのおふだ: [fx("tablets-ruin", "attack", 3072, "相手攻×0.75", { cond: "物理", when: (c) => c.moveClass === 0 })],
};

// ---- 道具 ----
export type ItemDef = { id: string; name: string; effects: Effect[] };

export const ATK_ITEMS: ItemDef[] = [
  { id: "choiceband", name: "こだわりハチマキ", effects: [fx("choiceband", "attack", 6144, "攻×1.5", { cond: "物理", when: (c) => c.moveClass === 0 })] },
  { id: "choicespecs", name: "こだわりメガネ", effects: [fx("choicespecs", "attack", 6144, "特攻×1.5", { cond: "特殊", when: (c) => c.moveClass === 1 })] },
  { id: "lifeorb", name: "いのちのたま", effects: [fx("lifeorb", "damage", 5324, "ダメ×1.3", { cond: "全技" })] },
  { id: "expertbelt", name: "たつじんのおび", effects: [fx("expertbelt", "damage", 4915, "ダメ×1.2", { cond: "抜群時", when: (c) => c.eff > 1 })] },
  { id: "muscleband", name: "ちからのハチマキ", effects: [fx("muscleband", "power", 4505, "威×1.1", { cond: "物理", when: (c) => c.moveClass === 0 })] },
  { id: "wiseglasses", name: "ものしりメガネ", effects: [fx("wiseglasses", "power", 4505, "威×1.1", { cond: "特殊", when: (c) => c.moveClass === 1 })] },
  { id: "punchglove", name: "パンチグローブ", effects: [fx("punchglove", "power", 4506, "威×1.1", { cond: "パンチ技", manual: "パンチ技" })] },
  { id: "typeitem", name: "タイプ強化アイテム / プレート", effects: [fx("typeitem", "power", 4915, "威×1.2", { cond: "対応タイプ技" })] },
  { id: "ogremask", name: "おめん (オーガポン)", effects: [fx("ogremask", "power", 4915, "威×1.2", { cond: "全技" })] },
  { id: "gem", name: "ノーマルジュエル", effects: [fx("gem", "power", 5325, "威×1.3", { cond: "ノーマル技・1回" })] },
  { id: "thickclub", name: "ふといホネ (カラカラ等)", effects: [fx("thickclub", "attack", 8192, "攻×2", { cond: "物理", when: (c) => c.moveClass === 0 })] },
  { id: "lightball", name: "でんきだま (ピカチュウ)", effects: [fx("lightball", "attack", 8192, "攻×2", { cond: "全技" })] },
];

export const DEF_ITEMS: ItemDef[] = [
  { id: "vest", name: "とつげきチョッキ", effects: [fx("vest", "defense", 6144, "特防×1.5", { cond: "特殊", when: (c) => c.moveClass === 1 })] },
  { id: "eviolite", name: "しんかのきせき (進化前)", effects: [fx("eviolite", "defense", 6144, "防・特防×1.5")] },
  { id: "metalpowder", name: "メタルパウダー (メタモン)", effects: [fx("metalpowder", "defense", 8192, "防×2")] },
  { id: "resistberry", name: "半減きのみ", effects: [fx("resistberry", "damage", 2048, "被ダメ×0.5", { cond: "対応タイプ抜群時", when: (c) => c.eff > 1 })] },
];

// ---- その他の状況補正 (チップで複数選択) ----
export const EXTRA_EFFECTS: Effect[] = [
  fx("helpinghand", "power", 6144, "てだすけ (威×1.5)"),
  fx("battery", "power", 5461, "バッテリー / パワースポット (威×1.3)"),
  fx("steelspirit", "power", 6144, "はがねのせいしん (威×1.5)"),
  fx("knockoff", "power", 6144, "はたきおとす等の条件威力UP (威×1.5)"),
  fx("hex", "power", 8192, "たたりめ / じゅうでん等 (威×2)"),
  fx("gforce", "power", 6144, "Gのちから / ワイドフォース等 (威×1.5)"),
  fx("terrain-quake", "power", 2048, "グラス+じしん等 (威×0.5)"),
  fx("friendguard", "damage", 3072, "フレンドガード (ダメ×0.75)"),
  fx("evsuper", "damage", 5461, "アクセルブレイク / イナズマドライブ ※抜群時 (ダメ×1.33)"),
  fx("minimize", "damage", 8192, "ふみつけ+ちいさくなる / じしん+あなをほる (ダメ×2)"),
  fx("unseenfist", "damage", 1024, "ふかしのこぶし / かんつうドリル+まもる (ダメ×0.25)"),
  fx("ruin-sword-g", "defense", 3072, "わざわいのつるぎ ※場 (防×0.75)"),
  fx("ruin-beads-g", "defense", 3072, "わざわいのたま ※場 (特防×0.75)"),
  fx("ruin-tablets-g", "attack", 3072, "わざわいのおふだ ※場 (攻×0.75)"),
  fx("ruin-vessel-g", "attack", 3072, "わざわいのうつわ ※場 (特攻×0.75)"),
];

// 選択肢に併記する効果の要約 例 "炎・氷技 被ダメ実質×0.5" / "威力60以下 威×1.5"
export function effectSummary(effects: Effect[] | undefined): string {
  if (!effects || effects.length === 0) return "";
  return [
    ...new Set(effects.map((e) => (e.cond ? `${e.cond} ${e.label}` : e.label))),
  ].join(" / ");
}

// 発動中の効果を集める。manual付きはmanualOnに含まれる場合のみ、when付きは条件成立時のみ
export function activeEffects(
  effects: Effect[] | undefined,
  ctx: EffectCtx,
  manualOn: Set<string>
): Effect[] {
  if (!effects) return [];
  return effects.filter((e) => {
    if (e.manual && !manualOn.has(e.id)) return false;
    if (e.when && !e.when(ctx)) return false;
    return true;
  });
}

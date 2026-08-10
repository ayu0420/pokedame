// サイト共通定数 (デプロイ後は環境変数 NEXT_PUBLIC_SITE_URL に本番URLを設定する)
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const SITE_NAME = "ポケダメ";

export const SITE_DESCRIPTION =
  "ポケモンと技を入れるだけで自動計算するダメージ計算ツール。ポケモンチャンピオンズ(能力ポイント)対応、耐久調整・乱数ライン逆算・ダークモード・オフライン対応。";

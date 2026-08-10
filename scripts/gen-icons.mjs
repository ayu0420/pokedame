// PWA用アイコンをSVGから生成する
// デザイン: 赤地 + 白い稲妻(攻撃) + 白いドームに×(ひんし)
// 実行: node scripts/gen-icons.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const RED = "#e23c3c";

// scale: マスカブル用に中身を縮小する率 (背景は常に全面)
function iconSvg(size, { scale = 1 } = {}) {
  const s = size / 512;
  const c = 256;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${RED}"/>
  <g transform="translate(${c} ${c}) scale(${scale}) translate(${-c} ${-c})">
    <!-- 稲妻 -->
    <polygon fill="#ffffff" points="300,62 176,272 246,266 214,334 340,162 260,170"/>
    <!-- ひんしのドーム -->
    <circle cx="256" cy="682" r="346" fill="#ffffff"/>
    <!-- × -->
    <g stroke="${RED}" stroke-width="40" stroke-linecap="round">
      <line x1="208" y1="380" x2="304" y2="476"/>
      <line x1="304" y1="380" x2="208" y2="476"/>
    </g>
  </g>
</svg>`.replace(/\n\s*<!--[^>]*-->/g, "");
}

// OGP画像 (1200x630): アイコンモチーフを中央に大きく配置
function ogSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${RED}"/>
  <g transform="translate(344 59) scale(1)">
    <polygon fill="#ffffff" points="300,62 176,272 246,266 214,334 340,162 260,170"/>
    <circle cx="256" cy="682" r="346" fill="#ffffff"/>
    <g stroke="${RED}" stroke-width="40" stroke-linecap="round">
      <line x1="208" y1="380" x2="304" y2="476"/>
      <line x1="304" y1="380" x2="208" y2="476"/>
    </g>
  </g>
</svg>`;
}

mkdirSync("public/icons", { recursive: true });

await sharp(Buffer.from(ogSvg())).png().toFile("public/icons/og.png");
console.log("generated public/icons/og.png");

const jobs = [
  { file: "public/icons/icon-192.png", size: 192, opts: {} },
  { file: "public/icons/icon-512.png", size: 512, opts: {} },
  { file: "public/icons/icon-maskable-512.png", size: 512, opts: { scale: 0.78 } },
  { file: "public/icons/apple-icon.png", size: 180, opts: {} },
  { file: "app/icon.png", size: 96, opts: {} }, // ブラウザタブのfavicon (Nextが自動配信)
];

for (const j of jobs) {
  await sharp(Buffer.from(iconSvg(j.size, j.opts))).resize(j.size, j.size).png().toFile(j.file);
  console.log(`generated ${j.file}`);
}

// Génère toutes les icônes de DeEplan à partir d'un seul fichier : public/brand/mark.svg.
// Usage : node scripts/generer-icones.mjs
// Sorties : site (favicon, apple-icon, PWA), iPhone (icône + écran de démarrage),
// bureau (Electron) et Android (icône adaptative vectorielle).
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";

const SOURCE = "public/brand/mark.svg";
const COTE_SOURCE = 1706; // viewBox du symbole
const BLEU = "#1668e3";
const FOND_APPLI = "#f5f5f7"; // même fond que capacitor.config.js

const svg = readFileSync(SOURCE);

/** Symbole seul, fond transparent, `cote` px. */
function symbole(cote) {
  return sharp(svg, { density: (72 * cote) / 48 + 1 })
    .resize(cote, cote)
    .png()
    .toBuffer();
}

/** Symbole centré sur un carré de fond uni ; `part` = largeur du symbole / côté. */
async function surFond(cote, part, fond, { alpha = false } = {}) {
  const taille = Math.round(cote * part);
  const img = sharp({
    create: { width: cote, height: cote, channels: alpha ? 4 : 3, background: fond },
  }).composite([{ input: await symbole(taille), gravity: "center" }]);
  return alpha ? img.png() : img.flatten({ background: fond }).removeAlpha().png();
}

/** Icône façon macOS : carré blanc arrondi avec marge, symbole au centre. */
async function iconeBureau(cote) {
  const carre = Math.round(cote * 0.805);
  const marge = Math.round((cote - carre) / 2);
  const fond = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${cote}" height="${cote}">` +
      `<rect x="${marge}" y="${marge}" width="${carre}" height="${carre}" rx="${Math.round(carre * 0.225)}" fill="#ffffff"/></svg>`,
  );
  return sharp(fond)
    .composite([{ input: await symbole(Math.round(carre * 0.62)), gravity: "center" }])
    .png();
}

/** Fichier .ico contenant des PNG (format accepté par tous les navigateurs). */
async function ico(cotes) {
  const images = await Promise.all(cotes.map((c) => symbole(c)));
  const entete = Buffer.alloc(6 + 16 * images.length);
  entete.writeUInt16LE(0, 0);
  entete.writeUInt16LE(1, 2);
  entete.writeUInt16LE(images.length, 4);
  let decalage = entete.length;
  images.forEach((img, i) => {
    const o = 6 + 16 * i;
    entete.writeUInt8(cotes[i] >= 256 ? 0 : cotes[i], o);
    entete.writeUInt8(cotes[i] >= 256 ? 0 : cotes[i], o + 1);
    entete.writeUInt16LE(1, o + 4);
    entete.writeUInt16LE(32, o + 6);
    entete.writeUInt32LE(img.length, o + 8);
    entete.writeUInt32LE(decalage, o + 12);
    decalage += img.length;
  });
  return Buffer.concat([entete, ...images]);
}

/** Icône adaptative Android : le symbole (46 dp) dans la zone sûre de 108 dp. */
function vecteurAndroid() {
  const cote = 46;
  const e = cote / COTE_SOURCE;
  const depart = (108 - cote) / 2;
  const r = 340 * e;
  const l = 1194 * e;
  const carre = (x, y, alpha) => {
    const X = depart + x * e;
    const Y = depart + y * e;
    const f = (n) => n.toFixed(3);
    const d =
      `M${f(X + r)},${f(Y)}h${f(l - 2 * r)}a${f(r)},${f(r)} 0 0,1 ${f(r)},${f(r)}` +
      `v${f(l - 2 * r)}a${f(r)},${f(r)} 0 0,1 ${f(-r)},${f(r)}` +
      `h${f(-(l - 2 * r))}a${f(r)},${f(r)} 0 0,1 ${f(-r)},${f(-r)}` +
      `v${f(-(l - 2 * r))}a${f(r)},${f(r)} 0 0,1 ${f(r)},${f(-r)}z`;
    return (
      `    <path\n        android:pathData="${d}"\n        android:fillColor="${BLEU.toUpperCase()}"` +
      (alpha < 1 ? `\n        android:fillAlpha="${alpha}"` : "") +
      " />\n"
    );
  };
  return (
    `<?xml version="1.0" encoding="utf-8"?>\n` +
    `<!-- Symbole DeEplan (public/brand/mark.svg), généré par scripts/generer-icones.mjs. -->\n` +
    `<vector xmlns:android="http://schemas.android.com/apk/res/android"\n` +
    `    android:width="108dp"\n    android:height="108dp"\n` +
    `    android:viewportWidth="108"\n    android:viewportHeight="108">\n` +
    carre(512, 0, 0.28) +
    carre(256, 256, 0.6) +
    carre(0, 512, 1) +
    `</vector>\n`
  );
}

const sorties = [
  // Site
  ["src/app/favicon.ico", async () => ico([16, 32, 48])],
  ["src/app/apple-icon.png", async () => (await surFond(180, 0.7, "#ffffff")).toBuffer()],
  ["public/icon-192.png", async () => (await surFond(192, 0.7, "#ffffff")).toBuffer()],
  ["public/icon-512.png", async () => (await surFond(512, 0.7, "#ffffff")).toBuffer()],
  ["public/icon-maskable-512.png", async () => (await surFond(512, 0.52, "#ffffff")).toBuffer()],
  // iPhone
  [
    "mobile/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png",
    async () => (await surFond(1024, 0.66, "#ffffff")).toBuffer(),
  ],
  [
    "mobile/ios/App/App/Assets.xcassets/Splash.imageset/splash.png",
    async () => (await surFond(2732, 0.15, FOND_APPLI)).toBuffer(),
  ],
  // Bureau
  ["desktop/build/icon.png", async () => (await iconeBureau(1024)).toBuffer()],
  // Android
  ["mobile/android/app/src/main/res/drawable/ic_marque.xml", async () => vecteurAndroid()],
];

for (const [chemin, produire] of sorties) {
  writeFileSync(chemin, await produire());
  console.log("✓", chemin);
}

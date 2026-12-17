// Après `cap sync` : met l'adresse du site dans les copies de la page locale « Connexion impossible ».
const fs = require("node:fs");
const path = require("node:path");
const { url } = require("../capacitor.config.js").server;

for (const copie of ["android/app/src/main/assets/public/index.html", "ios/App/App/public/index.html"]) {
  const fichier = path.join(__dirname, "..", copie);
  if (!fs.existsSync(fichier)) continue;
  fs.writeFileSync(fichier, fs.readFileSync(fichier, "utf8").replace("__URL_DU_SITE__", url));
}

// Applications Android et iOS de DeEplan. Comme l'app de bureau, elles affichent le site en ligne :
// une modification du site n'exige pas de nouvelle version. DEEPLAN_URL sert aux essais (CI).
const url = process.env.DEEPLAN_URL || "https://de-eplan.vercel.app";

/** @type {import("@capacitor/cli").CapacitorConfig} */
module.exports = {
  appId: "com.deeplan.app",
  appName: "DeEplan",
  webDir: "www",
  backgroundColor: "#f5f5f7",
  server: {
    url,
    cleartext: url.startsWith("http://localhost"),
    errorPath: "index.html", // premier lancement sans réseau : le site n'a encore rien en mémoire
  },
  ios: {
    contentInset: "never", // plein écran : le site se tient lui-même hors de l'encoche (safe-area)
    limitsNavigationsToAppBoundDomains: true, // avec WKAppBoundDomains (Info.plist) : mode hors ligne
  },
  plugins: { SystemBars: { style: "LIGHT" } }, // le site a un fond clair : icônes du système foncées
};

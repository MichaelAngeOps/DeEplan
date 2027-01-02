// Essai de l'app Android sur un émulateur (ou un téléphone branché), avec un faux Supabase local.
// Prérequis : le site construit avec NEXT_PUBLIC_SUPABASE_URL=http://localhost:54399, et l'APK
// construit avec DEEPLAN_URL=http://localhost:3107. Captures d'écran dans `captures/`.
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { demarrerFauxSupabase, PORT_SUPABASE } from "./faux-supabase.mjs";

const APP = "com.deeplan.app", PORT = 3107, BASE = `http://localhost:${PORT}`;
const RACINE = join(import.meta.dirname, "../..");
const CAPTURES = join(import.meta.dirname, "../captures");
mkdirSync(CAPTURES, { recursive: true });

let reussis = 0, echecs = 0;
const verifier = (nom, ok, detail = "") => {
  if (ok) reussis++; else echecs++;
  console.log(ok ? "  OK   " : "  ECHEC", nom, ok ? "" : detail);
};
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const adb = (...a) => execFileSync("adb", a, { encoding: "utf8", maxBuffer: 5e7 });
const capture = (nom) => writeFileSync(join(CAPTURES, `${nom}.png`), execFileSync("adb", ["exec-out", "screencap", "-p"], { maxBuffer: 5e7 }));
async function attendre(nom, test, ms = 30000) {
  const fin = Date.now() + ms;
  let dernier;
  while (Date.now() < fin) {
    try { dernier = await test(); if (dernier) return dernier; } catch (e) { dernier = e.message; }
    await pause(400);
  }
  throw new Error(`${nom} : délai dépassé (${JSON.stringify(dernier)})`);
}
const premierPlan = () => adb("shell", "dumpsys", "activity", "activities").match(/(?:topResumedActivity|mResumedActivity)[^\n]*/)?.[0] ?? "";

/** Exécute du JavaScript dans la page de l'app (protocole de débogage de la WebView). */
async function dansPage(expression) {
  // La WebView de l'app, et pas celle d'une autre app du téléphone : son nom porte le numéro du processus.
  const pid = adb("shell", "pidof", APP).trim().split(/\s+/)[0];
  if (!pid) throw new Error("app non lancée");
  const socket = `webview_devtools_remote_${pid}`;
  if (!adb("shell", "cat", "/proc/net/unix").includes(`@${socket}`)) throw new Error("WebView introuvable");
  adb("forward", "tcp:9333", `localabstract:${socket}`);
  const pages = await (await fetch("http://localhost:9333/json")).json();
  const page = pages.find((p) => p.type === "page" && p.webSocketDebuggerUrl);
  if (!page) throw new Error("page pas encore prête");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  try {
    await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = () => ko(new Error("débogage")); });
    const reponse = new Promise((ok, ko) => { ws.onmessage = (m) => ok(JSON.parse(m.data)); setTimeout(() => ko(new Error("sans réponse")), 5000); });
    ws.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression, awaitPromise: true, returnByValue: true, userGesture: true } }));
    const { result } = await reponse;
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? "erreur JS");
    return result.result.value;
  } finally { ws.close(); }
}
const texteVisible = (t) => dansPage(`document.body.innerText.includes(${JSON.stringify(t)})`);
const cliquer = (t) => dansPage(`(() => { const b = [...document.querySelectorAll("button, a")].find((e) => e.innerText.trim().startsWith(${JSON.stringify(t)})); b?.click(); return !!b; })()`);
const lancer = () => adb("shell", "am", "start", "-W", "-n", `${APP}/.MainActivity`);
/** Comme un utilisateur : retour à l'accueil du téléphone, puis fermeture de l'app. */
async function fermer() {
  adb("shell", "input", "keyevent", "KEYCODE_HOME");
  await pause(1500);
  adb("shell", "am", "force-stop", APP);
}

// Les adresses « localhost » du téléphone mènent à cette machine : couper ce lien, c'est couper le réseau.
const brancher = () => [PORT, PORT_SUPABASE].forEach((p) => adb("reverse", `tcp:${p}`, `tcp:${p}`));
const couper = () => adb("reverse", "--remove-all");

const supabase = demarrerFauxSupabase();
const site = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { cwd: RACINE, stdio: "ignore" });
try {
  await attendre("site", async () => (await fetch(`${BASE}/manifest.json`)).ok);
  adb("install", "-r", process.env.APK);
  // Chrome sans son écran d'accueil, pour voir la page de connexion demandée par l'app.
  adb("shell", "echo 'chrome --disable-fre --no-first-run --no-default-browser-check' > /data/local/tmp/chrome-command-line");
  adb("shell", "am", "set-debug-app", "--persistent", "com.android.chrome");

  console.log("\n# Premier lancement sans réseau");
  couper(); lancer();
  await attendre("page locale", () => texteVisible("Connexion impossible"));
  verifier("page locale « Connexion impossible »", true);
  capture("1-sans-reseau");
  brancher();
  await cliquer("Réessayer");
  await attendre("site chargé", () => dansPage(`location.origin === ${JSON.stringify(BASE)}`));
  verifier("« Réessayer » ouvre le site", true);

  console.log("\n# Connexion Google");
  await dansPage(`location.href = "/login"`);
  await attendre("bouton Google", () => texteVisible("Continuer avec Google"));
  verifier("pont de l'app présent", await dansPage("window.Capacitor.isNativePlatform() && !!window.Capacitor.Plugins.Browser"));
  await pause(1000); capture("2-connexion");
  const barres = adb("shell", "dumpsys", "window").match(/mSystemBarsAppearance=[^\n]*|apr=[^\n]*LIGHT_STATUS[^\n]*/)?.[0] ?? "";
  verifier("heure et batterie en foncé sur fond clair", /LIGHT_STATUS/.test(adb("shell", "dumpsys", "window", "displays") + barres));
  await cliquer("Continuer avec Google");
  await attendre("navigateur ouvert", () => !premierPlan().includes(`${APP}/`));
  verifier("la connexion s'ouvre hors de l'app", true, premierPlan());
  // Le navigateur de l'émulateur affiche d'abord ses écrans d'accueil : on demande la page à sa place.
  const url = await attendre("demande", async () => supabase.etat.dernierCode, 25000).catch(() => null);
  if (url) verifier("adresse de retour : l'app", supabase.connexions.get(url).retour === "com.deeplan.app://auth/callback");
  else console.log("  (navigateur de l'émulateur resté sur son écran d'accueil)");
  supabase.etat.dernierCode ??= "essai";
  if (!supabase.connexions.has(supabase.etat.dernierCode)) {
    // Même défi PKCE que l'app : lu dans le témoin qu'elle a posé.
    const { createHash } = await import("node:crypto");
    const temoin = await dansPage(`decodeURIComponent(document.cookie.split("; ").find((c) => c.includes("code-verifier"))?.split("=").slice(1).join("=") ?? "")`);
    const brut = temoin.startsWith("base64-") ? Buffer.from(temoin.slice(7), "base64url").toString() : temoin;
    const verificateur = brut.replace(/^"|"$/g, "").split("/")[0];
    supabase.connexions.set("essai", { defi: createHash("sha256").update(verificateur).digest("base64url") });
  }
  adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-c", "android.intent.category.BROWSABLE", "-d", `com.deeplan.app://auth/callback?code=${supabase.etat.dernierCode}`);
  await attendre("calendrier", () => dansPage(`location.pathname === "/star/calendrier" && document.body.innerText.includes("Porte")`));
  // Le navigateur se referme en une animation : laisser au téléphone le temps de remettre l'app devant.
  const devant = await attendre("app devant", () => premierPlan().includes(`${APP}/`), 10000).catch(() => false);
  verifier("retour dans l'app, connecté", devant, premierPlan());
  await pause(1500); capture("3-calendrier");
  const marges = await dansPage(`JSON.stringify({ largeur: innerWidth, hauteur: innerHeight, debord: document.documentElement.scrollWidth - innerWidth })`);
  verifier("pas de débordement", JSON.parse(marges).debord <= 1, marges);

  console.log("\n# Partage d'une invitation");
  await dansPage(`[...document.querySelectorAll("button")].find((b) => /^20\\b/.test(b.innerText.trim()) && !b.disabled).click()`);
  await pause(600);
  if (await texteVisible("Donner mon shift")) {
    await cliquer("Donner mon shift");
    await attendre("partage", () => /chooser|resolver|intentresolver/i.test(premierPlan()));
    verifier("le partage du téléphone s'ouvre", true);
    await pause(1500); capture("4-partage");
    adb("shell", "input", "keyevent", "KEYCODE_BACK");
    await attendre("retour", () => premierPlan().includes(`${APP}/`));
    await pause(800);
    verifier("partage fermé : pas de message d'erreur", !(await texteVisible("impossible")));
  } else console.log("  (le 20 du mois est passé : don de shift non proposé)");

  console.log("\n# Bouton retour");
  await dansPage(`location.href = "/star/notifications"`);
  await attendre("notifications", () => dansPage(`location.pathname === "/star/notifications"`));
  await pause(1500);
  adb("shell", "input", "keyevent", "KEYCODE_BACK");
  await attendre("page précédente", () => dansPage(`location.pathname === "/star/calendrier"`));
  verifier("revient à la page précédente", premierPlan().includes(`${APP}/`));

  console.log("\n# Hors ligne");
  await attendre("copie prête", () => dansPage(`(async () => !!localStorage.getItem("deeplan.copie-hors-ligne.star") && !!(await caches.match("/hors-ligne")))()`));
  await fermer(); couper(); lancer();
  await attendre("calendrier hors ligne", () => dansPage(`document.body.innerText.includes("Hors ligne") && document.body.innerText.includes("Porte")`));
  verifier("calendrier affiché au lancement", true);
  await pause(800); capture("5-hors-ligne");
  brancher();
  await attendre("reconnexion", () => dansPage(`location.pathname !== "/hors-ligne"`), 40000);
  verifier("reconnexion automatique", true);

  console.log("\n# Session et sortie");
  await fermer(); lancer();
  await attendre("app relancée", () => dansPage(`location.origin === ${JSON.stringify(BASE)} && document.readyState === "complete"`));
  await dansPage(`location.href = "/star/calendrier"`);
  await attendre("toujours connecté", () => dansPage(`location.pathname === "/star/calendrier" && document.body.innerText.includes("Porte")`));
  verifier("toujours connecté après fermeture", true);
  await fermer(); lancer(); await attendre("accueil", () => dansPage(`document.readyState === "complete"`)); await pause(2000);
  adb("shell", "input", "keyevent", "KEYCODE_BACK");
  await attendre("arrière-plan", () => !premierPlan().includes(`${APP}/`), 8000);
  verifier("retour sur la première page : quitte l'app", true);
} catch (e) {
  echecs++;
  console.log("  ECHEC", e.message);
  try { capture("echec"); console.log("premier plan :", premierPlan()); console.log("page :", await dansPage(`location.href + "\\n" + document.body.innerText.slice(0, 400)`)); } catch { /* app fermée */ }
  try { console.log(adb("logcat", "-d", "-t", "3000").split("\n").filter((l) => /Capacitor|AndroidRuntime|chromium/.test(l)).slice(-60).join("\n")); } catch { /* sans journal */ }
} finally {
  site.kill("SIGKILL");
  supabase.arreter();
}
console.log(`\n${reussis} OK, ${echecs} échec(s)`);
process.exit(echecs ? 1 : 0);

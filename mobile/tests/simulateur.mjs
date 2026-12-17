// Essai de l'app iOS sur un simulateur d'iPhone, avec un faux Supabase local (voir ios.yml).
// Maestro touche l'écran comme un utilisateur. Couper le réseau, c'est arrêter le site.
// Prérequis : site construit avec NEXT_PUBLIC_SUPABASE_URL=http://localhost:54399, simulateur démarré,
// app installée avec DEEPLAN_URL=http://localhost:3107. Captures dans `captures/`.
import { execFileSync, spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { demarrerFauxSupabase } from "./faux-supabase.mjs";

const APP = "com.deeplan.app", PORT = 3107, BASE = `http://localhost:${PORT}`;
const RACINE = join(import.meta.dirname, "../..");
const CAPTURES = join(import.meta.dirname, "../captures");
mkdirSync(CAPTURES, { recursive: true });
const simctl = (...a) => execFileSync("xcrun", ["simctl", ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const capture = (nom) => simctl("io", "booted", "screenshot", join(CAPTURES, `ios-${nom}.png`));

let site = null;
async function brancher() {
  site = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { cwd: RACINE, stdio: "ignore" });
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(`${BASE}/manifest.json`)).ok) return; } catch { /* pas encore prêt */ }
    await pause(300);
  }
  throw new Error("le site ne démarre pas");
}
async function couper() {
  const fini = new Promise((r) => site.once("exit", r));
  site.kill("SIGKILL");
  await fini;
}

let reussis = 0, echecs = 0;
/** Suite d'actions Maestro : réussie si toutes passent. */
async function essai(nom, actions, image) {
  const fichier = join(tmpdir(), "flux.yaml");
  writeFileSync(fichier, `appId: ${APP}\n---\n${actions.map((a) => `- ${JSON.stringify(a)}`).join("\n")}\n`);
  let ok = true, sortie = "";
  try { execFileSync("maestro", ["test", fichier], { encoding: "utf8", timeout: 240000 }); }
  catch (e) { ok = false; sortie = `${e.stdout ?? ""}${e.stderr ?? ""}`; }
  if (ok) reussis++; else echecs++;
  console.log(ok ? "  OK   " : "  ECHEC", nom);
  if (image || !ok) { await pause(800); capture(ok ? image : `echec-${echecs}`); }
  if (!ok) {
    console.log(sortie.split("\n").slice(-25).join("\n"));
    try { console.log(execFileSync("maestro", ["hierarchy"], { encoding: "utf8", timeout: 60000 }).match(/"(?:text|accessibilityText)" ?: ?"[^"]+"/g)?.slice(0, 60).join(" | ")); } catch { /* sans détail */ }
    throw new Error(nom);
  }
}
const contient = (t) => `(?s).*${t}.*`;
const voir = (t, ms = 30000) => ({ extendedWaitUntil: { visible: contient(t), timeout: ms } });
const toucher = (t) => ({ tapOn: { text: contient(t), retryTapIfNoChange: false } });
const lancer = { launchApp: { appId: APP, stopApp: true } };
const fermer = async () => { await pause(1500); simctl("terminate", "booted", APP); };

const supabase = demarrerFauxSupabase();
try {
  await essai("premier lancement sans réseau : page locale", [lancer, voir("Connexion impossible", 60000)], "1-sans-reseau");
  await brancher();
  // L'app se reconnecte aussi toute seule : le bouton « Réessayer » a pu disparaître.
  await essai("réseau revenu : l'app ouvre le site", [voir("Se connecter", 60000)], "2-accueil");
  await essai("page de connexion", [toucher("Se connecter"), voir("Continuer avec Google")], "2-connexion");
  await essai("la connexion Google s'ouvre", [toucher("Continuer avec Google"), voir("Accepter")], "3-google");
  if (supabase.connexions.get(supabase.etat.dernierCode)?.retour !== "com.deeplan.app://auth/callback") throw new Error("adresse de retour");
  await essai("retour dans l'app, connecté", [toucher("Accepter"),
    { runFlow: { when: { visible: "Ouvrir|Open" }, commands: [{ tapOn: "Ouvrir|Open" }] } }, voir("Porte")], "4-calendrier");
  await essai("le partage du téléphone s'ouvre", [toucher("Porte"), voir("Donner mon shift"), toucher("Donner mon shift"), voir("Copy|Copier")], "5-partage");
  await fermer();
  await essai("toujours connecté après fermeture", [lancer, voir("Porte")], "6-relance");
  await pause(6000); // préparation du mode hors ligne
  await fermer();
  await couper();
  await essai("sans réseau : calendrier au lancement", [lancer, voir("Hors ligne"), voir("Porte")], "7-hors-ligne");
  await brancher();
  await essai("reconnexion automatique", [{ extendedWaitUntil: { notVisible: contient("Hors ligne"), timeout: 45000 } }, voir("Porte")]);
  await essai("glisser depuis le bord : page précédente", [toucher("Notifs"), { extendedWaitUntil: { notVisible: contient("Porte"), timeout: 20000 } },
    { swipe: { start: "1%, 50%", end: "90%, 50%" } }, voir("Porte")]);
} catch (e) {
  if (!echecs) echecs++;
  console.log("arrêt :", e.message);
} finally {
  site?.kill("SIGKILL");
  supabase.arreter();
}
console.log(`\n${reussis} OK, ${echecs} échec(s)`);
process.exit(echecs ? 1 : 0);

// Essai de l'app iOS sur un simulateur d'iPhone, avec un faux Supabase local (voir ios.yml).
// Maestro touche l'écran comme un utilisateur. Couper le réseau, c'est arrêter le site.
// Prérequis : site construit avec NEXT_PUBLIC_SUPABASE_URL=http://localhost:54399, simulateur démarré,
// app installée avec DEEPLAN_URL=http://localhost:3107. Captures dans `captures/`.
import { execFileSync, spawn } from "node:child_process";
import { createServer } from "node:http";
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

const contient = (t) => `(?s).*${t}.*`;
const voir = (t, ms = 30000) => ({ extendedWaitUntil: { visible: contient(t), timeout: ms } });
/** Après une relance, Maestro lit parfois mal la page : il avertit et continue, la capture fait foi. */
const lire = (t) => ({ extendedWaitUntil: { visible: contient(t), timeout: 60000, optional: true } });
const toucher = (t) => ({ tapOn: { text: contient(t), retryTapIfNoChange: false } });
/** Demande à ce script d'agir pendant le parcours : réseau, attente, étape réussie. */
const demander = (ordre) => ({ evalScript: `\${http.get("http://localhost:3108/${ordre}")}` });
const etape = (nom) => [demander(`etape/${nom}`)];
const lancer = { launchApp: { appId: APP, stopApp: true } };

const PARCOURS = [
  lancer, voir("Connexion impossible", 60000), ...etape("1-sans-reseau"),
  demander("brancher"), voir("Se connecter", 60000), ...etape("2-accueil"),
  toucher("Se connecter"), voir("Continuer avec Google"), ...etape("3-connexion"),
  toucher("Continuer avec Google"), demander("google"), ...etape("4-google"),
  // Fenêtre du système, mal lue par Maestro : toute la page d'essai est un lien, on touche au même endroit.
  { repeat: { times: 4, while: { notVisible: contient("Porte") }, commands: [{ tapOn: { point: "50%,75%" } }, demander("attendre")] } },
  voir("Porte"), ...etape("5-calendrier"),
  toucher("Porte"), voir("Donner mon shift"), toucher("Donner mon shift"),
  // La fenêtre de partage appartient au système et reste invisible pour Maestro : vérifier la capture.
  demander("attendre"), ...etape("6-partage-a-verifier"), "stopApp", lancer, voir("Porte"), ...etape("7-toujours-connecte"),
  demander("attendre"), "stopApp", lancer, lire("Porte"), ...etape("7-toujours-connecte"),
  demander("attendre"), "stopApp", demander("couper"),
  lancer, lire("Hors ligne"), lire("Porte"), ...etape("8-hors-ligne"),
  demander("brancher"), ...Array(5).fill(demander("attendre")), lire("Notifs"), ...etape("9-reconnexion"),
  { tapOn: { point: "90%,95%" } }, demander("attendre"), ...etape("10-notifications"),
  { swipe: { start: "1%, 50%", end: "90%, 50%" } }, demander("attendre"), lire("Porte"), ...etape("11-glisser-retour"),
];
const ATTENDUES = PARCOURS.filter((a) => a.evalScript?.includes("/etape/")).length;

const supabase = demarrerFauxSupabase();
let reussies = 0;
const commandes = createServer(async (req, res) => {
  const [, ordre, nom] = req.url.split("/");
  try {
    if (ordre === "brancher") await brancher();
    if (ordre === "couper") await couper();
    if (ordre === "attendre") await pause(6000);
    if (ordre === "google") { // la page de connexion a été demandée, puis le temps de s'afficher
      for (let i = 0; i < 100 && !supabase.etat.dernierCode; i++) await pause(300);
      await pause(4000);
    }
    if (ordre === "etape") { capture(nom); reussies++; console.log("  OK   ", nom); }
  } catch (e) { console.log("  ERREUR", ordre, e.message); }
  res.end("ok");
}).listen(3108);

const fichier = join(tmpdir(), "parcours.yaml");
writeFileSync(fichier, `appId: ${APP}\n---\n${PARCOURS.map((a) => `- ${JSON.stringify(a)}`).join("\n")}\n`);
const sortie = [];
const code = await new Promise((fin) => {
  const m = spawn("maestro", ["test", fichier], { cwd: CAPTURES, env: { ...process.env, MAESTRO_DRIVER_STARTUP_TIMEOUT: "600000" } });
  for (const flux of [m.stdout, m.stderr]) flux.on("data", (d) => sortie.push(d));
  m.on("exit", fin);
});
const texte = Buffer.concat(sortie).toString();
for (const l of texte.split("\n").filter((l) => l.includes("WARNED"))) console.log("  A VERIFIER SUR CAPTURE", l.trim());
if (code) {
  capture("echec");
  console.log("  ECHEC après l'étape", reussies);
  console.log(texte.split("\n").slice(-60).join("\n"));
}
const retour = supabase.connexions.get(supabase.etat.dernierCode)?.retour;
const retourOk = retour === "com.deeplan.app://auth/callback";
console.log(retourOk ? "  OK   " : "  ECHEC", "adresse de retour de la connexion", retourOk ? "" : retour);
site?.kill("SIGKILL");
supabase.arreter();
commandes.close();
console.log(`\n${reussies}/${ATTENDUES} étapes`);
process.exit(!code && retourOk && reussies === ATTENDUES ? 0 : 1);

// DeEplan — application de bureau (Electron).
// Charge l'app web déployée ; ne duplique aucun code applicatif.
// Finitions : écran hors connexion, mises à jour automatiques, notifications du
// système, une seule fenêtre, taille et position mémorisées.
const { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme, Notification, screen, shell } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { autoUpdater } = require("electron-updater");

const APP_URL = process.env.DEEPLAN_URL || "https://deeplan.ca";
const APP_ORIGIN = new URL(APP_URL).origin;
const HOTES_AUTORISES = [
  new URL(APP_ORIGIN).host,
  "accounts.google.com",
  "wjsvygzatbguwzzzvopv.supabase.co",
];
const FICHIER_FENETRE = () => path.join(app.getPath("userData"), "fenetre.json");
const SIX_HEURES = 6 * 60 * 60 * 1000;

/** @type {BrowserWindow | null} */
let fenetre = null;
/** Vrai dès que l'app se ferme : ne plus rouvrir de fenêtre. */
let enFermeture = false;

/**
 * User-agent d'un Chrome ordinaire, de la même version que le moteur d'Electron :
 * Google refuse la connexion dans une fenêtre qui se déclare « Electron »
 * (« disallowed_useragent »). Calculé, donc toujours à jour.
 */
function userAgentChrome() {
  const plateforme =
    process.platform === "win32"
      ? "Windows NT 10.0; Win64; x64"
      : process.platform === "darwin"
        ? "Macintosh; Intel Mac OS X 10_15_7"
        : "X11; Linux x86_64";
  const majeure = process.versions.chrome.split(".")[0];
  return `Mozilla/5.0 (${plateforme}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${majeure}.0.0.0 Safari/537.36`;
}

function montrerFenetre() {
  // Relance alors que la fenêtre a été fermée (processus encore vivant) : en rouvrir une.
  if (!fenetre || fenetre.isDestroyed()) {
    if (app.isReady() && !enFermeture) creerFenetre();
    return;
  }
  if (fenetre.isMinimized()) fenetre.restore();
  fenetre.show();
  fenetre.focus();
}

/** Taille et position de la dernière session, si elles tiennent encore sur un écran. */
function lireEtatFenetre() {
  try {
    const e = JSON.parse(fs.readFileSync(FICHIER_FENETRE(), "utf8"));
    if (typeof e.width !== "number" || typeof e.height !== "number") return {};
    // Jamais plus grande que le plus grand écran actuel (passage d'un grand écran à un portable).
    const zones = screen.getAllDisplays().map((d) => d.workArea);
    e.width = Math.min(e.width, Math.max(...zones.map((z) => z.width)));
    e.height = Math.min(e.height, Math.max(...zones.map((z) => z.height)));
    const visible =
      typeof e.x === "number" &&
      typeof e.y === "number" &&
      screen.getAllDisplays().some(({ workArea: z }) =>
        e.x + 100 > z.x && e.x < z.x + z.width - 100 && e.y >= z.y - 20 && e.y < z.y + z.height - 100,
      );
    return visible
      ? { width: e.width, height: e.height, x: e.x, y: e.y, maximise: e.maximise === true }
      : { width: e.width, height: e.height, maximise: e.maximise === true };
  } catch {
    return {};
  }
}

function enregistrerEtatFenetre() {
  if (!fenetre) return;
  try {
    const b = fenetre.getNormalBounds();
    fs.writeFileSync(FICHIER_FENETRE(), JSON.stringify({ ...b, maximise: fenetre.isMaximized() }));
  } catch {
    // Sans conséquence : la fenêtre reprendra sa taille par défaut.
  }
}

function creerFenetre() {
  const etat = lireEtatFenetre();
  fenetre = new BrowserWindow({
    width: etat.width ?? 1280,
    height: etat.height ?? 820,
    ...(etat.x !== undefined ? { x: etat.x, y: etat.y } : {}),
    minWidth: 940,
    minHeight: 600,
    title: "DeEplan",
    // Fond avant l'affichage de la page : sombre si l'ordinateur est en mode sombre (pas de flash blanc).
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#0e0e10" : "#f5f5f7",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
      preload: path.join(__dirname, "preload.js"),
    },
  });
  if (etat.maximise) fenetre.maximize();
  fenetre.once("ready-to-show", () => fenetre?.show());
  // Filet de sécurité : si la page tarde (réseau lent au premier lancement), montrer quand même
  // la fenêtre plutôt que de laisser l'app tourner invisible.
  const filet = setTimeout(() => {
    if (fenetre && !fenetre.isDestroyed() && !fenetre.isVisible()) fenetre.show();
  }, 5000);
  fenetre.once("show", () => clearTimeout(filet));
  fenetre.on("close", enregistrerEtatFenetre);
  fenetre.on("closed", () => {
    fenetre = null;
  });

  const wc = fenetre.webContents;
  wc.setUserAgent(userAgentChrome());
  fenetre.loadURL(APP_URL);

  // Pas de réseau (ou site injoignable) : écran « Pas de connexion » local, qui
  // recharge la page voulue dès que la connexion revient.
  wc.on("did-fail-load", (_e, code, _desc, url, principal) => {
    if (!principal || code === -3) return; // -3 : navigation interrompue, pas une panne
    const cible = typeof url === "string" && url.startsWith(APP_ORIGIN) ? url : APP_URL;
    fenetre?.loadFile(path.join(__dirname, "hors-ligne.html"), { query: { cible } });
  });

  // Liens hors du domaine de l'app → navigateur du système.
  wc.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(APP_ORIGIN)) return { action: "allow" };
    if (/^https?:|^mailto:/.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });

  // Navigation dans la fenêtre : seulement l'app, Google et Supabase (connexion).
  wc.on("will-navigate", (event, url) => {
    let hote = "";
    try {
      hote = new URL(url).host;
    } catch {
      // adresse illisible : refusée ci-dessous
    }
    if (!HOTES_AUTORISES.some((h) => hote === h || hote.endsWith("." + h))) {
      event.preventDefault();
      if (/^https?:|^mailto:/.test(url)) shell.openExternal(url);
    }
  });
}

/** Notifications du système, demandées par le site (temps réel) quand la fenêtre n'est pas au premier plan. */
const notificationsActives = new Set();
ipcMain.on("deeplan:notifier", (event, n) => {
  if (event.senderFrame?.origin !== APP_ORIGIN) return;
  if (!n || typeof n.corps !== "string" || !n.corps.trim()) return;
  if (fenetre?.isFocused() || !Notification.isSupported()) return;
  const lien = typeof n.lien === "string" && /^\/[^/\\]/.test(n.lien) ? n.lien : null;
  const notif = new Notification({ title: "DeEplan", body: n.corps.slice(0, 300) });
  notificationsActives.add(notif);
  const oublier = () => notificationsActives.delete(notif);
  notif.on("click", () => {
    oublier();
    montrerFenetre();
    if (lien) fenetre?.loadURL(APP_ORIGIN + lien);
  });
  notif.on("close", oublier);
  notif.show();
});

/**
 * Mises à jour depuis les versions publiées sur GitHub : vérification au démarrage
 * puis toutes les 6 heures, téléchargement en arrière-plan, installation au
 * redémarrage. Pas sur macOS tant que l'app n'est pas signée (exigence d'Apple),
 * ni pour un AppImage lancé hors de son fichier (développement).
 */
function configurerMisesAJour() {
  if (!app.isPackaged || process.platform === "darwin") return;
  if (process.platform === "linux" && !process.env.APPIMAGE) return;
  autoUpdater.logger = null; // une seule ligne par erreur, écrite ci-dessous
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on("error", (e) => console.error("[DeEplan] mise à jour :", e?.message ?? e));
  autoUpdater.on("update-downloaded", async (info) => {
    const options = {
      type: "info",
      buttons: ["Redémarrer maintenant", "Plus tard"],
      defaultId: 0,
      cancelId: 1,
      title: "Mise à jour de DeEplan",
      message: `La version ${info.version} de DeEplan est prête.`,
      detail: "Redémarrez pour l'installer. Sinon, elle s'installera à la prochaine fermeture de l'application.",
    };
    const { response } = fenetre
      ? await dialog.showMessageBox(fenetre, options)
      : await dialog.showMessageBox(options);
    if (response === 0) autoUpdater.quitAndInstall();
  });
  // L'erreur est déjà écrite par l'événement « error » ; rien à refaire ici.
  const verifier = () => autoUpdater.checkForUpdates().catch(() => {});
  verifier();
  setInterval(verifier, SIX_HEURES);
}

// Une seule instance : relancer l'app ramène la fenêtre déjà ouverte.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", montrerFenetre);

  app.whenReady().then(() => {
    if (process.platform === "win32") app.setAppUserModelId("com.deeplan.desktop");
    // Pour toutes les fenêtres et requêtes, y compris celles de la connexion Google.
    app.userAgentFallback = userAgentChrome();

    // Menu minimal (Édition pour le copier/coller, Affichage pour le zoom).
    const template = [
      ...(process.platform === "darwin" ? [{ role: "appMenu" }] : []),
      { role: "editMenu" },
      { role: "viewMenu" },
      { role: "windowMenu" },
    ];
    Menu.setApplicationMenu(Menu.buildFromTemplate(template));

    creerFenetre();
    configurerMisesAJour();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) creerFenetre();
    });
  });

  // Windows (V3, 2026-12-11) : relancée juste après sa fermeture, l'app ne s'ouvrait pas. Le
  // processus précédent, encore en train de se fermer, gardait le verrou « une seule instance » :
  // la relance lui passait la main puis se fermait, sans fenêtre. On rend le verrou dès le début
  // de la fermeture, pour que la relance démarre normalement.
  app.on("before-quit", () => {
    enFermeture = true;
    app.releaseSingleInstanceLock();
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      enFermeture = true;
      app.releaseSingleInstanceLock();
      app.quit();
    }
  });
}

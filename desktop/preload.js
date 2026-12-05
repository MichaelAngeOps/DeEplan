// DeEplan — pont minimal entre le site et l'app de bureau.
// N'expose qu'une fonction : afficher une notification du système. Le processus
// principal vérifie que l'appel vient bien du site DeEplan et valide le contenu.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("deeplanBureau", {
  /** @param {{ corps: string, lien?: string | null }} n */
  notifier: (n) => ipcRenderer.send("deeplan:notifier", n),
});

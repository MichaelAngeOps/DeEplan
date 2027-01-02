// Partagé client. Pont avec les applications Android et iOS (Capacitor, dossier mobile/). L'app affiche
// le site et y ajoute `window.Capacitor` ; dans un navigateur ou sur ordinateur, ce pont n'existe pas.

interface PontMobile {
  isNativePlatform(): boolean;
  Plugins: {
    App: {
      addListener(
        evenement: "appUrlOpen",
        action: (e: { url: string }) => void,
      ): unknown;
      addListener(
        evenement: "backButton",
        action: (e: { canGoBack: boolean }) => void,
      ): unknown;
      minimizeApp(): Promise<void>;
    };
    Browser: { open(o: { url: string }): Promise<void>; close(): Promise<void> };
    /** Inclus dans Capacitor : couleur de l'heure et de la batterie en haut de l'écran. */
    SystemBars?: { setStyle(o: { style: "LIGHT" | "DARK" }): Promise<void> };
    Share: {
      share(o: {
        title?: string;
        text?: string;
        url?: string;
        files?: string[];
      }): Promise<unknown>;
    };
    Filesystem: {
      writeFile(o: {
        path: string;
        data: string;
        directory: "CACHE";
      }): Promise<{ uri: string }>;
    };
  };
}

declare global {
  interface Window {
    Capacitor?: PontMobile;
  }
}

/** Le pont si la page tourne dans l'app Android ou iOS, sinon `null`. */
export function pontMobile(): PontMobile | null {
  if (typeof window === "undefined") return null;
  const c = window.Capacitor;
  return c?.isNativePlatform?.() && c.Plugins?.App ? c : null;
}

/**
 * Adresse de retour de la connexion Google : elle rouvre l'app. Google refuse de s'afficher dans une
 * app (« disallowed_useragent ») ; la connexion passe donc par le navigateur du téléphone. À autoriser
 * dans Supabase, « Redirect URLs ».
 */
export const RETOUR_CONNEXION_APP = "com.deeplan.app://auth/callback";

/**
 * Page du site à ouvrir quand l'app reçoit le retour de connexion. Toute autre adresse est ignorée :
 * n'importe quelle app du téléphone peut en envoyer une.
 */
export function cheminRetourConnexion(url: string): string | null {
  // Découpé à la main : avant Chrome 130, `new URL` lit mal une adresse qui n'est pas en http(s).
  const [adresse, parametres = ""] = url.split("#")[0].split("?", 2);
  if (adresse !== RETOUR_CONNEXION_APP) return null;
  const code = new URLSearchParams(parametres).get("code");
  // Sans code (connexion refusée) : /auth/callback affiche l'erreur sur la page de connexion.
  return code ? `/auth/callback?code=${encodeURIComponent(code)}` : "/auth/callback";
}

/** Vrai si l'utilisateur a simplement fermé la fenêtre de partage (navigateur ou app). */
export function partageAnnule(erreur: unknown): boolean {
  const e = erreur as { name?: string; message?: string } | null;
  return e?.name === "AbortError" || /cancel/i.test(e?.message ?? "");
}

function enBase64(fichier: Blob): Promise<string> {
  return new Promise((resoudre, rejeter) => {
    const lecteur = new FileReader();
    lecteur.onload = () => resoudre(String(lecteur.result).split(",")[1] ?? "");
    lecteur.onerror = () => rejeter(lecteur.error);
    lecteur.readAsDataURL(fichier);
  });
}

/** Dans l'app : ouvre le partage du téléphone avec un fichier (envoyer, enregistrer, imprimer…). */
export async function partagerFichierApp(
  pont: PontMobile,
  fichier: File,
  titre: string,
): Promise<void> {
  const { uri } = await pont.Plugins.Filesystem.writeFile({
    path: fichier.name,
    data: await enBase64(fichier),
    directory: "CACHE",
  });
  await pont.Plugins.Share.share({ title: titre, files: [uri] });
}

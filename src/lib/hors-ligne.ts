// Partagé client + serveur (aucune dépendance serveur).
// Consultation hors ligne : copie en lecture seule du calendrier et des disponibilités du star,
// gardée sur son appareil (localStorage) et relue par la page `/hors-ligne`.
import type { ShiftsStarMap } from "@/lib/data/calendrier-star";
import type { DisposMap } from "@/lib/data/disponibilites";

export const CHEMIN_HORS_LIGNE = "/hors-ligne";
export const CHEMIN_COPIE = "/star/copie-hors-ligne";

const CLE = "deeplan.copie-hors-ligne";
const EVENEMENT = "deeplan:copie-hors-ligne";
/** À augmenter si la forme de la copie change : une ancienne copie est alors ignorée. */
const VERSION = 1;

export interface Mois {
  annee: number;
  mois: number;
}

export interface CopieHorsLigne {
  version: number;
  /** Instant de la copie (ISO). */
  enregistreLe: string;
  /** Mois couverts par `shifts`. */
  moisCalendrier: Mois[];
  shifts: ShiftsStarMap;
  /** Mois couverts par `dispos`. */
  moisDispos: Mois[];
  dispos: DisposMap;
}

export function creerCopie(
  donnees: Omit<CopieHorsLigne, "version" | "enregistreLe">,
  maintenant: Date = new Date(),
): CopieHorsLigne {
  return {
    version: VERSION,
    enregistreLe: maintenant.toISOString(),
    ...donnees,
  };
}

const estObjet = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Relit une copie ; `null` si elle est absente, abîmée ou d'une autre version. */
export function lireCopie(brut: string | null): CopieHorsLigne | null {
  if (!brut) return null;
  try {
    const c: unknown = JSON.parse(brut);
    if (
      !estObjet(c) ||
      c.version !== VERSION ||
      typeof c.enregistreLe !== "string" ||
      Number.isNaN(Date.parse(c.enregistreLe)) ||
      !Array.isArray(c.moisCalendrier) ||
      c.moisCalendrier.length === 0 ||
      !Array.isArray(c.moisDispos) ||
      c.moisDispos.length === 0 ||
      !estObjet(c.shifts) ||
      !estObjet(c.dispos)
    )
      return null;
    return c as unknown as CopieHorsLigne;
  } catch {
    return null;
  }
}

/** Chemin interne à rouvrir au retour du réseau ; tout autre lien est remplacé par l'accueil. */
export function cibleSure(cible: string | null, origine: string): string {
  if (!cible) return "/";
  try {
    const url = new URL(cible, origine);
    if (url.origin !== origine || url.pathname === CHEMIN_HORS_LIGNE) return "/";
    return url.pathname + url.search;
  } catch {
    return "/";
  }
}

// --------------------------------------------------------------------------
// Navigateur uniquement. Le stockage peut être refusé (navigation privée) : jamais bloquant.
// --------------------------------------------------------------------------

export function lireCopieBrute(): string | null {
  try {
    return localStorage.getItem(CLE);
  } catch {
    return null;
  }
}

export function enregistrerCopie(copie: CopieHorsLigne): void {
  try {
    localStorage.setItem(CLE, JSON.stringify(copie));
  } catch {
    // Stockage plein ou refusé : pas de consultation hors ligne sur cet appareil.
  }
}

/** Efface la copie (déconnexion, suppression du compte). */
export function effacerCopie(): void {
  try {
    localStorage.removeItem(CLE);
  } catch {
    // Stockage refusé : il n'y a pas de copie.
  }
}

/** Demande une nouvelle copie, après une modification ou une notification. */
export function demanderCopie(): void {
  window.dispatchEvent(new Event(EVENEMENT));
}

export function surDemandeDeCopie(action: () => void): () => void {
  window.addEventListener(EVENEMENT, action);
  return () => window.removeEventListener(EVENEMENT, action);
}

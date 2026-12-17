// Partagé client + serveur (aucune dépendance serveur).
// Consultation hors ligne, en lecture seule : le star retrouve son calendrier, le responsable les
// stars de service du jour. La copie est gardée sur l'appareil (localStorage) et relue par la page
// `/hors-ligne`.
import type { ShiftsStarMap } from "@/lib/data/calendrier-star";
import type { StarDeService } from "@/lib/data/dashboard";

export const CHEMIN_HORS_LIGNE = "/hors-ligne";

export type EspaceCopie = "star" | "responsable";
const ESPACES: readonly EspaceCopie[] = ["star", "responsable"];

const cle = (espace: EspaceCopie) => `deeplan.copie-hors-ligne.${espace}`;
/** Clé de la première version (star seul, avec les disponibilités) : à effacer partout. */
const ANCIENNE_CLE = "deeplan.copie-hors-ligne";
const EVENEMENT = "deeplan:copie-hors-ligne";
/** À augmenter si la forme de la copie change : une ancienne copie est alors ignorée. */
const VERSION = 2;

export type DonneesCopie =
  | {
      espace: "star";
      /** Mois couverts par `shifts`. */
      mois: { annee: number; mois: number }[];
      shifts: ShiftsStarMap;
    }
  | {
      espace: "responsable";
      /** Stars de service par jour (ISO). */
      jours: Record<string, StarDeService[]>;
    };

export type CopieHorsLigne = DonneesCopie & {
  version: number;
  /** Instant de la copie (ISO) : départage les deux espaces d'un compte qui les cumule. */
  enregistreLe: string;
};
export type CopieDe<E extends EspaceCopie> = Extract<CopieHorsLigne, { espace: E }>;

export function creerCopie(
  donnees: DonneesCopie,
  maintenant: Date = new Date(),
): CopieHorsLigne {
  return { version: VERSION, enregistreLe: maintenant.toISOString(), ...donnees };
}

const estObjet = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Relit une copie ; `null` si elle est absente, abîmée, d'un autre espace ou d'une autre version. */
export function lireCopie<E extends EspaceCopie>(
  brut: string | null,
  espace: E,
): CopieDe<E> | null {
  if (!brut) return null;
  try {
    const c: unknown = JSON.parse(brut);
    if (
      !estObjet(c) ||
      c.version !== VERSION ||
      c.espace !== espace ||
      typeof c.enregistreLe !== "string" ||
      Number.isNaN(Date.parse(c.enregistreLe))
    )
      return null;
    const complete =
      espace === "star"
        ? Array.isArray(c.mois) && c.mois.length > 0 && estObjet(c.shifts)
        : estObjet(c.jours);
    return complete ? (c as unknown as CopieDe<E>) : null;
  } catch {
    return null;
  }
}

/**
 * Espace à montrer hors ligne : celui de la page demandée s'il a une copie, sinon le dernier
 * utilisé. `null` s'il n'y a aucune copie.
 */
export function espaceAAfficher(
  cible: string,
  copies: { star: CopieHorsLigne | null; responsable: CopieHorsLigne | null },
): EspaceCopie | null {
  const demande = ESPACES.find((e) => cible.startsWith(`/${e}/`));
  if (demande && copies[demande]) return demande;
  const { star, responsable } = copies;
  if (star && responsable)
    return star.enregistreLe > responsable.enregistreLe ? "star" : "responsable";
  return star ? "star" : responsable ? "responsable" : null;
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

export function lireCopieBrute(espace: EspaceCopie): string | null {
  try {
    return localStorage.getItem(cle(espace));
  } catch {
    return null;
  }
}

export function enregistrerCopie(copie: CopieHorsLigne): void {
  try {
    localStorage.removeItem(ANCIENNE_CLE);
    localStorage.setItem(cle(copie.espace), JSON.stringify(copie));
  } catch {
    // Stockage plein ou refusé : pas de consultation hors ligne sur cet appareil.
  }
}

/** Efface toutes les copies (déconnexion, suppression du compte). */
export function effacerCopie(): void {
  try {
    localStorage.removeItem(ANCIENNE_CLE);
    for (const e of ESPACES) localStorage.removeItem(cle(e));
  } catch {
    // Stockage refusé : il n'y a pas de copie.
  }
}

/** Demande une nouvelle copie, après une modification du planning ou une notification. */
export function demanderCopie(): void {
  window.dispatchEvent(new Event(EVENEMENT));
}

export function surDemandeDeCopie(action: () => void): () => void {
  window.addEventListener(EVENEMENT, action);
  return () => window.removeEventListener(EVENEMENT, action);
}

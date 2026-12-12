// Partagé client + serveur (aucune dépendance serveur).
// V5 — période de saisie des disponibilités, la même pour tous les départements : les
// disponibilités du mois M se saisissent du 24 du mois précédent au 5 du mois M inclus.
// La fonction SQL `dispos_periode_ouverte` applique la même règle ; un test vérifie l'accord.
import { iso, moisDecale } from "@/lib/dates";

export const JOUR_OUVERTURE = 24;
export const JOUR_FERMETURE = 5;

/** Première et dernière date (ISO) de la saisie des disponibilités du mois. */
export function periodeSaisie(
  annee: number,
  mois: number,
): { ouverture: string; fermeture: string } {
  const precedent = moisDecale(annee, mois, -1); // "AAAA-MM-01"
  return {
    ouverture: precedent.slice(0, 8) + String(JOUR_OUVERTURE),
    fermeture: iso(annee, mois, JOUR_FERMETURE),
  };
}

/** Vrai si les disponibilités de ce mois peuvent être saisies le jour `aujourdhui` (ISO). */
export function saisieOuverte(
  annee: number,
  mois: number,
  aujourdhui: string,
): boolean {
  const { ouverture, fermeture } = periodeSaisie(annee, mois);
  return aujourdhui >= ouverture && aujourdhui <= fermeture;
}

/** Mois dont la saisie est ouverte le jour `aujourdhui`, ou `null` (du 6 au 23). */
export function moisEnSaisie(
  aujourdhui: string,
): { annee: number; mois: number } | null {
  const [a, m, j] = aujourdhui.split("-").map(Number);
  if (j >= JOUR_OUVERTURE) {
    const [na, nm] = moisDecale(a, m, 1).split("-").map(Number);
    return { annee: na, mois: nm };
  }
  if (j <= JOUR_FERMETURE) return { annee: a, mois: m };
  return null;
}

/** Vrai si la date (ISO) appartient à un mois en cours de saisie. */
export function dateSaisissable(dateISO: string, aujourdhui: string): boolean {
  const [a, m] = dateISO.split("-").map(Number);
  return saisieOuverte(a, m, aujourdhui);
}

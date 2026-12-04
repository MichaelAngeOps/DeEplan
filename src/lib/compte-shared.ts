// Partagé client + serveur (aucune dépendance serveur). Suppression de compte (M3).

export const MOT_DE_CONFIRMATION = "SUPPRIMER";

/** Message affiché quand la base refuse : le compte gère un département. */
export function messageResponsable(departement?: string): string {
  const quoi = departement ? `le département « ${departement} »` : "un département";
  return `Votre compte gère ${quoi}. Contactez l'administrateur de DeEplan pour le supprimer.`;
}

/**
 * Traduit le refus de `supprimer_mon_compte()` pour un responsable (indice
 * `compte_responsable`). `null` pour toute autre erreur, à journaliser.
 */
export function messageSuppressionRefusee(erreur: {
  message?: string;
  hint?: string | null;
}): string | null {
  if (erreur.hint !== "compte_responsable") return null;
  const nom = /gere le departement (.+)\.$/.exec(erreur.message ?? "")?.[1];
  return messageResponsable(nom);
}

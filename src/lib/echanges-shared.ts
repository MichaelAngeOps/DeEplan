// Partagé client + serveur (aucune dépendance serveur). V6 — échange de shift.

/** Réponse de `accepter_echange_shift` (voir la migration `echanges_shift`). */
export type ResultatAcceptation =
  | "ok"
  | "introuvable"
  | "deja_pris"
  | "annule"
  | "expire"
  | "invalide"
  | "soi_meme"
  | "pas_star"
  | "pas_section"
  | "pas_disponible"
  | "deja_planifie";

/** État d'une invitation vue par la personne qui ouvre le lien. */
export type EtatEchange =
  "en_attente" | "accepte" | "annule" | "expire" | "invalide";

export const MESSAGE_REFUS: Record<
  Exclude<ResultatAcceptation, "ok">,
  string
> = {
  introuvable: "Cette invitation n'existe pas.",
  deja_pris: "Ce shift a déjà été pris par quelqu'un d'autre.",
  annule: "Cette invitation a été annulée.",
  expire:
    "Cette invitation a expiré : elle n'est valable que jusqu'à la veille du shift.",
  invalide:
    "Ce shift a été modifié par le responsable : l'invitation n'est plus valable.",
  soi_meme:
    "C'est votre propre shift : partagez le lien avec quelqu'un d'autre.",
  pas_star: "Seul un star validé peut prendre ce shift.",
  pas_section:
    "Vous ne pouvez pas prendre ce shift : il faut faire partie de la même section (même département, même poste).",
  pas_disponible:
    "Vous n'êtes pas indiqué disponible ce jour-là. Ajoutez cette date dans « Mes disponibilités » puis revenez sur ce lien ; si ce n'est pas possible, contactez votre responsable.",
  deja_planifie: "Vous êtes déjà planifié ce jour-là.",
};

/** Message de partage (WhatsApp, SMS…) ; le lien est ajouté par le partage lui-même. */
export function texteInvitation(jourLisible: string, poste: string): string {
  return `Je ne peux plus faire mon shift du ${jourLisible} (${poste}). Peux-tu le prendre ? Accepte ici :`;
}

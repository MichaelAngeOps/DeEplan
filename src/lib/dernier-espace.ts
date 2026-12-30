/**
 * Dernier espace ouvert (Responsable ou Star), gardé dans un cookie.
 *
 * Les applications s'ouvrent sur « / ». Sans ce souvenir, une personne connectée passait par
 * « / » → /apres-login → (/choix-role) → son espace : plusieurs allers-retours avant le premier
 * affichage. Avec lui, « / » mène droit à l'espace. Ce n'est qu'un raccourci : le layout de
 * l'espace vérifie toujours les droits et renvoie ailleurs si le rôle a changé.
 */

export const COOKIE_DERNIER_ESPACE = "deeplan_espace";

export type Espace = "responsable" | "star";

const ACCUEIL: Record<Espace, string> = {
  responsable: "/responsable/dashboard",
  star: "/star/calendrier",
};

/** Espace auquel appartient un chemin, ou null. */
export function espaceDuChemin(pathname: string): Espace | null {
  for (const espace of Object.keys(ACCUEIL) as Espace[]) {
    if (pathname === `/${espace}` || pathname.startsWith(`/${espace}/`)) return espace;
  }
  return null;
}

/** Page où envoyer une personne connectée qui ouvre « / ». */
export function destinationAccueil(valeurCookie: string | undefined): string {
  return valeurCookie === "responsable" || valeurCookie === "star"
    ? ACCUEIL[valeurCookie]
    : "/apres-login";
}

export const OPTIONS_COOKIE_DERNIER_ESPACE = {
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
  sameSite: "lax",
  httpOnly: true,
  secure: true,
} as const;

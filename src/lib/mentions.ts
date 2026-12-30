/**
 * Mentions « @Prénom Nom » dans les annonces (partagé navigateur / serveur).
 *
 * Une mention est écrite dans le texte même : `@` + le nom entouré de deux caractères invisibles
 * (isolats bidirectionnels U+2068 et U+2069). Le texte reste lisible partout, même là où rien ne
 * les met en couleur (push, anciennes copies), et l'affichage sait exactement où commence et
 * finit chaque nom, même s'il contient des espaces ou des traits d'union. Le serveur vérifie
 * chaque mention contre la liste des stars validés du département avant d'enregistrer.
 */

export const DEBUT_MENTION = "\u2068";
export const FIN_MENTION = "\u2069";

const MOTIF = /@\u2068([^\u2068\u2069\n]{1,80})\u2069/g;

/** Nombre maximal de propositions dans la liste. */
export const PROPOSITIONS_MAX = 6;

export interface StarMentionnable {
  id: string;
  nom: string;
}

export function jetonMention(nom: string): string {
  return `@${DEBUT_MENTION}${nom}${FIN_MENTION}`;
}

/** Texte sans les caractères invisibles (push, notification du bureau). */
export function sansMarques(texte: string): string {
  return texte.replace(/[\u2068\u2069]/g, "");
}

/** Noms mentionnés, dans l'ordre, sans doublon. */
export function nomsMentionnes(texte: string): string[] {
  return [...new Set([...texte.matchAll(MOTIF)].map((m) => m[1]))];
}

/** Découpe pour l'affichage : texte ordinaire et mentions (le nom, sans `@`). */
export function morceaux(texte: string): { texte: string; mention: boolean }[] {
  const sortie: { texte: string; mention: boolean }[] = [];
  let i = 0;
  for (const m of texte.matchAll(MOTIF)) {
    if (m.index > i) sortie.push({ texte: sansMarques(texte.slice(i, m.index)), mention: false });
    sortie.push({ texte: m[1], mention: true });
    i = m.index + m[0].length;
  }
  if (i < texte.length) sortie.push({ texte: sansMarques(texte.slice(i)), mention: false });
  return sortie;
}

/**
 * Garde les mentions des noms permis ; les autres redeviennent du texte simple (« @Nom »),
 * et tout caractère invisible isolé est retiré.
 */
export function nettoyerMentions(texte: string, nomsPermis: ReadonlySet<string>): string {
  const marques: string[] = [];
  const garde = texte.replace(MOTIF, (tout, nom: string) => {
    if (!nomsPermis.has(nom)) return `@${nom}`;
    marques.push(tout);
    return `\u0000${marques.length - 1}\u0000`;
  });
  return sansMarques(garde).replace(/\u0000(\d+)\u0000/g, (_, k: string) => marques[Number(k)]);
}

/**
 * Mention en cours de frappe : un `@` en début de texte ou après une espace, suivi d'au plus
 * trois mots séparés par une seule espace (30 caractères au plus), juste avant le curseur.
 * Renvoie la position du `@` et ce qui a été tapé après.
 */
export function mentionEnCours(
  texte: string,
  curseur: number,
): { debut: number; requete: string } | null {
  const m = /(?:^|\s)@([^\s@\u2068\u2069]+(?: [^\s@\u2068\u2069]*){0,2}|)$/.exec(
    texte.slice(0, curseur),
  );
  if (!m || m[1].length > 30) return null;
  return { debut: curseur - m[1].length - 1, requete: m[1] };
}

function plier(t: string): string {
  return t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Stars dont le nom (prénom ou nom de famille) commence par la requête, accents ignorés. */
export function proposer(stars: StarMentionnable[], requete: string): StarMentionnable[] {
  const q = plier(requete.trim());
  return stars
    .filter((s) => {
      if (!q) return true;
      const nom = plier(s.nom);
      return nom.startsWith(q) || nom.split(/[\s-]+/).some((partie) => partie.startsWith(q));
    })
    .slice(0, PROPOSITIONS_MAX);
}

/** Insère la mention à la place de « @requête » ; renvoie le texte et la place du curseur. */
export function insererMention(
  texte: string,
  debut: number,
  curseur: number,
  nom: string,
): { texte: string; curseur: number } {
  const jeton = `${jetonMention(nom)} `;
  const apres = texte.slice(curseur).replace(/^ /, "");
  return { texte: texte.slice(0, debut) + jeton + apres, curseur: debut + jeton.length };
}

/**
 * Côté serveur : garde les mentions des stars choisis ET permis (validés du département), et dit
 * qui avertir. À la modification, seuls les stars qui n'étaient pas déjà mentionnés sont nouveaux.
 */
export function resoudreMentions(
  contenu: string,
  permis: StarMentionnable[],
  idsChoisis: readonly string[],
  ancienContenu = "",
): { contenu: string; mentionnes: string[]; nouveaux: string[] } {
  const ids = new Set(idsChoisis);
  const choisis = permis.filter((s) => ids.has(s.id));
  const propre = nettoyerMentions(contenu, new Set(choisis.map((s) => s.nom)));
  const presents = new Set(nomsMentionnes(propre));
  const deja = new Set(nomsMentionnes(ancienContenu));
  const retenus = choisis.filter((s) => presents.has(s.nom));
  return {
    contenu: propre,
    mentionnes: retenus.map((s) => s.id),
    nouveaux: retenus.filter((s) => !deja.has(s.nom)).map((s) => s.id),
  };
}

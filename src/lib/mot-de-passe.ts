// Partagé client + serveur (aucune dépendance serveur). Règles de mot de passe (S1).
//
// Choix : la longueur et le refus des mots de passe prévisibles protègent mieux
// que l'obligation de mélanger majuscules, minuscules et symboles, qui pousse vers
// des mots de passe du type « Motdepasse1! ». Le même minimum doit être réglé dans
// Supabase (Authentication > Providers > Email), seule barrière non contournable.

export const MDP_LONGUEUR_MIN = 10;

/** Ce que l'on sait de la personne : son mot de passe ne doit pas le contenir. */
export interface ContexteMotDePasse {
  email?: string;
  prenom?: string;
  nom?: string;
}

/**
 * Mots trop courants, comparés à la partie « lettres » du mot de passe une fois
 * chiffres, symboles et accents retirés (« Motdepasse2024! » → « motdepasse »).
 */
const MOTS_COURANTS = new Set([
  "motdepasse", "motdepass", "mdp", "password", "passwd", "pass", "passe",
  "azerty", "azertyuiop", "qwerty", "qwertyuiop", "qwertz", "abc", "abcd", "abcdef",
  "abcdefgh", "abcdefghij", "admin", "administrateur", "administrator", "root", "user",
  "utilisateur", "login", "connexion", "bienvenue", "welcome", "bonjour", "hello",
  "salut", "coucou", "soleil", "doudou", "loulou", "chouchou", "cheval", "chocolat",
  "princesse", "jetaime", "jesus", "dieu", "amour", "iloveyou", "love", "football",
  "soccer", "hockey", "baseball", "dragon", "monkey", "master", "shadow", "sunshine",
  "letmein", "trustno", "secret", "test", "essai", "demo", "changeme", "default",
  "deeplan", "planning", "star", "stars", "responsable", "montreal", "quebec",
  "canada", "france", "paris", "marseille", "toronto", "nicolas", "julien", "michael",
  "michel", "marie", "camille", "thomas", "alexandre", "pierre", "jean", "anthony",
  "aaaaaa", "qazwsx", "zxcvbn", "asdfgh", "wxcvbn", "poiuyt",
]);

/** Suites de chiffres trop faciles quand elles forment presque tout le mot de passe. */
const SUITES = ["0123456789", "9876543210", "1234567890", "0987654321"];

function normaliser(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/** Morceaux personnels à interdire : partie locale de l'e-mail, prénom, nom (≥ 3 lettres). */
function morceauxPersonnels(c: ContexteMotDePasse): string[] {
  const locale = (c.email ?? "").split("@")[0] ?? "";
  return [locale, ...locale.split(/[^a-z0-9]+/i), c.prenom ?? "", c.nom ?? ""]
    .flatMap((m) => normaliser(m).split(/\s+/))
    .map((m) => m.replace(/[^a-z0-9]/g, ""))
    .filter((m) => m.length >= 3);
}

/** Vrai si le mot de passe est prévisible (mot courant, répétition, suite, données personnelles). */
export function estPrevisible(mdp: string, contexte: ContexteMotDePasse = {}): boolean {
  const n = normaliser(mdp);
  const lettres = n.replace(/[^a-z]/g, "");
  const alnum = n.replace(/[^a-z0-9]/g, "");
  if (MOTS_COURANTS.has(lettres)) return true;
  // Un seul caractère répété, ou deux en alternance (« aaaa1111 », « abababab12 »).
  if (new Set(alnum).size <= 2) return true;
  if (/^(.{1,3})\1{2,}$/.test(alnum)) return true;
  // Toutes les lettres ne sont qu'un motif répété (« abcabcabc123 », « lalala2024 »).
  if (/^(.{1,3})\1{2,}$/.test(lettres)) return true;
  // Presque uniquement une suite de chiffres (« a1234567890 »).
  if (lettres.length <= 2 && SUITES.some((s) => s.includes(alnum.replace(/[a-z]/g, ""))))
    return true;
  return morceauxPersonnels(contexte).some((m) => n.includes(m));
}

export interface Exigence {
  libelle: string;
  ok: boolean;
}

/** Les 3 exigences, pour la liste affichée sous le champ. */
export function exigencesMotDePasse(
  mdp: string,
  contexte: ContexteMotDePasse = {},
): Exigence[] {
  const longueur = [...mdp].length >= MDP_LONGUEUR_MIN;
  const melange = /\p{L}/u.test(mdp) && /\d/.test(mdp);
  return [
    { libelle: `Au moins ${MDP_LONGUEUR_MIN} caractères`, ok: longueur },
    { libelle: "Au moins une lettre et un chiffre", ok: melange },
    {
      libelle: "Pas un mot de passe courant, ni votre nom ou votre e-mail",
      // Jugé seulement une fois la longueur atteinte, pour ne pas cocher « velo2 ».
      ok: longueur && !estPrevisible(mdp, contexte),
    },
  ];
}

/** Message d'erreur du premier critère non respecté, ou `null` si le mot de passe est accepté. */
export function validerMotDePasse(
  mdp: string,
  contexte: ContexteMotDePasse = {},
): string | null {
  if ([...mdp].length < MDP_LONGUEUR_MIN)
    return `Le mot de passe doit faire au moins ${MDP_LONGUEUR_MIN} caractères.`;
  if (!/\p{L}/u.test(mdp) || !/\d/.test(mdp))
    return "Le mot de passe doit contenir au moins une lettre et un chiffre.";
  if (estPrevisible(mdp, contexte))
    return "Ce mot de passe est trop facile à deviner. Évitez les mots courants, votre nom et votre e-mail.";
  return null;
}

export type Force = "faible" | "moyen" | "bon" | "solide";

/**
 * Force indicative : « faible » tant qu'une exigence manque ; ensuite la longueur
 * et la variété des caractères font monter le niveau.
 */
export function forceMotDePasse(mdp: string, contexte: ContexteMotDePasse = {}): Force {
  if (validerMotDePasse(mdp, contexte)) return "faible";
  const longueur = [...mdp].length;
  const familles = [/\p{Ll}/u, /\p{Lu}/u, /\d/, /[^\p{L}\d]/u].filter((r) => r.test(mdp)).length;
  const points = (longueur >= 12 ? 1 : 0) + (longueur >= 16 ? 1 : 0) + (familles >= 3 ? 1 : 0);
  return points >= 2 ? "solide" : points === 1 ? "bon" : "moyen";
}

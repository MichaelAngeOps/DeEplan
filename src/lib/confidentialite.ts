// Partagé client + serveur. Identité publiée dans la politique de confidentialité (M5, Loi 25).
// Une seule source : la page /confidentialite et les documents internes s'y réfèrent.

export const CONFIDENTIALITE = {
  /** Personne qui exploite DeEplan (travailleur autonome). */
  exploitant: "Michael Ange Yav Kashala",
  /** Lieu de l'exploitant (la ville peut être ajoutée). */
  lieu: "Québec, Canada",
  /** Responsable de la protection des renseignements personnels (Loi 25, art. 3.1). */
  responsable: "Michael Ange Yav Kashala, propriétaire de DeEplan",
  /** Adresse publiée pour toute demande ou question. */
  email: "confidentialite@deeplan.ca",
  /** Date de la dernière mise à jour du texte, à changer à chaque modification. */
  miseAJour: "16 décembre 2026",
} as const;

export const CHEMIN_CONFIDENTIALITE = "/confidentialite";

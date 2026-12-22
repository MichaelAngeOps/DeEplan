// Partagé client + serveur (aucune dépendance serveur). Inscription (S1).
import type { Role } from "@/types/domain";

export interface ProfilPayload {
  prenom: string;
  nom: string;
  roles: Role[];
  /** Requis si `roles` contient "responsable". */
  departement?: { nom: string; description: string };
}

/** Le nom choisi par un responsable est déjà celui d'un autre département. */
export const NOM_DEPARTEMENT_PRIS =
  "Un département porte déjà ce nom. Choisissez-en un autre, par exemple en ajoutant votre ville ou votre église (« COM Gatineau »).";

export function validerProfil(p: ProfilPayload): string | null {
  if (!p.prenom.trim() || !p.nom.trim()) return "Prénom et nom sont requis.";
  if (p.roles.length === 0) return "Sélectionnez au moins un rôle.";
  if (p.roles.includes("responsable") && !p.departement?.nom.trim())
    return "Le nom du département est requis.";
  return null;
}

/**
 * Relit les informations d'inscription gardées dans les métadonnées du compte
 * pendant la confirmation de l'e-mail. `null` si elles manquent ou sont invalides.
 */
export function profilDepuisMetadonnees(meta: unknown): ProfilPayload | null {
  if (!meta || typeof meta !== "object") return null;
  const m = meta as Record<string, unknown>;
  const ins = m.inscription as Record<string, unknown> | undefined;
  if (!ins || typeof m.prenom !== "string" || typeof m.nom !== "string") return null;
  const roles = Array.isArray(ins.roles)
    ? ins.roles.filter((r): r is Role => r === "responsable" || r === "star")
    : [];
  const d = ins.departement as Record<string, unknown> | undefined;
  const departement =
    d && typeof d.nom === "string"
      ? { nom: d.nom, description: typeof d.description === "string" ? d.description : "" }
      : undefined;
  const p: ProfilPayload = { prenom: m.prenom, nom: m.nom, roles: [...new Set(roles)], departement };
  return validerProfil(p) ? null : p;
}

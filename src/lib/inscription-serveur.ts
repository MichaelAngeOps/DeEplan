// Serveur uniquement. Création du profil après inscription (S1).
// Volontairement hors de `actions/` : une fonction exportée d'un fichier
// "use server" deviendrait appelable depuis le navigateur.
import "server-only";
import { journaliserErreur } from "@/lib/journal";
import { createClient } from "@/lib/supabase/server";
import {
  NOM_DEPARTEMENT_PRIS,
  profilDepuisMetadonnees,
  validerProfil,
  type ProfilPayload,
} from "@/lib/inscription-shared";

export type { ProfilPayload };

type Client = Awaited<ReturnType<typeof createClient>>;

/**
 * Message d'erreur si un responsable choisit le nom d'un département existant, sinon `null`.
 * Vérifié avant de créer quoi que ce soit, pour que le formulaire puisse être corrigé.
 */
export async function verifierNomDepartement(
  supabase: Client,
  p: ProfilPayload,
): Promise<string | null> {
  if (!p.roles.includes("responsable") || !p.departement) return null;
  const { data, error } = await supabase.rpc("nom_departement_pris", {
    p_nom: p.departement.nom,
  });
  if (error) {
    journaliserErreur("inscription", error);
    return "Vérification du nom du département impossible. Réessayez.";
  }
  return data ? NOM_DEPARTEMENT_PRIS : null;
}

/**
 * Crée `utilisateurs` + `roles_utilisateurs` (+ `departements` si responsable)
 * pour le compte connecté. Renvoie la page où aller ensuite.
 */
export async function creerProfil(
  userId: string,
  email: string,
  p: ProfilPayload,
  client?: Client,
): Promise<{ erreur: string } | { destination: string }> {
  const probleme = validerProfil(p);
  if (probleme) return { erreur: probleme };

  const supabase = client ?? (await createClient());
  const nomPris = await verifierNomDepartement(supabase, p);
  if (nomPris) return { erreur: nomPris };

  const { error: eUtil } = await supabase.from("utilisateurs").insert({
    id: userId,
    email: email.trim(),
    nom: p.nom.trim(),
    prenom: p.prenom.trim(),
  });
  if (eUtil) {
    journaliserErreur("inscription", eUtil);
    return { erreur: "Création du profil impossible. Réessayez." };
  }

  const { error: eRoles } = await supabase.from("roles_utilisateurs").insert(
    p.roles.map((role) => ({
      utilisateur_id: userId,
      role,
      statut: "en_attente" as const,
    })),
  );
  if (eRoles) {
    journaliserErreur("inscription", eRoles);
    return { erreur: "Enregistrement des rôles impossible." };
  }

  if (p.roles.includes("responsable") && p.departement) {
    const { data: dept, error: eDept } = await supabase
      .from("departements")
      .insert({
        nom: p.departement.nom.trim(),
        description: p.departement.description.trim() || null,
        responsable_id: userId,
      })
      .select("id")
      .single();
    if (eDept || !dept) {
      // Même nom créé par quelqu'un d'autre au même instant (index unique).
      if (eDept?.code === "23505") return { erreur: NOM_DEPARTEMENT_PRIS };
      if (eDept) journaliserErreur("inscription", eDept);
      return { erreur: "Création du département impossible." };
    }

    if (p.roles.includes("star")) {
      await supabase.from("demandes_departement").insert({
        star_id: userId,
        departement_id: dept.id,
        statut: "valide",
      });
    }
  }

  return { destination: p.roles.includes("responsable") ? "/bienvenue" : "/choisir-departement" };
}

/**
 * Après le clic sur le lien de confirmation (S1) : crée le profil gardé dans les
 * métadonnées s'il n'existe pas encore. Renvoie la page où aller ; `/apres-login`
 * laisse le routage habituel décider (profil déjà là, ou `/completer-profil`).
 */
export async function finaliserInscription(
  client: Client,
  user: { id: string; email?: string | null; user_metadata?: unknown },
): Promise<string> {
  const { data: existe, error } = await client
    .from("utilisateurs")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (error) {
    journaliserErreur("inscription", error);
    return "/apres-login";
  }
  if (existe) return "/apres-login";
  const profil = profilDepuisMetadonnees(user.user_metadata);
  if (!profil) return "/apres-login";
  const res = await creerProfil(user.id, user.email ?? "", profil, client);
  return "destination" in res ? res.destination : "/completer-profil";
}

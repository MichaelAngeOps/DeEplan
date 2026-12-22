"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { creerProfil, verifierNomDepartement } from "@/lib/inscription-serveur";
import { validerProfil, type ProfilPayload } from "@/lib/inscription-shared";
import { journaliserErreur } from "@/lib/journal";
import { validerMotDePasse } from "@/lib/mot-de-passe";
import { createClient } from "@/lib/supabase/server";

export type { ProfilPayload };

export interface InscriptionPayload extends ProfilPayload {
  email: string;
  motDePasse: string;
}

export type ActionResultat = { erreur: string };

/** Confirmation de l'e-mail active : le compte attend le clic sur le lien reçu (S1). */
export type InscriptionResultat = ActionResultat | { aConfirmer: true };

/** Adresse du site d'où vient la requête, pour le lien de confirmation. */
async function origine(): Promise<string | undefined> {
  const h = await headers();
  const o = h.get("origin");
  if (o) return o;
  const hote = h.get("x-forwarded-host") ?? h.get("host");
  return hote ? `${h.get("x-forwarded-proto") ?? "https"}://${hote}` : undefined;
}

/**
 * Inscription par email / mot de passe. Fonctionne que la confirmation de l'e-mail
 * soit active ou non dans Supabase :
 * - inactive : session immédiate, le profil est créé tout de suite ;
 * - active : les informations du profil attendent dans les métadonnées du compte,
 *   et `/auth/callback` crée le profil au clic sur le lien reçu.
 */
export async function sinscrire(p: InscriptionPayload): Promise<InscriptionResultat> {
  const email = p.email.trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { erreur: "Email invalide." };
  const mdpRefuse = validerMotDePasse(p.motDePasse, { ...p, email });
  if (mdpRefuse) return { erreur: mdpRefuse };
  const probleme = validerProfil(p);
  if (probleme) return { erreur: probleme };

  const base = await origine();
  const supabase = await createClient();
  // Avant de créer le compte : le formulaire reste rempli et le nom peut être corrigé.
  const nomPris = await verifierNomDepartement(supabase, p);
  if (nomPris) return { erreur: nomPris };
  const { data, error } = await supabase.auth.signUp({
    email,
    password: p.motDePasse,
    options: {
      emailRedirectTo: base ? `${base}/auth/callback` : undefined,
      data: {
        prenom: p.prenom.trim(),
        nom: p.nom.trim(),
        inscription: { roles: p.roles, departement: p.departement },
      },
    },
  });

  if (error) {
    if (error.code === "user_already_exists" || /registered|already/i.test(error.message))
      return { erreur: "Un compte existe déjà avec cet email." };
    if (error.code === "weak_password")
      return { erreur: "Ce mot de passe est trop faible. Choisissez-en un plus long ou moins courant." };
    if (error.code === "over_email_send_rate_limit" || error.status === 429)
      return { erreur: "Trop de tentatives. Réessayez dans quelques minutes." };
    journaliserErreur("inscription", error);
    return { erreur: "Inscription impossible. Réessayez." };
  }

  // Confirmation active : pas de session tant que le lien n'a pas été cliqué. Même
  // réponse si l'adresse a déjà un compte, pour ne pas révéler qui est inscrit.
  if (!data.session || !data.user) return { aConfirmer: true };

  const res = await creerProfil(data.user.id, email, p);
  if ("erreur" in res) return res;
  redirect(res.destination);
}

/** Finalisation du profil après une connexion sans formulaire (Google). */
export async function completerProfil(p: ProfilPayload): Promise<ActionResultat> {
  const user = await getUser();
  if (!user) return { erreur: "Session expirée. Reconnectez-vous." };

  const supabase = await createClient();
  const { data: existe } = await supabase
    .from("utilisateurs")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (existe) redirect("/apres-login");

  const res = await creerProfil(user.id, user.email ?? "", p);
  if ("erreur" in res) return res;
  redirect(res.destination);
}

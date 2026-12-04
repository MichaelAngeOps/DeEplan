"use server";

import { redirect } from "next/navigation";
import { journaliserErreur } from "@/lib/journal";
import { createClient } from "@/lib/supabase/server";
import { messageSuppressionRefusee, MOT_DE_CONFIRMATION } from "@/lib/compte-shared";

/**
 * Supprime le compte de l'utilisateur connecté (M3), par la fonction
 * `supprimer_mon_compte()` de la base : elle n'agit que sur son propre compte,
 * en une seule transaction. Succès : déconnexion locale et retour à la connexion.
 */
export async function supprimerMonCompte(
  confirmation: string,
): Promise<{ erreur: string }> {
  if (confirmation.trim() !== MOT_DE_CONFIRMATION) {
    return { erreur: `Tapez ${MOT_DE_CONFIRMATION} pour confirmer.` };
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return { erreur: "Votre session a expiré. Reconnectez-vous." };

  const { error } = await supabase.rpc("supprimer_mon_compte");
  if (error) {
    const refus = messageSuppressionRefusee(error);
    if (refus) return { erreur: refus };
    journaliserErreur("compte/suppression", error);
    return { erreur: "La suppression a échoué. Rien n'a été effacé. Réessayez plus tard." };
  }

  // Le compte n'existe plus : on efface seulement la session de ce navigateur.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?compte=supprime");
}

"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/auth";
import { journaliserErreur } from "@/lib/journal";
import { pousserAvecAdmin, type TypeNotification } from "@/lib/notify";
import { MESSAGE_REFUS, type ResultatAcceptation } from "@/lib/echanges-shared";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * V6 — crée (ou retrouve) l'invitation « donner mon shift » pour un shift à venir
 * du star connecté. Renvoie l'identifiant, qui sert de jeton dans le lien.
 */
export async function creerEchange(
  planningId: string,
): Promise<{ ok: true; id: string } | { ok: false; erreur: string }> {
  if (!UUID.test(planningId))
    return { ok: false, erreur: "Shift introuvable." };
  if (!(await getUser()))
    return { ok: false, erreur: "Session expirée. Reconnectez-vous." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("creer_echange_shift", {
    p_planning: planningId,
  });
  if (error || !data) {
    if (error?.code === "22023")
      return {
        ok: false,
        erreur:
          "Ce shift est aujourd'hui ou déjà passé : contactez votre responsable.",
      };
    if (error?.code === "P0002")
      return { ok: false, erreur: "Shift introuvable." };
    if (error) journaliserErreur("actions/echanges/creer", error);
    return {
      ok: false,
      erreur: "Création de l'invitation impossible. Réessayez.",
    };
  }

  revalidatePath("/star/calendrier");
  return { ok: true, id: data };
}

/** V6 — le donneur annule son invitation, tant que personne ne l'a acceptée. */
export async function annulerEchange(
  echangeId: string,
): Promise<{ ok: true } | { ok: false; erreur: string }> {
  if (!UUID.test(echangeId))
    return { ok: false, erreur: "Invitation introuvable." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("annuler_echange_shift", {
    p_echange: echangeId,
  });
  if (error) {
    journaliserErreur("actions/echanges/annuler", error);
    return { ok: false, erreur: "Annulation impossible. Réessayez." };
  }
  revalidatePath("/star/calendrier");
  if (!data)
    return {
      ok: false,
      erreur: "Cette invitation a déjà été acceptée ou annulée.",
    };
  return { ok: true };
}

type NotificationCreee = {
  utilisateur_id: string;
  type: TypeNotification;
  contenu: string;
  lien: string;
};

/**
 * V6 — accepte l'invitation : la base vérifie tout (compte star validé, même
 * section, disponible ce jour-là, pas déjà planifié, lien encore valide) puis
 * transfère le shift et notifie le responsable et le donneur.
 */
export async function accepterEchange(
  echangeId: string,
): Promise<{ ok: true } | { ok: false; erreur: string }> {
  if (!UUID.test(echangeId))
    return { ok: false, erreur: MESSAGE_REFUS.introuvable };
  if (!(await getUser()))
    return { ok: false, erreur: "Session expirée. Reconnectez-vous." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accepter_echange_shift", {
    p_echange: echangeId,
  });
  if (error || !data || typeof data !== "object" || Array.isArray(data)) {
    if (error) journaliserErreur("actions/echanges/accepter", error);
    return { ok: false, erreur: "Acceptation impossible. Réessayez." };
  }

  const resultat = (data as { resultat?: string }).resultat as
    ResultatAcceptation | undefined;
  if (resultat !== "ok") {
    return {
      ok: false,
      erreur:
        (resultat && MESSAGE_REFUS[resultat]) ||
        "Acceptation impossible. Réessayez.",
    };
  }

  // Push (la notification en base est déjà créée par la fonction SQL).
  const notifications =
    (data as { notifications?: NotificationCreee[] }).notifications ?? [];
  for (const n of notifications) {
    await pousserAvecAdmin([n.utilisateur_id], n.type, n.contenu, n.lien);
  }

  revalidatePath("/star/calendrier");
  revalidatePath("/responsable/planning");
  revalidatePath("/responsable", "layout"); // pages, alertes et pastilles
  return { ok: true };
}

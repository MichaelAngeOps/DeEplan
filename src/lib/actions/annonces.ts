"use server";

import { revalidatePath } from "next/cache";
import { getAcces, getUser } from "@/lib/auth";
import { getStarsMentionnables } from "@/lib/data/annonces";
import { resoudreMentions } from "@/lib/mentions";
import { notifierPlusieurs } from "@/lib/notify";
import { createClient } from "@/lib/supabase/server";

const PATH_R = "/responsable/annonces";
const TITRE_MAX = 120;
const CONTENU_MAX = 5000;

export type ActionResultat = { ok: true } | { ok: false; erreur: string };

function propre(v: string): string {
  return v.trim().replace(/[ \t]+/g, " ");
}

function valider(titre: string, contenu: string): string | null {
  if (!propre(titre)) return "Le titre est requis.";
  if (propre(titre).length > TITRE_MAX)
    return `Le titre ne doit pas dépasser ${TITRE_MAX} caractères.`;
  if (!contenu.trim()) return "Le contenu est requis.";
  if (contenu.trim().length > CONTENU_MAX)
    return `Le contenu ne doit pas dépasser ${CONTENU_MAX} caractères.`;
  return null;
}

async function garde(): Promise<
  { ok: true; departementId: string } | { ok: false; erreur: string }
> {
  const acces = await getAcces();
  if (!acces?.estResponsable || !acces.departementId)
    return { ok: false, erreur: "Accès réservé au responsable du département." };
  return { ok: true, departementId: acces.departementId };
}

/** Notification d'un star mentionné : l'annonce complète, précédée de la mention. */
function texteMention(titre: string, contenu: string): string {
  return `📣 ${titre}\n👋 Le responsable vous mentionne dans cette annonce.\n\n${contenu}`;
}

/** Mentions vérifiées contre les stars validés du département (les autres deviennent du texte). */
async function mentions(
  departementId: string,
  contenu: string,
  mentionIds: readonly string[],
  ancienContenu?: string,
) {
  const permis = mentionIds.length ? await getStarsMentionnables(departementId) : [];
  return resoudreMentions(contenu, permis, mentionIds, ancienContenu);
}

function revalider() {
  revalidatePath(PATH_R);
  revalidatePath("/star/notifications");
  revalidatePath("/star", "layout"); // pastille de nav
}

export async function creerAnnonce(
  titre: string,
  contenu: string,
  mentionIds: string[] = [],
): Promise<ActionResultat> {
  const g = await garde();
  if (!g.ok) return g;
  const user = await getUser();
  if (!user) return { ok: false, erreur: "Session expirée." };

  const probleme = valider(titre, contenu);
  if (probleme) return { ok: false, erreur: probleme };

  let m;
  try {
    m = await mentions(g.departementId, contenu.trim(), mentionIds);
  } catch {
    return { ok: false, erreur: "Vérification des mentions impossible. Réessayez." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("annonces").insert({
    departement_id: g.departementId,
    responsable_id: user.id,
    titre: propre(titre),
    contenu: m.contenu,
  });
  if (error) return { ok: false, erreur: "Publication impossible. Réessayez." };

  // Notifie chaque star du département (best-effort).
  const { data: secs } = await supabase
    .from("sections")
    .select("id")
    .eq("departement_id", g.departementId);
  const { data: liens } = await supabase
    .from("star_sections")
    .select("star_id")
    .in("section_id", (secs ?? []).map((s) => s.id));
  const mentionnes = new Set(m.mentionnes);
  const starIds = [...new Set((liens ?? []).map((l) => l.star_id))].filter(
    (id) => !mentionnes.has(id),
  );
  // Notification autonome : titre + contenu complet (il n'y a plus d'écran
  // « Annonces » côté Star, tout passe par les notifications). Un star mentionné reçoit
  // une seule notification, celle de la mention, qui contient aussi l'annonce.
  await notifierPlusieurs(starIds, "annonce", `📣 ${propre(titre)}\n\n${m.contenu}`);
  await notifierPlusieurs(m.mentionnes, "mention", texteMention(propre(titre), m.contenu));

  revalider();
  return { ok: true };
}

export async function modifierAnnonce(
  id: string,
  titre: string,
  contenu: string,
  mentionIds: string[] = [],
): Promise<ActionResultat> {
  const g = await garde();
  if (!g.ok) return g;

  const probleme = valider(titre, contenu);
  if (probleme) return { ok: false, erreur: probleme };

  const supabase = await createClient();
  const { data: existe } = await supabase
    .from("annonces")
    .select("id, contenu")
    .eq("id", id)
    .eq("departement_id", g.departementId)
    .maybeSingle();
  if (!existe) return { ok: false, erreur: "Annonce introuvable." };

  let m;
  try {
    m = await mentions(g.departementId, contenu.trim(), mentionIds, existe.contenu);
  } catch {
    return { ok: false, erreur: "Vérification des mentions impossible. Réessayez." };
  }

  const { error } = await supabase
    .from("annonces")
    .update({ titre: propre(titre), contenu: m.contenu })
    .eq("id", id);
  if (error) return { ok: false, erreur: "Modification impossible. Réessayez." };

  // Seuls les stars ajoutés à la mention sont avertis (pas de doublon pour les autres).
  await notifierPlusieurs(m.nouveaux, "mention", texteMention(propre(titre), m.contenu));

  revalider();
  return { ok: true };
}

export async function supprimerAnnonce(id: string): Promise<ActionResultat> {
  const g = await garde();
  if (!g.ok) return g;

  const supabase = await createClient();
  const { data: existe } = await supabase
    .from("annonces")
    .select("id")
    .eq("id", id)
    .eq("departement_id", g.departementId)
    .maybeSingle();
  if (!existe) return { ok: false, erreur: "Annonce introuvable." };

  const { error } = await supabase.from("annonces").delete().eq("id", id);
  if (error) return { ok: false, erreur: "Suppression impossible. Réessayez." };

  revalider();
  return { ok: true };
}

// Serveur uniquement (dépend de @/lib/supabase/server).
import { cache } from "react";
import type { StarMentionnable } from "@/lib/mentions";
import { createClient } from "@/lib/supabase/server";

export interface Annonce {
  id: string;
  titre: string;
  contenu: string;
  date: string;
}

/** Annonces du département, les plus récentes d'abord. RLS : membre du département. */
export const getAnnonces = cache(
  async (departementId: string): Promise<Annonce[]> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("annonces")
      .select("id, titre, contenu, date_publication")
      .eq("departement_id", departementId)
      .order("date_publication", { ascending: false });

    if (error) throw new Error("Chargement des annonces impossible.");

    return (data ?? []).map((a) => ({
      id: a.id,
      titre: a.titre,
      contenu: a.contenu,
      date: a.date_publication,
    }));
  },
);

/**
 * Stars qu'on peut mentionner : validés dans le département ET rattachés à l'une de ses
 * sections (ce sont eux qui reçoivent les annonces, et la base n'accepte une notification du
 * responsable que pour eux). Triés par nom.
 */
export const getStarsMentionnables = cache(
  async (departementId: string): Promise<StarMentionnable[]> => {
    const supabase = await createClient();
    const [demandes, sections] = await Promise.all([
      supabase
        .from("demandes_departement")
        .select("star_id")
        .eq("departement_id", departementId)
        .eq("statut", "valide"),
      supabase.from("sections").select("id").eq("departement_id", departementId),
    ]);
    if (demandes.error || sections.error) throw new Error("Chargement des stars impossible.");
    const valides = new Set((demandes.data ?? []).map((d) => d.star_id));
    const sectionIds = (sections.data ?? []).map((x) => x.id);
    if (valides.size === 0 || sectionIds.length === 0) return [];

    const { data: liens, error: e1 } = await supabase
      .from("star_sections")
      .select("star_id")
      .in("section_id", sectionIds);
    if (e1) throw new Error("Chargement des stars impossible.");
    const ids = [...new Set((liens ?? []).map((l) => l.star_id))].filter((id) => valides.has(id));
    if (ids.length === 0) return [];

    const { data: gens, error: e2 } = await supabase
      .from("utilisateurs")
      .select("id, prenom, nom")
      .in("id", ids);
    if (e2) throw new Error("Chargement des stars impossible.");

    return (gens ?? [])
      .map((u) => ({
        id: u.id,
        nom: `${u.prenom ?? ""} ${u.nom ?? ""}`
          .replace(/[\u2068\u2069@]/g, "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 80),
      }))
      .filter((s) => s.nom)
      .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  },
);

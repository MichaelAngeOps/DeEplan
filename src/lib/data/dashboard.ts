// Serveur uniquement (dépend de @/lib/supabase/server).
import { cache } from "react";
import { journaliserErreur } from "@/lib/journal";
import { lireTout } from "@/lib/supabase/pagination";
import { createClient } from "@/lib/supabase/server";
import { aujourdhuiISO } from "@/lib/dates";
import { shiftsSansSection } from "@/lib/planning-shared";
import type { StatutShift } from "@/types/domain";

/** Ce qu'il faut pour savoir qui sert, où et quand (aussi gardé hors ligne). */
export interface StarDeService {
  id: string;
  starNom: string | null;
  posteNom: string;
  sectionNom: string;
  heureDebut: string | null;
  heureFin: string | null;
}

export interface ShiftDuJour extends StarDeService {
  statut: StatutShift;
}

/** Shifts du département du jour `du` au jour `au` inclus, triés par section puis poste. */
async function lireShiftsParJour(departementId: string, du: string, au: string) {
  const supabase = await createClient();
  const lignes = await lireTout((de, a) =>
    supabase
      .from("plannings")
      .select(
        "id, date, statut, heure_debut, heure_fin, utilisateurs!plannings_star_id_fkey ( prenom, nom ), postes!inner ( nom, sections!inner ( nom, departement_id ) )",
      )
      .gte("date", du)
      .lte("date", au)
      .eq("postes.sections.departement_id", departementId)
      .order("id")
      .range(de, a),
  ).catch(() => {
    throw new Error("Chargement des shifts du jour impossible.");
  });

  return lignes
    .map((r) => {
      const u = r.utilisateurs as { prenom: string; nom: string } | null;
      const p = r.postes as unknown as { nom: string; sections: { nom: string } };
      return {
        date: r.date,
        id: r.id,
        starNom: u ? `${u.prenom} ${u.nom}`.trim() : null,
        posteNom: p.nom,
        sectionNom: p.sections.nom,
        heureDebut: r.heure_debut,
        heureFin: r.heure_fin,
        statut: r.statut as StatutShift,
      };
    })
    .sort((a, b) =>
      `${a.sectionNom} ${a.posteNom}`.localeCompare(`${b.sectionNom} ${b.posteNom}`, "fr"),
    );
}

/** Shifts d'un jour donné dans le département (dashboard « Stars de service »). */
export const getShiftsDuJour = cache(
  async (departementId: string, dateISO: string): Promise<ShiftDuJour[]> =>
    lireShiftsParJour(departementId, dateISO, dateISO),
);

/** Stars de service par jour, sans le statut, pour la copie hors ligne du responsable. */
export async function getStarsDeServiceParJour(
  departementId: string,
  du: string,
  au: string,
): Promise<Record<string, StarDeService[]>> {
  const parJour: Record<string, StarDeService[]> = {};
  for (const s of await lireShiftsParJour(departementId, du, au))
    (parJour[s.date] ??= []).push({
      id: s.id,
      starNom: s.starNom,
      posteNom: s.posteNom,
      sectionNom: s.sectionNom,
      heureDebut: s.heureDebut,
      heureFin: s.heureFin,
    });
  return parJour;
}

export interface ConflitDispo {
  planningId: string;
  starNom: string;
  posteNom: string;
  date: string;
}

/**
 * Shifts à venir dont le star s'est déclaré **indisponible** ce jour-là
 * (prompt §8 — conflit dispo/planning). `plannings` et `disponibilites` n'ont
 * pas de FK commune → jointure applicative sur `(star_id, date)`.
 */
export const getConflitsDispo = cache(
  async (departementId: string): Promise<ConflitDispo[]> => {
    const supabase = await createClient();
    const today = aujourdhuiISO();

    const plannings = await lireTout((de, a) =>
      supabase
        .from("plannings")
        .select(
          "id, date, star_id, utilisateurs!plannings_star_id_fkey ( prenom, nom ), postes!inner ( nom, sections!inner ( departement_id ) )",
        )
        .gte("date", today)
        .not("star_id", "is", null)
        .eq("postes.sections.departement_id", departementId)
        .order("id")
        .range(de, a),
    );

    if (plannings.length === 0) return [];

    const starIds = [...new Set(plannings.flatMap((p) => (p.star_id ? [p.star_id] : [])))];

    const indispo = await lireTout((de, a) =>
      supabase
        .from("disponibilites")
        .select("star_id, date")
        .eq("statut", "indisponible")
        .in("star_id", starIds)
        .gte("date", today)
        .order("id")
        .range(de, a),
    );

    const conflit = new Set(indispo.map((d) => `${d.star_id}_${d.date}`));

    return plannings
      .filter((p) => conflit.has(`${p.star_id}_${p.date}`))
      .map((p) => {
        const u = p.utilisateurs as { prenom: string; nom: string } | null;
        const po = p.postes as unknown as { nom: string };
        return {
          planningId: p.id,
          starNom: u ? `${u.prenom} ${u.nom}`.trim() : "Star",
          posteNom: po.nom,
          date: p.date,
        };
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  },
);

export interface ShiftAConfirmer {
  id: string;
  starNom: string;
  posteNom: string;
  date: string;
}

/** Shifts à régler. Le statut `a_confirmer` est posé par une tâche planifiée de la base. */
export const getShiftsAConfirmer = cache(
  async (departementId: string): Promise<ShiftAConfirmer[]> => {
    const supabase = await createClient();
    const lignes = await lireTout((de, a) =>
      supabase
        .from("plannings")
        .select(
          "id, date, utilisateurs!plannings_star_id_fkey ( prenom, nom ), postes!inner ( nom, sections!inner ( departement_id ) )",
        )
        .eq("statut", "a_confirmer")
        .eq("postes.sections.departement_id", departementId)
        .order("date", { ascending: true })
        .order("id")
        .range(de, a),
    ).catch(() => {
      throw new Error("Chargement des shifts à confirmer impossible.");
    });

    return lignes.map((r) => {
      const u = r.utilisateurs as { prenom: string; nom: string } | null;
      const po = r.postes as unknown as { nom: string };
      return {
        id: r.id,
        starNom: u ? `${u.prenom} ${u.nom}`.trim() : "Star",
        posteNom: po.nom,
        date: r.date,
      };
    });
  },
);

export interface ShiftAVenir {
  id: string;
  starNom: string;
  posteNom: string;
  date: string;
}

async function lireShiftsAVenir(departementId: string, starId?: string) {
  const supabase = await createClient();
  const lignes = await lireTout((de, a) => {
    const requete = supabase
      .from("plannings")
      .select(
        "id, date, star_id, utilisateurs!plannings_star_id_fkey ( prenom, nom ), postes!inner ( nom, section_id, sections!inner ( departement_id ) )",
      )
      .gte("date", aujourdhuiISO())
      .not("star_id", "is", null)
      .eq("postes.sections.departement_id", departementId);
    return (starId ? requete.eq("star_id", starId) : requete)
      .order("date", { ascending: true })
      .order("id")
      .range(de, a);
  }).catch(() => {
    throw new Error("Chargement des shifts à venir impossible.");
  });

  // Les shifts à venir ont toujours un star (seul le passé est anonymisé, cf. M3).
  return lignes.flatMap((r) => {
    if (!r.star_id) return [];
    const u = r.utilisateurs as { prenom: string; nom: string } | null;
    const po = r.postes as unknown as { nom: string; section_id: string };
    return {
      id: r.id,
      star_id: r.star_id,
      sectionId: po.section_id,
      starNom: u ? `${u.prenom} ${u.nom}`.trim() : "Star",
      posteNom: po.nom,
      date: r.date,
    };
  });
}

/** Shifts à venir d'un star dans ce département : annoncés avant de le retirer. */
export const getShiftsAVenirDuStar = cache(
  async (departementId: string, starId: string): Promise<ShiftAVenir[]> =>
    lireShiftsAVenir(departementId, starId),
);

/** Shifts à venir d'un star qui n'est plus dans la section : le responsable décide quoi en faire. */
export const getShiftsAReattribuer = cache(
  async (departementId: string): Promise<ShiftAVenir[]> => {
    const shifts = await lireShiftsAVenir(departementId);
    if (shifts.length === 0) return [];

    const supabase = await createClient();
    const starIds = [...new Set(shifts.map((s) => s.star_id))];
    const liens = await lireTout((de, a) =>
      supabase
        .from("star_sections")
        .select("star_id, section_id")
        .in("star_id", starIds)
        .order("star_id")
        .order("section_id")
        .range(de, a),
    ).catch(() => {
      throw new Error("Chargement des sections impossible.");
    });

    return shiftsSansSection(shifts, liens);
  },
);

/**
 * Alertes sans notification en base (statuts à confirmer, shifts à réattribuer), comptées dans la
 * pastille « Notifications ». Un conflit de disponibilité a déjà sa notification. 0 en cas d'échec :
 * la page affiche sa propre erreur.
 */
export const getNbAlertesARegler = cache(
  async (departementId: string): Promise<number> => {
    try {
      const [aConfirmer, aReattribuer] = await Promise.all([
        getShiftsAConfirmer(departementId),
        getShiftsAReattribuer(departementId),
      ]);
      return aConfirmer.length + aReattribuer.length;
    } catch (e) {
      journaliserErreur("responsable/nb-alertes", e);
      return 0;
    }
  },
);

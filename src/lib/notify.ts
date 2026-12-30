// Serveur uniquement (dépend de @/lib/supabase/server).
import { journaliserErreur } from "@/lib/journal";
import { after } from "next/server";
import webpush from "web-push";
import { aujourdhuiISO } from "@/lib/dates";
import { enParallele } from "@/lib/parallele";
import { sansMarques } from "@/lib/mentions";
import { messageConflit } from "@/lib/planning-shared";
import { lireTout } from "@/lib/supabase/pagination";
import { clientAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type TypeNotification =
  | "compte_valide"
  | "shift_assigne"
  | "shift_modifie"
  | "shift_retire"
  | "annonce"
  | "mention"
  | "departement_cree"
  | "formulaire"
  | "conflit_dispo"
  | "compte_supprime"
  | "echange_shift"
  | "shift_donne"
  | "rappel_dispos";

// --------------------------------------------------------------------------
// Web push (best-effort, aucun échec ne remonte ; envoyé après la réponse)
// --------------------------------------------------------------------------

let vapidPret = false;
function vapidConfig(): boolean {
  if (vapidPret) return true;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!pub || !priv || !subject) return false;
  webpush.setVapidDetails(subject, pub, priv);
  vapidPret = true;
  return true;
}

const TITRE_PUSH: Partial<Record<TypeNotification, string>> = {
  compte_valide: "Compte validé",
  shift_assigne: "Nouveau shift",
  shift_modifie: "Shift modifié",
  shift_retire: "Shift retiré",
  annonce: "Nouvelle annonce",
  mention: "On vous mentionne",
  formulaire: "Nouveau formulaire",
  conflit_dispo: "Conflit de disponibilité",
  echange_shift: "Échange de shift",
  shift_donne: "Shift donné",
  rappel_dispos: "Disponibilités",
};

/** Envois simultanés au plus, pour ne pas saturer la fonction serveur ni le service de push. */
const ENVOIS_SIMULTANES = 10;

type Abonnement = { endpoint: string; p256dh: string; auth: string };

/**
 * Lance `tache` après l'envoi de la réponse : l'utilisateur n'attend pas les push. Hors requête
 * (`after` indisponible), la tâche part tout de suite sans être attendue.
 */
function apresReponse(contexte: string, tache: () => Promise<void>): void {
  const sure = () => tache().catch((e) => journaliserErreur(contexte, e));
  try {
    after(sure);
  } catch {
    void sure();
  }
}

/** Envoie un push ; un abonnement expiré (404 ou 410) est supprimé. Ne lève jamais. */
async function envoyerA(
  abonnement: Abonnement,
  payload: string,
  supprimer: () => PromiseLike<unknown>,
  contexte: string,
): Promise<void> {
  try {
    await webpush.sendNotification(
      {
        endpoint: abonnement.endpoint,
        keys: { p256dh: abonnement.p256dh, auth: abonnement.auth },
      },
      payload,
    );
  } catch (e: unknown) {
    const code = (e as { statusCode?: number }).statusCode;
    if (code !== 404 && code !== 410) {
      journaliserErreur(contexte, e);
      return;
    }
    try {
      await supprimer();
    } catch (erreur) {
      journaliserErreur(contexte, erreur);
    }
  }
}

async function envoyerPush(
  utilisateurIds: string[],
  type: TypeNotification,
  contenu: string,
  lien?: string,
): Promise<void> {
  if (!vapidConfig() || utilisateurIds.length === 0) return;
  const titre = TITRE_PUSH[type] ?? "DeEplan";
  const corps = sansMarques(contenu)
    .replace(/^📣\s*/, "")
    .split("\n")[0]
    .slice(0, 180);
  const payload = JSON.stringify({
    title: titre,
    body: corps,
    url: lien ?? "/star/notifications",
    tag: type,
  });

  // Le client est créé pendant la requête, tant que ses cookies sont lisibles.
  let supabase: Awaited<ReturnType<typeof createClient>>;
  try {
    supabase = await createClient();
  } catch (e) {
    journaliserErreur("notify/push", e);
    return;
  }

  apresReponse("notify/push", () =>
    enParallele(utilisateurIds, ENVOIS_SIMULTANES, async (userId) => {
      const { data: subs, error } = await supabase.rpc(
        "push_subscriptions_pour",
        {
          p_user: userId,
        },
      );
      if (error) {
        journaliserErreur("notify/abonnements", error);
        return;
      }
      for (const s of subs ?? []) {
        if (s.type !== "web" || !s.p256dh || !s.auth) continue;
        await envoyerA(
          { endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth },
          payload,
          () =>
            supabase.rpc("supprimer_abonnement_push", {
              p_endpoint: s.endpoint,
            }),
          "notify/push",
        );
      }
    }),
  );
}

// --------------------------------------------------------------------------
// Notifications (ligne en base + push)
// --------------------------------------------------------------------------

/**
 * Crée une notification pour un utilisateur, puis envoie un push. **Best-effort**
 * — aucune erreur ne fait échouer l'action métier appelante.
 *
 * `lien` : chemin interne (`/star/…`) ouvert au clic sur la notification ou le
 * push. La base refuse tout lien externe.
 */
export async function notifier(
  utilisateurId: string,
  type: TypeNotification,
  contenu: string,
  lien?: string,
): Promise<void> {
  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("notifications")
      .insert({
        utilisateur_id: utilisateurId,
        type,
        contenu,
        lien: lien ?? null,
      });
    if (error) journaliserErreur(`notify/${type}`, error);
  } catch (e) {
    journaliserErreur(`notify/${type}`, e);
  }
  await envoyerPush([utilisateurId], type, contenu, lien);
}

/** Notifie en lot plusieurs utilisateurs (même type / contenu). Best-effort. */
export async function notifierPlusieurs(
  utilisateurIds: string[],
  type: TypeNotification,
  contenu: string,
  lien?: string,
): Promise<void> {
  if (utilisateurIds.length === 0) return;
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("notifications").insert(
      utilisateurIds.map((utilisateur_id) => ({
        utilisateur_id,
        type,
        contenu,
        lien: lien ?? null,
      })),
    );
    if (error) journaliserErreur(`notify/${type}`, error);
  } catch (e) {
    journaliserErreur(`notify/${type}`, e);
  }
  await envoyerPush(utilisateurIds, type, contenu, lien);
}

/** Vrai si le serveur peut envoyer un push à un responsable. */
export function pushResponsableActif(): boolean {
  return clientAdmin() !== null && vapidConfig();
}

/**
 * Push aux responsables concernés quand le star connecté devient indisponible un jour de shift.
 * La notification en base est créée par un déclencheur ; seul l'envoi passe ici, avec le client
 * admin, car la session du star ne peut pas lire les abonnements d'un responsable. Best-effort.
 */
export async function pousserConflitsAuxResponsables(
  starId: string,
  dates: string[],
): Promise<void> {
  if (dates.length === 0 || !vapidConfig()) return;
  const admin = clientAdmin();
  if (!admin) return;

  apresReponse("notify/push-responsable", async () => {
    const { data: shifts, error } = await admin
      .from("plannings")
      .select(
        "date, utilisateurs!plannings_star_id_fkey ( prenom, nom ), postes!inner ( nom, sections!inner ( departements!inner ( responsable_id ) ) )",
      )
      .eq("star_id", starId)
      .in("date", dates)
      .gte("date", aujourdhuiISO());
    if (error) throw error;

    const envois: {
      abonnement: Abonnement & { id: string };
      payload: string;
    }[] = [];
    const abonnementsDe = new Map<string, (Abonnement & { id: string })[]>();

    for (const shift of shifts ?? []) {
      const u = shift.utilisateurs as { prenom: string; nom: string } | null;
      const poste = shift.postes as unknown as {
        nom: string;
        sections: { departements: { responsable_id: string } };
      };
      const responsableId = poste.sections.departements.responsable_id;

      let abonnements = abonnementsDe.get(responsableId);
      if (!abonnements) {
        const { data, error: erreurAbonnements } = await admin
          .from("push_subscriptions")
          .select("id, endpoint, p256dh, auth")
          .eq("user_id", responsableId)
          .eq("type", "web");
        if (erreurAbonnements) throw erreurAbonnements;
        abonnements = (data ?? []).flatMap((a) =>
          a.p256dh && a.auth
            ? [
                {
                  id: a.id,
                  endpoint: a.endpoint,
                  p256dh: a.p256dh,
                  auth: a.auth,
                },
              ]
            : [],
        );
        abonnementsDe.set(responsableId, abonnements);
      }

      const payload = JSON.stringify({
        title: TITRE_PUSH.conflit_dispo,
        body: messageConflit(
          shift.date,
          poste.nom,
          `${u?.prenom ?? ""} ${u?.nom ?? ""}`.trim(),
        ),
        url: `/responsable/planning?mois=${shift.date.slice(0, 7)}`,
        tag: "conflit_dispo",
      });
      for (const abonnement of abonnements)
        envois.push({ abonnement, payload });
    }

    await enParallele(envois, ENVOIS_SIMULTANES, ({ abonnement, payload }) =>
      envoyerA(
        abonnement,
        payload,
        () => admin.from("push_subscriptions").delete().eq("id", abonnement.id),
        "notify/push-responsable",
      ),
    );
  });
}

/**
 * Push envoyé avec le client admin, pour une notification déjà créée en base par une fonction
 * SQL (ex. échange de shift, V6) : la session du star ne peut pas lire les abonnements des autres.
 * Sans clé `service_role`, rien n'est envoyé (la notification en base reste). Best-effort.
 */
export async function pousserAvecAdmin(
  utilisateurIds: string[],
  type: TypeNotification,
  contenu: string,
  lien: string,
): Promise<void> {
  if (utilisateurIds.length === 0 || !vapidConfig()) return;
  const admin = clientAdmin();
  if (!admin) return;

  apresReponse("notify/push-admin", async () => {
    await envoyerAvecAdmin(admin, utilisateurIds, type, contenu, lien);
  });
}

/** Envoie à tous les appareils des utilisateurs. Renvoie le nombre d'appareils visés. */
async function envoyerAvecAdmin(
  admin: NonNullable<ReturnType<typeof clientAdmin>>,
  utilisateurIds: string[],
  type: TypeNotification,
  contenu: string,
  lien: string,
): Promise<number> {
  const payload = JSON.stringify({
    title: TITRE_PUSH[type] ?? "DeEplan",
    body: contenu.slice(0, 180),
    url: lien,
    tag: type,
  });

  const { data, error } = await admin
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .in("user_id", utilisateurIds)
    .eq("type", "web");
  if (error) throw error;
  const abonnements = (data ?? []).flatMap((a) =>
    a.p256dh && a.auth
      ? [{ id: a.id, endpoint: a.endpoint, p256dh: a.p256dh, auth: a.auth }]
      : [],
  );
  await enParallele(abonnements, ENVOIS_SIMULTANES, (abonnement) =>
    envoyerA(
      abonnement,
      payload,
      () => admin.from("push_subscriptions").delete().eq("id", abonnement.id),
      "notify/push-admin",
    ),
  );
  return abonnements.length;
}

/** Stars par lecture d'abonnements : la liste passe dans l'adresse de la requête. */
const STARS_PAR_LOT = 100;
/** Les rappels du jour : créés à 14 h UTC par la base, envoyés entre 15 h et 16 h UTC. */
const RAPPELS_DEPUIS_MS = 6 * 60 * 60 * 1000;

/**
 * Push des rappels de disponibilités (V5) créés aujourd'hui par `rappels_disponibilites()`. Un
 * rappel déjà lu dans l'app n'est pas envoyé. Appelée par la tâche quotidienne de Vercel.
 */
export async function pousserRappelsDispos(
  maintenant: Date = new Date(),
): Promise<{ actif: boolean; rappels: number; appareils: number }> {
  const admin = clientAdmin();
  if (!admin || !vapidConfig()) return { actif: false, rappels: 0, appareils: 0 };

  const depuis = new Date(maintenant.getTime() - RAPPELS_DEPUIS_MS).toISOString();
  const rappels = await lireTout((de, a) =>
    admin
      .from("notifications")
      .select("utilisateur_id, contenu")
      .eq("type", "rappel_dispos")
      .eq("lu", false)
      .gte("date_creation", depuis)
      .order("id")
      .range(de, a),
  );

  // Tous les rappels d'un même jour ont le même texte.
  const parTexte = new Map<string, string[]>();
  for (const r of rappels) {
    const ids = parTexte.get(r.contenu);
    if (ids) ids.push(r.utilisateur_id);
    else parTexte.set(r.contenu, [r.utilisateur_id]);
  }

  let appareils = 0;
  for (const [contenu, ids] of parTexte)
    for (let i = 0; i < ids.length; i += STARS_PAR_LOT)
      appareils += await envoyerAvecAdmin(
        admin,
        ids.slice(i, i + STARS_PAR_LOT),
        "rappel_dispos",
        contenu,
        "/star/disponibilites",
      );
  return { actif: true, rappels: rappels.length, appareils };
}

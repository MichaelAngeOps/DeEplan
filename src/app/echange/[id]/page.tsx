import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/layout";
import { Banner } from "@/components/ui";
import { AccepterEchange } from "@/components/calendrier/AccepterEchange";
import { getUser } from "@/lib/auth";
import { formatJour } from "@/lib/dates";
import { MESSAGE_REFUS, type EtatEchange } from "@/lib/echanges-shared";
import { journaliserErreur } from "@/lib/journal";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Shift à prendre — DeEplan" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * V6 — page ouverte depuis l'invitation « donner mon shift ». Le proxy envoie
 * d'abord vers la connexion si besoin, puis revient ici.
 */
export default async function EchangePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!(await getUser())) redirect(`/login?suite=/echange/${id}`);

  if (!UUID.test(id)) return <Message texte={MESSAGE_REFUS.introuvable} />;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("voir_echange_shift", {
    p_echange: id,
  });
  if (error) {
    journaliserErreur("echange/[id]", error);
    return (
      <Message
        texte="Impossible de charger l'invitation. Rechargez la page."
        ton="danger"
      />
    );
  }
  const e = data?.[0];
  if (!e) return <Message texte={MESSAGE_REFUS.introuvable} />;

  const etat = e.etat as EtatEchange;
  const jour = formatJour(e.date, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const horaire =
    e.heure_debut && e.heure_fin
      ? `${e.heure_debut.slice(0, 5)} – ${e.heure_fin.slice(0, 5)}`
      : "Horaire non précisé";
  const calendrier = `/star/calendrier?mois=${e.date.slice(0, 7)}`;

  return (
    <AuthShell
      heading="Shift à prendre"
      subheading={`${e.donneur_nom} vous propose son shift`}
    >
      <dl className="flex flex-col gap-3 rounded-sm bg-parchment p-4 text-caption">
        <Ligne label="Date">{jour}</Ligne>
        <Ligne label="Poste">{e.poste_nom}</Ligne>
        <Ligne label="Section">
          {e.section_nom} · {e.departement_nom}
        </Ligne>
        <Ligne label="Horaire">{horaire}</Ligne>
      </dl>

      <div className="mt-5">
        {etat === "en_attente" && e.est_donneur && (
          <Banner tone="info">{MESSAGE_REFUS.soi_meme}</Banner>
        )}
        {etat === "en_attente" && !e.est_donneur && (
          <AccepterEchange echangeId={id} calendrier={calendrier} />
        )}
        {etat === "accepte" && e.est_preneur && (
          <p
            role="status"
            className="rounded-sm bg-success/10 p-3 text-caption text-success"
          >
            Vous avez pris ce shift.{" "}
            <Link href={calendrier} className="font-semibold underline">
              Voir mon calendrier
            </Link>
          </p>
        )}
        {etat === "accepte" && !e.est_preneur && (
          <Banner tone="info">{MESSAGE_REFUS.deja_pris}</Banner>
        )}
        {etat === "annule" && (
          <Banner tone="info">{MESSAGE_REFUS.annule}</Banner>
        )}
        {etat === "expire" && (
          <Banner tone="info">{MESSAGE_REFUS.expire}</Banner>
        )}
        {etat === "invalide" && (
          <Banner tone="info">{MESSAGE_REFUS.invalide}</Banner>
        )}
      </div>
    </AuthShell>
  );
}

function Message({
  texte,
  ton = "info",
}: {
  texte: string;
  ton?: "info" | "danger";
}) {
  return (
    <AuthShell heading="Shift à prendre">
      <Banner tone={ton}>{texte}</Banner>
      <Link
        href="/apres-login"
        className="mt-4 block text-center text-fine font-semibold text-accent"
      >
        Retour à l&apos;application
      </Link>
    </AuthShell>
  );
}

function Ligne({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-fine text-ink-48">{label}</dt>
      <dd className="text-ink first-letter:uppercase">{children}</dd>
    </div>
  );
}

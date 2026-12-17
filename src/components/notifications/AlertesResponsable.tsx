import Link from "next/link";
import { ChevronRight, ClockAlert, TriangleAlert, UserPlus, UserX } from "lucide-react";
import { dateCourteFr } from "@/lib/dates";
import type { ConflitDispo, ShiftAConfirmer, ShiftAVenir } from "@/lib/data/dashboard";
import { ShiftAConfirmerLigne } from "./ShiftAConfirmerLigne";

/**
 * Ce que le responsable doit régler, en tête de ses notifications. Chaque alerte reste affichée
 * tant qu'elle n'est pas réglée ; sans alerte, rien ne s'affiche.
 */
export function AlertesResponsable({
  conflits,
  aConfirmer,
  aReattribuer,
  nbEnAttente,
}: {
  conflits: ConflitDispo[];
  aConfirmer: ShiftAConfirmer[];
  aReattribuer: ShiftAVenir[];
  nbEnAttente: number;
}) {
  if (conflits.length + aConfirmer.length + aReattribuer.length + nbEnAttente === 0)
    return null;

  return (
    <section aria-label="À régler" className="mt-4 flex max-w-[560px] flex-col gap-3">
      {aConfirmer.length > 0 && (
        <Bloc
          icon={<ClockAlert size={15} className="text-warning" />}
          titre="Statuts non confirmés depuis 24 h"
        >
          {aConfirmer.map((s) => (
            <ShiftAConfirmerLigne key={s.id} shift={s} />
          ))}
        </Bloc>
      )}

      {conflits.length > 0 && (
        <Bloc
          icon={<TriangleAlert size={15} className="text-danger" />}
          titre="Conflits de disponibilité non résolus"
        >
          {conflits.map((c) => (
            <Item key={c.planningId} date={c.date}>
              {c.starNom} est indisponible le {dateCourteFr(c.date)} mais planifié à {c.posteNom}.
            </Item>
          ))}
        </Bloc>
      )}

      {aReattribuer.length > 0 && (
        <Bloc
          icon={<UserX size={15} className="text-danger" />}
          titre="Shifts à réattribuer"
        >
          {aReattribuer.map((s) => (
            <Item key={s.id} date={s.date}>
              {s.starNom} n&apos;est plus dans la section : {s.posteNom}, le{" "}
              {dateCourteFr(s.date)}.
            </Item>
          ))}
        </Bloc>
      )}

      {nbEnAttente > 0 && (
        <Link
          href="/responsable/validations"
          className="flex items-center justify-between rounded-md border border-hairline bg-canvas px-3.5 py-3 transition-colors hover:border-accent"
        >
          <span className="flex items-center gap-2 text-caption-strong text-ink">
            <UserPlus size={15} className="text-accent" />
            Comptes en attente de validation
          </span>
          <span className="flex items-center gap-1 text-caption-strong text-accent">
            {nbEnAttente}
            <ChevronRight size={15} />
          </span>
        </Link>
      )}
    </section>
  );
}

function Bloc({
  icon,
  titre,
  children,
}: {
  icon: React.ReactNode;
  titre: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-md border border-danger/60 bg-danger/5 p-3">
      <h2 className="mb-1 flex items-center gap-2 text-caption-strong text-ink">
        {icon}
        {titre}
      </h2>
      <div className="pl-[23px]">{children}</div>
    </div>
  );
}

function Item({ date, children }: { date: string; children: React.ReactNode }) {
  return (
    <p className="border-b border-hairline py-2 text-fine leading-relaxed text-ink-48 last:border-0">
      {children}{" "}
      <Link
        href={`/responsable/planning?mois=${date.slice(0, 7)}`}
        className="font-semibold text-accent"
      >
        Ouvrir le planning
      </Link>
    </p>
  );
}

import { LogoMark } from "@/components/Logo";
import { Skeleton } from "@/components/ui";
import { cn } from "@/lib/cn";

/*
 * Briques des écrans de chargement (`loading.tsx`, prompt §4).
 * Le titre de la page s'affiche tout de suite en vrai texte ; seul le contenu
 * qui dépend des données est remplacé par des blocs gris à sa forme, pour que
 * la page ne « saute » pas à l'arrivée des données.
 */

/** Zone annoncée « Chargement » aux lecteurs d'écran. */
export function ZoneChargement({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">Chargement…</span>
      {children}
    </div>
  );
}

type Niveau = "responsable" | "star";

/** Titre réel de la page, aux styles des pages de chaque espace. */
export function TitreChargement({
  titre,
  sousTitre,
  niveau = "responsable",
}: {
  titre: string;
  sousTitre?: string;
  niveau?: Niveau;
}) {
  return niveau === "responsable" ? (
    <div aria-hidden>
      <p className="font-display text-[28px] font-semibold leading-tight tracking-[-0.4px] text-ink">
        {titre}
      </p>
      {sousTitre && <p className="mt-1 text-body text-ink-48">{sousTitre}</p>}
    </div>
  ) : (
    <div aria-hidden>
      <p className="font-display text-[20px] font-semibold tracking-[-0.3px] text-ink">
        {titre}
      </p>
      {sousTitre && <p className="mt-1 text-caption text-ink-48">{sousTitre}</p>}
    </div>
  );
}

/** Liste de lignes (cartes, notifications, comptes, annonces). */
export function ListeChargement({
  nombre = 4,
  hauteur = "h-16",
  className,
}: {
  nombre?: number;
  hauteur?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {Array.from({ length: nombre }, (_, i) => (
        <Skeleton key={i} className={cn("w-full rounded-lg", hauteur)} />
      ))}
    </div>
  );
}

/** Calendrier mensuel (7 colonnes) du star. */
export function CalendrierChargement({ className }: { className?: string }) {
  return (
    <div className={cn("max-w-[560px]", className)}>
      <div className="mb-1.5 grid grid-cols-7 gap-1.5">
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} className="mx-auto h-3 w-4" />
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: 35 }, (_, i) => (
          <Skeleton key={i} className="aspect-square w-full rounded-sm" />
        ))}
      </div>
    </div>
  );
}

/** Barre « mois précédent / suivant » et légende. */
export function NavMoisChargement({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-5 gap-y-3", className)}>
      <Skeleton className="h-8 w-48 rounded-pill" />
      <Skeleton className="h-4 w-56" />
    </div>
  );
}

/** Grille de planification : postes en lignes, jours en colonnes. */
export function GrilleChargement() {
  return (
    <div className="mt-4 max-w-full overflow-hidden rounded-lg border border-hairline bg-canvas">
      <div className="flex gap-1.5 border-b border-hairline px-3.5 py-2.5">
        <Skeleton className="h-4 w-[160px] flex-none" />
        {Array.from({ length: 31 }, (_, i) => (
          <Skeleton key={i} className="h-6 w-[28px] flex-none" />
        ))}
      </div>
      {Array.from({ length: 8 }, (_, ligne) => (
        <div key={ligne} className="flex gap-1.5 border-b border-hairline px-3.5 py-2 last:border-b-0">
          <Skeleton className="h-5 w-[160px] flex-none" />
          {Array.from({ length: 31 }, (_, i) => (
            <Skeleton key={i} className="h-5 w-[28px] flex-none" />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Carte blanche avec un titre en attente et quelques lignes. */
export function CarteChargement({
  lignes = 3,
  className,
}: {
  lignes?: number;
  className?: string;
}) {
  return (
    <div className={cn("rounded-lg border border-hairline bg-canvas p-5", className)}>
      <Skeleton className="h-4 w-1/3" />
      <div className="mt-4 flex flex-col gap-2.5">
        {Array.from({ length: lignes }, (_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    </div>
  );
}

/** Écrans hors espace (choix du rôle, compte en attente…), cadre d'AuthShell. */
export function ChargementAuth() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-parchment px-5 py-10 text-ink">
      <ZoneChargement className="w-full max-w-[420px] rounded-lg border border-hairline bg-canvas p-8 sm:p-9">
        <LogoMark width={40} height={40} className="mx-auto mb-4 text-ink" />
        <Skeleton className="mx-auto h-5 w-2/3" />
        <Skeleton className="mx-auto mt-2 h-3.5 w-1/2" />
        <div className="mt-6 flex flex-col gap-3">
          <Skeleton className="h-11 w-full rounded-md" />
          <Skeleton className="h-11 w-full rounded-md" />
        </div>
      </ZoneChargement>
    </div>
  );
}

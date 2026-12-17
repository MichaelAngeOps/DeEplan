"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { CalendarDays, CalendarCheck, WifiOff } from "lucide-react";
import { CalendrierStar } from "@/components/calendrier/CalendrierStar";
import { DisponibilitesClient } from "@/components/disponibilites/DisponibilitesClient";
import { LogoWordmark } from "@/components/Logo";
import { Button, Spinner } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatInstant, moisCourant } from "@/lib/dates";
import {
  cibleSure,
  lireCopie,
  lireCopieBrute,
  type CopieHorsLigne,
} from "@/lib/hors-ligne";

const ESSAI_MS = 15_000;
const ONGLETS = [
  { chemin: "/star/calendrier", label: "Calendrier", icon: CalendarDays },
  { chemin: "/star/disponibilites", label: "Disponibilités", icon: CalendarCheck },
] as const;
type Chemin = (typeof ONGLETS)[number]["chemin"];

const sansAbonnement = () => () => {};

/** Page voulue au moment de la coupure (paramètre `cible`, posé par le service worker). */
const lireCible = () =>
  cibleSure(new URLSearchParams(location.search).get("cible"), location.origin);

/** Vrai si le site répond : `navigator.onLine` seul ne suffit pas (Wi-Fi sans internet). */
async function siteJoignable(): Promise<boolean> {
  try {
    const res = await fetch("/manifest.json", { method: "HEAD", cache: "no-store" });
    return res.ok;
  } catch {
    return false;
  }
}

export function HorsLigne() {
  // `undefined` pendant le rendu statique : l'appareil n'est pas encore connu.
  const brut = useSyncExternalStore<string | null | undefined>(
    sansAbonnement,
    lireCopieBrute,
    () => undefined,
  );
  const cible = useSyncExternalStore<string | undefined>(
    sansAbonnement,
    lireCible,
    () => undefined,
  );
  const [choix, setChoix] = useState<Chemin | null>(null);
  const [essai, setEssai] = useState(false);

  const surDispos = cible?.startsWith("/star/disponibilites") ?? false;
  const onglet: Chemin = choix ?? (surDispos ? ONGLETS[1].chemin : ONGLETS[0].chemin);
  // Au retour du réseau : l'onglet choisi ici, sinon la page demandée au départ.
  const retour = choix ?? cible;

  const reconnecter = useCallback(async () => {
    if (!retour) return;
    if (await siteJoignable()) location.replace(retour);
  }, [retour]);

  useEffect(() => {
    void reconnecter();
    const auRetour = () => void reconnecter();
    window.addEventListener("online", auRetour);
    const minuterie = setInterval(auRetour, ESSAI_MS);
    return () => {
      window.removeEventListener("online", auRetour);
      clearInterval(minuterie);
    };
  }, [reconnecter]);

  async function reessayer() {
    setEssai(true);
    await reconnecter();
    setEssai(false);
  }

  if (brut === undefined)
    return (
      <div className="flex min-h-screen items-center justify-center bg-parchment">
        <Spinner />
      </div>
    );

  const copie = lireCopie(brut);
  const bouton = (
    <Button size="sm" variant="secondary" onClick={reessayer} disabled={essai}>
      {essai ? "Reconnexion…" : "Réessayer"}
    </Button>
  );

  if (!copie)
    return (
      <main className="flex min-h-screen items-center justify-center bg-parchment p-5 text-ink">
        <div className="w-full max-w-[420px] rounded-lg border border-hairline bg-canvas px-8 py-9 text-center">
          <WifiOff size={28} className="mx-auto mb-4 text-accent" />
          <h1 className="font-display text-[20px] font-semibold tracking-[-0.3px]">
            Pas de connexion
          </h1>
          <p className="mb-5 mt-2 text-caption text-ink-80">
            Vérifiez votre connexion internet : DeEplan se reconnectera tout seul.
          </p>
          {bouton}
        </div>
      </main>
    );

  return (
    <div className="flex min-h-screen flex-col bg-parchment text-ink">
      <header className="flex items-center justify-between gap-3 border-b border-hairline bg-canvas px-6 py-3">
        <LogoWordmark width={121} height={28} />
        {bouton}
      </header>
      <p
        role="status"
        className="flex items-center gap-2.5 border-b border-hairline bg-warning/10 px-6 py-2.5 text-caption"
      >
        <WifiOff size={15} className="flex-none text-warning" />
        <span>
          Hors ligne, données du{" "}
          {formatInstant(copie.enregistreLe, { day: "numeric", month: "long" })} à{" "}
          {formatInstant(copie.enregistreLe, { hour: "2-digit", minute: "2-digit" })}
        </span>
      </p>
      <nav className="flex gap-2 px-6 pt-5" aria-label="Pages disponibles hors ligne">
        {ONGLETS.map(({ chemin, label, icon: Icon }) => (
          <button
            key={chemin}
            type="button"
            aria-pressed={onglet === chemin}
            onClick={() => setChoix(chemin)}
            className={cn(
              "flex items-center gap-2 rounded-pill border px-4 py-2 text-[13px] font-semibold",
              onglet === chemin
                ? "border-accent bg-accent text-white"
                : "border-hairline bg-canvas text-ink",
            )}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </nav>
      <main className="p-6">
        {onglet === ONGLETS[0].chemin ? (
          <CalendrierHorsLigne copie={copie} />
        ) : (
          <DisponibilitesClient
            dispos={copie.dispos}
            joursAvecShift={Object.keys(copie.shifts)}
            moisEditables={copie.moisDispos}
            lectureSeule
          />
        )}
      </main>
    </div>
  );
}

function CalendrierHorsLigne({ copie }: { copie: CopieHorsLigne }) {
  const liste = copie.moisCalendrier;
  const [index, setIndex] = useState(() => {
    const { annee, mois } = moisCourant();
    const i = liste.findIndex((m) => m.annee === annee && m.mois === mois);
    // Copie plus vieille que les mois couverts : le dernier mois connu.
    return i === -1 ? liste.length - 1 : i;
  });
  const { annee, mois } = liste[index];
  const prefixe = `${annee}-${String(mois).padStart(2, "0")}-`;
  const shifts = Object.fromEntries(
    Object.entries(copie.shifts).filter(([date]) => date.startsWith(prefixe)),
  );

  return (
    <CalendrierStar
      annee={annee}
      mois={mois}
      shifts={shifts}
      horsLigne={{
        changerMois: (n) => setIndex((i) => i + n),
        precedent: index > 0,
        suivant: index < liste.length - 1,
      }}
    />
  );
}

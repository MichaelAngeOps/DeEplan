"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";
import { CalendrierStar } from "@/components/calendrier/CalendrierStar";
import { LogoWordmark } from "@/components/Logo";
import { Avatar, Button, Card, Spinner } from "@/components/ui";
import { aujourdhuiISO, formatJour, moisCourant } from "@/lib/dates";
import {
  cibleSure,
  espaceAAfficher,
  lireCopie,
  lireCopieBrute,
  type CopieDe,
} from "@/lib/hors-ligne";
import { horaireLisible } from "@/lib/planning-shared";

const ESSAI_MS = 15_000;

const sansAbonnement = () => () => {};
const pasEncore = () => undefined;
const lireStar = () => lireCopieBrute("star");
const lireResponsable = () => lireCopieBrute("responsable");

/** Page voulue au moment de la coupure (paramètre `cible`, posé par le service worker). */
const lireCible = () =>
  cibleSure(new URLSearchParams(location.search).get("cible"), location.origin);

/** Valeur de l'appareil ; `undefined` pendant le rendu statique. */
function useAppareil<T extends string | null>(lire: () => T): T | undefined {
  return useSyncExternalStore<T | undefined>(sansAbonnement, lire, pasEncore);
}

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
  const brutStar = useAppareil(lireStar);
  const brutResponsable = useAppareil(lireResponsable);
  const cible = useAppareil(lireCible);
  const [essai, setEssai] = useState(false);

  const reconnecter = useCallback(async () => {
    if (cible && (await siteJoignable())) location.replace(cible);
  }, [cible]);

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

  if (cible === undefined || brutStar === undefined || brutResponsable === undefined)
    return (
      <div className="flex min-h-screen items-center justify-center bg-parchment">
        <Spinner />
      </div>
    );

  const star = lireCopie(brutStar, "star");
  const responsable = lireCopie(brutResponsable, "responsable");
  const espace = espaceAAfficher(cible, { star, responsable });
  const bouton = (
    <Button size="sm" variant="secondary" onClick={reessayer} disabled={essai}>
      {essai ? "Reconnexion…" : "Réessayer"}
    </Button>
  );

  if (!espace)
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
        Hors ligne
      </p>
      <main className="p-6">
        {espace === "star" && star && <CalendrierHorsLigne copie={star} />}
        {espace === "responsable" && responsable && (
          <StarsDuJourHorsLigne copie={responsable} />
        )}
      </main>
    </div>
  );
}

function CalendrierHorsLigne({ copie }: { copie: CopieDe<"star"> }) {
  const liste = copie.mois;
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

function StarsDuJourHorsLigne({ copie }: { copie: CopieDe<"responsable"> }) {
  const aujourdhui = aujourdhuiISO();
  // Absent : l'app n'a pas été ouverte avec internet depuis trop longtemps.
  const stars = copie.jours[aujourdhui];

  return (
    <>
      <h1 className="font-display text-[28px] font-semibold leading-tight tracking-[-0.4px] text-ink">
        Tableau de bord
      </h1>
      <p className="mb-6 mt-1 text-body capitalize text-ink-48">
        {formatJour(aujourdhui, {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
      </p>
      <Card title="Stars de service aujourd'hui" className="max-w-[760px]">
        {!stars ? (
          <p className="text-caption text-ink-48">
            Liste indisponible hors ligne. Reconnectez-vous pour la voir.
          </p>
        ) : stars.length === 0 ? (
          <p className="text-caption text-ink-48">
            Personne n&apos;est de service aujourd&apos;hui.
          </p>
        ) : (
          stars.map((s) => (
            <div
              key={s.id}
              className="flex items-center gap-3.5 border-b border-hairline py-3.5 last:border-0"
            >
              <Avatar name={s.starNom ?? "?"} size="md" />
              <div className="min-w-0 flex-1">
                <p className="text-caption-strong text-ink">{s.starNom ?? "Star retiré"}</p>
                <p className="text-fine text-ink-48">
                  {s.sectionNom} · {s.posteNom} · {horaireLisible(s.heureDebut, s.heureFin)}
                </p>
              </div>
            </div>
          ))
        )}
      </Card>
    </>
  );
}

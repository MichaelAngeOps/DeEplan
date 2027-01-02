"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import {
  APPARENCES,
  CLE_APPARENCE,
  choisirApparence,
  lireApparence,
  type Apparence,
} from "@/lib/apparence";
import { cn } from "@/lib/cn";

const ICONES: Record<Apparence, typeof Sun> = { auto: Monitor, clair: Sun, sombre: Moon };

function lireChoix(): Apparence {
  try {
    return lireApparence(localStorage.getItem(CLE_APPARENCE));
  } catch {
    return "auto"; // stockage refusé
  }
}

/** Relit le choix quand il change ici (script d'apparence) ou dans un autre onglet. */
function abonner(relire: () => void) {
  window.addEventListener("deeplan:apparence", relire);
  window.addEventListener("storage", relire);
  return () => {
    window.removeEventListener("deeplan:apparence", relire);
    window.removeEventListener("storage", relire);
  };
}

/** Choix Automatique / Clair / Sombre, gardé sur cet appareil (Mon compte). */
export function ChoixApparence() {
  // null côté serveur : aucun bouton allumé plutôt qu'un mauvais, le temps de lire l'appareil.
  const choix = useSyncExternalStore<Apparence | null>(abonner, lireChoix, () => null);

  return (
    <section className="rounded-lg border border-hairline bg-canvas p-5">
      <h2 id="titre-apparence" className="text-caption-strong text-ink">
        Apparence
      </h2>
      <div
        role="radiogroup"
        aria-labelledby="titre-apparence"
        className="mt-3 grid grid-cols-3 gap-1 rounded-pill bg-parchment p-1"
      >
        {APPARENCES.map(({ valeur, libelle }) => {
          const Icone = ICONES[valeur];
          const actif = choix === valeur;
          return (
            <button
              key={valeur}
              type="button"
              role="radio"
              aria-checked={actif}
              onClick={() => {
                choisirApparence(valeur);
              }}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-pill px-2 py-2 text-[12.5px] font-semibold transition duration-fast ease-smooth active:scale-press",
                actif ? "bg-canvas text-ink shadow-[0_1px_3px_rgba(0,0,0,0.15)]" : "text-ink-48 hover:text-ink",
              )}
            >
              <Icone size={15} aria-hidden="true" />
              {libelle}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-fine text-ink-48">
        « Automatique » suit le réglage de votre téléphone ou de votre ordinateur. Ce choix vaut
        pour cet appareil.
      </p>
    </section>
  );
}

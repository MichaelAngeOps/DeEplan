"use client";

import { useId, useState } from "react";
import { Check, Circle, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  exigencesMotDePasse,
  forceMotDePasse,
  type ContexteMotDePasse,
  type Force,
} from "@/lib/mot-de-passe";

const FORCE: Record<Force, { libelle: string; barres: number; couleur: string }> = {
  faible: { libelle: "Faible", barres: 1, couleur: "bg-danger" },
  moyen: { libelle: "Moyen", barres: 2, couleur: "bg-warning" },
  bon: { libelle: "Bon", barres: 3, couleur: "bg-success" },
  solide: { libelle: "Solide", barres: 4, couleur: "bg-success" },
};

export interface ChampMotDePasseProps {
  id: string;
  label: string;
  value: string;
  onChange: (valeur: string) => void;
  /** Nom et e-mail de la personne, que le mot de passe ne doit pas contenir. */
  contexte?: ContexteMotDePasse;
}

/** Nouveau mot de passe (S1) : affichage facultatif, exigences et force en direct. */
export function ChampMotDePasse({ id, label, value, onChange, contexte }: ChampMotDePasseProps) {
  const [visible, setVisible] = useState(false);
  const idAide = useId();
  const exigences = exigencesMotDePasse(value, contexte);
  const force = FORCE[forceMotDePasse(value, contexte)];

  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="mb-1.5 text-[12px] font-semibold text-ink-80">
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="••••••••••"
          aria-describedby={idAide}
          className="pr-11"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-48 hover:text-ink"
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>

      <div id={idAide} className="mt-2 flex flex-col gap-1.5">
        {value && (
          <div className="flex items-center gap-2" aria-live="polite">
            <div className="flex flex-1 gap-1" aria-hidden>
              {[1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className={cn(
                    "h-1 flex-1 rounded-full",
                    i <= force.barres ? force.couleur : "bg-hairline",
                  )}
                />
              ))}
            </div>
            <span className="w-14 text-right text-fine font-semibold text-ink-80">
              {force.libelle}
            </span>
          </div>
        )}
        <ul className="flex flex-col gap-1">
          {exigences.map((e) => (
            <li
              key={e.libelle}
              className={cn(
                "flex items-start gap-1.5 text-fine",
                e.ok ? "text-success" : "text-ink-48",
              )}
            >
              {e.ok ? (
                <Check size={13} aria-hidden className="mt-[2px] flex-none" />
              ) : (
                <Circle size={10} aria-hidden className="mx-[1.5px] mt-[3.5px] flex-none" />
              )}
              <span>
                {e.libelle}
                <span className="sr-only">{e.ok ? " : respecté" : " : non respecté"}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

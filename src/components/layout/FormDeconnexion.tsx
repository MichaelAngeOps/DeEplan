"use client";

import { deconnexion } from "@/lib/actions/auth";
import { effacerCopie } from "@/lib/hors-ligne";

/** Formulaire de déconnexion : efface aussi la copie hors ligne gardée sur l'appareil. */
export function FormDeconnexion({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <form action={deconnexion} onSubmit={effacerCopie} className={className}>
      {children}
    </form>
  );
}

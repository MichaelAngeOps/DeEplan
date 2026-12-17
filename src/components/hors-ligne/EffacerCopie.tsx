"use client";

import { useEffect } from "react";
import { effacerCopie } from "@/lib/hors-ligne";

/** Efface la copie hors ligne à l'affichage (compte qui n'a plus accès à l'espace star). */
export function EffacerCopie() {
  useEffect(() => effacerCopie(), []);
  return null;
}

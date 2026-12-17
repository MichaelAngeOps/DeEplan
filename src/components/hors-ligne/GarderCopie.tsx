"use client";

import { useEffect } from "react";
import {
  enregistrerCopie,
  lireCopie,
  surDemandeDeCopie,
  type EspaceCopie,
} from "@/lib/hors-ligne";

/** Délai minimal entre deux copies au retour sur l'app. */
const INTERVALLE_MS = 60_000;

/**
 * En ligne : garde sur l'appareil la copie pour la consultation hors ligne, et
 * prépare la page `/hors-ligne` dans le service worker. Silencieux : un échec laisse la copie
 * précédente en place.
 */
export function GarderCopie({ espace }: { espace: EspaceCopie }) {
  useEffect(() => {
    const abandon = new AbortController();
    let derniere = 0;
    let numero = 0;

    async function copier() {
      derniere = Date.now();
      const n = ++numero;
      try {
        // `manual` : une session expirée redirige vers la connexion, ce n'est pas une copie.
        const res = await fetch(`/${espace}/copie-hors-ligne`, {
          cache: "no-store",
          redirect: "manual",
          signal: abandon.signal,
        });
        if (!res.ok) return;
        const copie = lireCopie(await res.text(), espace);
        // Seule la demande la plus récente compte.
        if (copie && n === numero && !abandon.signal.aborted) enregistrerCopie(copie);
      } catch {
        // Pas de réseau, ou page quittée.
      }
    }

    const auRetour = () => {
      if (document.visibilityState === "visible" && Date.now() - derniere > INTERVALLE_MS)
        void copier();
    };

    void copier();
    const arreterDemandes = surDemandeDeCopie(() => void copier());
    document.addEventListener("visibilitychange", auRetour);
    window.addEventListener("online", copier);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then((reg) => reg.active?.postMessage({ type: "preparer-hors-ligne" }))
        .catch(() => {});
    }

    return () => {
      abandon.abort();
      arreterDemandes();
      document.removeEventListener("visibilitychange", auRetour);
      window.removeEventListener("online", copier);
    };
  }, [espace]);

  return null;
}

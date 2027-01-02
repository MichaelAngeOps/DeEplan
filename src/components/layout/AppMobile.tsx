"use client";

import { useEffect } from "react";
import { cheminRetourConnexion, pontMobile } from "@/lib/app-mobile";

/** Vrai une fois les écoutes posées : elles durent autant que la page. */
let pret = false;

/**
 * Apps Android et iOS : retour de la connexion Google, bouton « retour », et heure et batterie
 * lisibles (claires en mode sombre, foncées en mode clair). Rien ailleurs.
 */
export function AppMobile() {
  useEffect(() => {
    const pont = pontMobile();
    if (!pont || pret) return;
    pret = true;
    const { App, Browser, SystemBars } = pont.Plugins;

    // « DARK » = contenu clair pour fond sombre (vocabulaire de Capacitor).
    const barres = (sombre: boolean) =>
      void SystemBars?.setStyle({ style: sombre ? "DARK" : "LIGHT" }).catch(() => {});
    barres(document.documentElement.classList.contains("dark"));
    window.addEventListener("deeplan:apparence", (e) =>
      barres((e as CustomEvent<{ sombre: boolean }>).detail.sombre),
    );

    App.addListener("appUrlOpen", ({ url }) => {
      const chemin = cheminRetourConnexion(url);
      if (!chemin) return;
      // iOS : ferme la fenêtre de connexion. Sans effet sur Android.
      void Browser.close().catch(() => {});
      window.location.replace(chemin);
    });

    // Android : page précédente, ou mise en arrière-plan sur la première page.
    App.addListener("backButton", ({ canGoBack }) => {
      if (canGoBack) window.history.back();
      else void App.minimizeApp();
    });
  }, []);

  return null;
}

// Partagé client. Mode clair / sombre : choix gardé sur l'appareil (pas dans le compte), appliqué
// avant le premier affichage par le script de src/app/layout.tsx, pour éviter un flash blanc.

export type Apparence = "auto" | "clair" | "sombre";

export const APPARENCES: { valeur: Apparence; libelle: string }[] = [
  { valeur: "auto", libelle: "Automatique" },
  { valeur: "clair", libelle: "Clair" },
  { valeur: "sombre", libelle: "Sombre" },
];

export const CLE_APPARENCE = "deeplan.apparence";

/** Couleur de la barre du navigateur (et du haut de l'écran sur téléphone), comme le fond des pages. */
export const COULEUR_BARRE = { clair: "#f5f5f7", sombre: "#0e0e10" } as const;

export function lireApparence(brut: string | null | undefined): Apparence {
  return brut === "clair" || brut === "sombre" ? brut : "auto";
}

/** Sombre ou non, selon le choix et, en automatique, le réglage du téléphone ou de l'ordinateur. */
export function estSombre(choix: Apparence, systemeSombre: boolean): boolean {
  return choix === "sombre" || (choix === "auto" && systemeSombre);
}

/**
 * Script lancé dans <head>, avant l'affichage. Autonome (pas d'import) : il est copié tel quel
 * dans la page. Il pose la classe « dark », la couleur de la barre du navigateur, et suit le
 * réglage du système tant que le choix est « Automatique », et un choix fait dans un autre onglet.
 */
export const SCRIPT_APPARENCE = `(function(){try{
var cle=${JSON.stringify(CLE_APPARENCE)},barre=${JSON.stringify(COULEUR_BARRE)};
var m=window.matchMedia("(prefers-color-scheme: dark)");
function appliquer(){var c=null;try{c=localStorage.getItem(cle)}catch(e){}
var s=c==="sombre"||(c!=="clair"&&m.matches);var h=document.documentElement;
h.classList.toggle("dark",s);
var t=document.querySelector('meta[name="theme-color"]');
if(!t){t=document.createElement("meta");t.name="theme-color";document.head.appendChild(t)}
t.content=s?barre.sombre:barre.clair;
window.dispatchEvent(new CustomEvent("deeplan:apparence",{detail:{sombre:s}}));}
window.__deeplanApparence=appliquer;appliquer();
m.addEventListener&&m.addEventListener("change",appliquer);
window.addEventListener("storage",function(e){if(e.key===cle)appliquer()});
}catch(e){}})();`;

declare global {
  interface Window {
    /** Réapplique le mode après un changement de choix (défini par SCRIPT_APPARENCE). */
    __deeplanApparence?: () => void;
  }
}

/** Enregistre le choix sur cet appareil et l'applique tout de suite. */
export function choisirApparence(choix: Apparence) {
  try {
    if (choix === "auto") localStorage.removeItem(CLE_APPARENCE);
    else localStorage.setItem(CLE_APPARENCE, choix);
  } catch {
    // Stockage refusé (navigation privée stricte) : le choix vaut pour cette page seulement.
    document.documentElement.classList.toggle(
      "dark",
      estSombre(choix, window.matchMedia("(prefers-color-scheme: dark)").matches),
    );
    return;
  }
  window.__deeplanApparence?.();
}

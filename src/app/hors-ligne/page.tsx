import { HorsLigne } from "@/components/hors-ligne/HorsLigne";

export const metadata = { title: "Hors ligne — DeEplan" };

/**
 * Page statique, gardée par le service worker (`public/sw.js`) et affichée quand le réseau
 * manque. Elle ne contient aucune donnée : tout vient de la copie gardée sur l'appareil.
 */
export default function HorsLignePage() {
  return <HorsLigne />;
}

import { getAcces } from "@/lib/auth";
import { getStarsDeServiceParJour } from "@/lib/data/dashboard";
import { aujourdhuiISO, joursSuivants } from "@/lib/dates";
import { repondreCopie } from "@/lib/hors-ligne-serveur";

/**
 * Stars de service gardés sur l'appareil du responsable. Hors ligne, seul le jour même s'affiche ;
 * deux semaines sont gardées pour que l'écran reste juste sans avoir ouvert l'app le matin.
 */
const NB_JOURS = 14;

export async function GET() {
  return repondreCopie("responsable/copie-hors-ligne", async () => {
    const acces = await getAcces();
    if (!acces?.estResponsable || !acces.departementId) return null;

    const jours = joursSuivants(aujourdhuiISO(), NB_JOURS);
    const parJour = await getStarsDeServiceParJour(
      acces.departementId,
      jours[0],
      jours[jours.length - 1],
    );
    return {
      espace: "responsable",
      // Une liste vide veut dire « personne » ; un jour absent, « pas dans la copie ».
      jours: Object.fromEntries(jours.map((j) => [j, parJour[j] ?? []])),
    };
  });
}

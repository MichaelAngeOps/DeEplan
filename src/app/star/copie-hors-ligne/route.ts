import { getAcces, getUser } from "@/lib/auth";
import { getShiftsStar } from "@/lib/data/calendrier-star";
import { moisCourant, moisDecale, ym } from "@/lib/dates";
import { repondreCopie } from "@/lib/hors-ligne-serveur";

/** Calendrier du star gardé sur son appareil : du mois précédent aux deux mois suivants. */
export async function GET() {
  return repondreCopie("star/copie-hors-ligne", async () => {
    const user = await getUser();
    const acces = await getAcces();
    if (!user || acces?.star?.statut !== "valide") return null;

    const { annee, mois } = moisCourant();
    return {
      espace: "star",
      mois: [-1, 0, 1, 2].map((n) => ym(annee, mois + n)),
      shifts: await getShiftsStar(
        user.id,
        moisDecale(annee, mois, -1),
        moisDecale(annee, mois, 3),
      ),
    };
  });
}

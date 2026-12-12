import { Banner } from "@/components/ui";
import { DisponibilitesClient } from "@/components/disponibilites/DisponibilitesClient";
import { journaliserErreur } from "@/lib/journal";
import { getUser } from "@/lib/auth";
import {
  getDisponibilites,
  getJoursAvecShift,
} from "@/lib/data/disponibilites";
import { moisCourant, moisDecale, premierDuMois } from "@/lib/dates";

export const metadata = { title: "Mes disponibilités — DeEplan" };

/**
 * Mois affichés : le mois courant et le suivant. Seul le mois en période de saisie (du 24 du mois
 * précédent au 5, V5) est modifiable ; le suivant est le seul qui puisse l'être à partir du 24.
 */
const NB_MOIS = 2;

export default async function DisponibilitesPage() {
  const user = await getUser();
  if (!user) return null; // le layout Star gère la redirection

  const { annee, mois } = moisCourant();

  const debut = premierDuMois(annee, mois);
  const fin = moisDecale(annee, mois, NB_MOIS);
  const moisEditables = Array.from({ length: NB_MOIS }, (_, i) => {
    const iso = moisDecale(annee, mois, i); // "YYYY-MM-01"
    const [a, m] = iso.split("-");
    return { annee: Number(a), mois: Number(m) };
  });

  let dispos;
  let joursAvecShift: string[];
  try {
    [dispos, joursAvecShift] = await Promise.all([
      getDisponibilites(user.id, debut, fin),
      getJoursAvecShift(user.id, debut, fin),
    ]);
  } catch (e) {
    journaliserErreur("star/disponibilites", e);
    return (
      <>
        <h2 className="font-display text-[20px] font-semibold tracking-[-0.3px] text-ink">
          Mes disponibilités
        </h2>
        <Banner tone="danger" className="mt-4 max-w-[520px]">
          Impossible de charger vos disponibilités. Rechargez la page.
        </Banner>
      </>
    );
  }

  return (
    <DisponibilitesClient
      dispos={dispos}
      joursAvecShift={joursAvecShift}
      moisEditables={moisEditables}
    />
  );
}

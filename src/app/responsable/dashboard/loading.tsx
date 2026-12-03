import { CarteChargement, TitreChargement, ZoneChargement } from "@/components/chargement/Squelettes";
import { Skeleton } from "@/components/ui";

export default function Chargement() {
  return (
    <ZoneChargement>
      <TitreChargement titre="Tableau de bord" />
      <Skeleton className="mt-2 h-4 w-48" />
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <CarteChargement lignes={4} />
        <CarteChargement lignes={3} />
      </div>
    </ZoneChargement>
  );
}

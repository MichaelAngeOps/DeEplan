import { ListeChargement, TitreChargement, ZoneChargement } from "@/components/chargement/Squelettes";
import { Skeleton } from "@/components/ui";

export default function Chargement() {
  return (
    <ZoneChargement>
      <TitreChargement
        titre="Annuaire des stars"
        sousTitre="Les stars rattachés aux sections de votre département."
      />
      <div className="mt-6 flex flex-wrap gap-3">
        <Skeleton className="h-10 w-56 rounded-md" />
        <Skeleton className="h-10 w-40 rounded-md" />
      </div>
      <ListeChargement nombre={6} hauteur="h-12" className="mt-4" />
    </ZoneChargement>
  );
}

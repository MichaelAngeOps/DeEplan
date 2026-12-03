import {
  CalendrierChargement,
  NavMoisChargement,
  TitreChargement,
  ZoneChargement,
} from "@/components/chargement/Squelettes";
import { Skeleton } from "@/components/ui";

export default function Chargement() {
  return (
    <ZoneChargement>
      <TitreChargement titre="Mes disponibilités" niveau="star" />
      <Skeleton className="mt-2 h-3.5 w-full max-w-[420px]" />
      <NavMoisChargement className="mt-5" />
      <CalendrierChargement className="mt-4 max-w-[520px]" />
    </ZoneChargement>
  );
}

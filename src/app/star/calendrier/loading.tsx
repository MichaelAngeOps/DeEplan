import {
  CalendrierChargement,
  NavMoisChargement,
  TitreChargement,
  ZoneChargement,
} from "@/components/chargement/Squelettes";

export default function Chargement() {
  return (
    <ZoneChargement>
      <TitreChargement titre="Mon calendrier" niveau="star" />
      <NavMoisChargement className="mt-4" />
      <CalendrierChargement className="mt-4" />
    </ZoneChargement>
  );
}

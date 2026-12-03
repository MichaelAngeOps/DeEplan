import { ListeChargement, TitreChargement, ZoneChargement } from "@/components/chargement/Squelettes";

export default function Chargement() {
  return (
    <ZoneChargement>
      <TitreChargement titre="Mes départements" niveau="star" />
      <ListeChargement nombre={2} hauteur="h-14" className="mt-4 max-w-[520px]" />
    </ZoneChargement>
  );
}

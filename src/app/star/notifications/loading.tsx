import { ListeChargement, TitreChargement, ZoneChargement } from "@/components/chargement/Squelettes";

export default function Chargement() {
  return (
    <ZoneChargement>
      <TitreChargement titre="Notifications" niveau="star" />
      <ListeChargement nombre={5} className="mt-4 max-w-[560px]" />
    </ZoneChargement>
  );
}

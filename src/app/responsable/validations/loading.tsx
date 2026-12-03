import { ListeChargement, TitreChargement, ZoneChargement } from "@/components/chargement/Squelettes";

export default function Chargement() {
  return (
    <ZoneChargement>
      <TitreChargement titre="Comptes en attente de validation" />
      <ListeChargement nombre={2} hauteur="h-40" className="mt-6 max-w-[720px]" />
    </ZoneChargement>
  );
}

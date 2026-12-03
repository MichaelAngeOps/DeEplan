import { ListeChargement, TitreChargement, ZoneChargement } from "@/components/chargement/Squelettes";

export default function Chargement() {
  return (
    <ZoneChargement>
      <TitreChargement
        titre="Structure du département"
        sousTitre="Organisez vos sections et les postes qui les composent."
      />
      <ListeChargement nombre={3} hauteur="h-32" className="mt-6 max-w-[820px]" />
    </ZoneChargement>
  );
}

import { ListeChargement, TitreChargement, ZoneChargement } from "@/components/chargement/Squelettes";

export default function Chargement() {
  return (
    <ZoneChargement>
      <TitreChargement
        titre="Annonces"
        sousTitre="Visibles par toutes les stars du département."
      />
      <ListeChargement nombre={3} hauteur="h-24" className="mt-6 max-w-[760px]" />
    </ZoneChargement>
  );
}

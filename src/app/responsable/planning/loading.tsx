import {
  GrilleChargement,
  NavMoisChargement,
  TitreChargement,
  ZoneChargement,
} from "@/components/chargement/Squelettes";

export default function Chargement() {
  return (
    <ZoneChargement>
      <TitreChargement
        titre="Planification mensuelle"
        sousTitre="Par section puis par poste, jour par jour."
      />
      <NavMoisChargement className="mt-6" />
      <GrilleChargement />
    </ZoneChargement>
  );
}

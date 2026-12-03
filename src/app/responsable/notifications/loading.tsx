import { ListeChargement, ZoneChargement } from "@/components/chargement/Squelettes";

export default function Chargement() {
  return (
    <ZoneChargement>
      <p aria-hidden className="font-display text-[24px] font-semibold tracking-[-0.3px] text-ink">
        Notifications
      </p>
      <ListeChargement nombre={5} className="mt-4 max-w-[560px]" />
    </ZoneChargement>
  );
}

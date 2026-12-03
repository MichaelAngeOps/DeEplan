import { CarteChargement, ZoneChargement } from "@/components/chargement/Squelettes";
import { Skeleton } from "@/components/ui";

export default function Chargement() {
  return (
    <ZoneChargement>
      <Skeleton className="h-4 w-36" />
      <div className="mt-4 flex items-center gap-4">
        <Skeleton className="h-14 w-14 flex-none rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-3.5 w-44" />
        </div>
      </div>
      <div className="mt-7 grid gap-5 md:grid-cols-2">
        <CarteChargement lignes={1} />
        <CarteChargement lignes={2} />
        <CarteChargement lignes={3} />
        <CarteChargement lignes={3} />
      </div>
    </ZoneChargement>
  );
}

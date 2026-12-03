import { ZoneChargement } from "@/components/chargement/Squelettes";
import { Skeleton } from "@/components/ui";

export default function Chargement() {
  return (
    <ZoneChargement className="flex max-w-[640px] flex-col gap-4">
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-28 w-full" />
    </ZoneChargement>
  );
}

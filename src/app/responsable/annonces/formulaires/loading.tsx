import { ZoneChargement } from "@/components/chargement/Squelettes";
import { Skeleton } from "@/components/ui";

export default function Chargement() {
  return (
    <ZoneChargement className="flex max-w-[760px] flex-col gap-4">
      <Skeleton className="h-9 w-2/3" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-40 w-full" />
    </ZoneChargement>
  );
}

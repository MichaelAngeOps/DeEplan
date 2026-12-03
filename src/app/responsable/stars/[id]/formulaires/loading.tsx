import { ZoneChargement } from "@/components/chargement/Squelettes";
import { Skeleton } from "@/components/ui";

export default function Chargement() {
  return (
    <ZoneChargement className="flex max-w-[760px] flex-col gap-4">
      <Skeleton className="h-9 w-2/3" />
      <Skeleton className="h-64 w-full" />
    </ZoneChargement>
  );
}

import { redirect } from "next/navigation";
import { AlertesResponsable } from "@/components/notifications/AlertesResponsable";
import { NotificationsClient } from "@/components/notifications/NotificationsClient";
import { PushToggle } from "@/components/notifications/PushToggle";
import { Banner } from "@/components/ui";
import { getAcces, getUser } from "@/lib/auth";
import {
  getConflitsDispo,
  getShiftsAConfirmer,
  getShiftsAReattribuer,
} from "@/lib/data/dashboard";
import { getNotifications } from "@/lib/data/notifications";
import { getNbComptesEnAttente } from "@/lib/data/validations";
import { journaliserErreur } from "@/lib/journal";
import { pushResponsableActif } from "@/lib/notify";

export const metadata = { title: "Notifications — DeEplan" };

/** Alertes du département ; `null` si elles n'ont pas pu être chargées. */
async function chargerAlertes(departementId: string) {
  try {
    const [conflits, aConfirmer, aReattribuer, nbEnAttente] = await Promise.all([
      getConflitsDispo(departementId),
      getShiftsAConfirmer(departementId),
      getShiftsAReattribuer(departementId),
      getNbComptesEnAttente(departementId),
    ]);
    return { conflits, aConfirmer, aReattribuer, nbEnAttente };
  } catch (e) {
    journaliserErreur("responsable/alertes", e);
    return null;
  }
}

export default async function NotificationsResponsablePage() {
  const user = await getUser();
  if (!user) redirect("/login");

  const departementId = (await getAcces())?.departementId;
  if (!departementId) redirect("/login");

  const chargementAlertes = chargerAlertes(departementId);
  let notifications;
  try {
    notifications = await getNotifications(user.id, "responsable");
  } catch (e) {
    journaliserErreur("responsable/notifications", e);
    return (
      <>
        <h1 className="font-display text-[24px] font-semibold tracking-[-0.3px] text-ink">
          Notifications
        </h1>
        <Banner tone="danger" className="mt-4 max-w-[560px]">
          Impossible de charger vos notifications. Rechargez la page.
        </Banner>
      </>
    );
  }

  const alertes = await chargementAlertes;

  return (
    <>
      <h1 className="font-display text-[24px] font-semibold tracking-[-0.3px] text-ink">
        Notifications
      </h1>
      {alertes ? (
        <AlertesResponsable {...alertes} />
      ) : (
        <Banner tone="danger" className="mt-4 max-w-[560px]">
          Impossible de charger les alertes. Rechargez la page.
        </Banner>
      )}
      {pushResponsableActif() && (
        <div className="mt-4 max-w-[560px]">
          <PushToggle />
        </div>
      )}
      <NotificationsClient notifications={notifications} espace="responsable" />
    </>
  );
}

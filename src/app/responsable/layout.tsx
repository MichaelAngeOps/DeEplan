import { redirect } from "next/navigation";
import { GarderCopie } from "@/components/hors-ligne/GarderCopie";
import { ResponsableShell } from "@/components/layout";
import { RealtimeNotifications } from "@/components/notifications/RealtimeNotifications";
import { getAcces, getUser, getUtilisateur, routePardefaut } from "@/lib/auth";
import { getNbAlertesARegler } from "@/lib/data/dashboard";
import { getNbNotificationsNonLues } from "@/lib/data/notifications";
import { getNbComptesEnAttente } from "@/lib/data/validations";

export default async function ResponsableLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const acces = await getAcces();
  if (!acces) redirect("/login");
  if (!acces.estResponsable) redirect(routePardefaut(acces));

  const u = await getUtilisateur();
  const nom = u ? `${u.prenom} ${u.nom}`.trim() : "Responsable";
  const cumuleStar = acces.star?.statut === "valide";
  const user = await getUser();
  const [nbNonLues, nbEnAttente, nbAlertes] = await Promise.all([
    user ? getNbNotificationsNonLues(user.id, "responsable") : 0,
    acces.departementId ? getNbComptesEnAttente(acces.departementId) : 0,
    acces.departementId ? getNbAlertesARegler(acces.departementId) : 0,
  ]);

  return (
    <ResponsableShell
      user={{ name: nom, role: "Responsable" }}
      profil={{
        autreEspace: cumuleStar
          ? { href: "/star/calendrier", label: "Passer à l'espace Star" }
          : undefined,
      }}
      badges={{ "/responsable/notifications": nbNonLues + nbAlertes }}
      badgesMenu={{ "/responsable/validations": nbEnAttente }}
    >
      {user && <RealtimeNotifications userId={user.id} />}
      <GarderCopie espace="responsable" />
      {children}
    </ResponsableShell>
  );
}

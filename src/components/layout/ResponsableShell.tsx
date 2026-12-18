import {
  RESPONSABLE_MENU,
  RESPONSABLE_NAV,
  RESPONSABLE_ONGLETS,
} from "@/lib/navigation";
import { EnteteMobile, type ProfilLiens } from "./MenuMobile";
import { MobileTabBar } from "./MobileTabBar";
import { ProfilFooter } from "./ProfilFooter";
import { Sidebar, type SidebarUser } from "./Sidebar";

export interface ResponsableShellProps {
  user: SidebarUser;
  /** Liens de profil (autre espace), dans la sidebar et le menu mobile. */
  profil: ProfilLiens;
  /** Pastilles de compteur par href (sidebar et barre d'onglets). */
  badges?: Record<string, number>;
  /** Pastilles du menu mobile seulement (ex. comptes en attente). */
  badgesMenu?: Record<string, number>;
  children: React.ReactNode;
}

/**
 * Squelette de l'espace Responsable, responsive :
 * - ≥ md : sidebar 248px + contenu (inchangé)
 * - < md : contenu (avatar du menu en haut à droite) + barre d'onglets flottante
 */
export function ResponsableShell({
  user,
  profil,
  badges,
  badgesMenu,
  children,
}: ResponsableShellProps) {
  return (
    <div className="flex min-h-screen bg-parchment text-ink">
      <Sidebar
        subtitle="Planning · Responsable"
        items={RESPONSABLE_NAV}
        user={user}
        width={248}
        footerExtra={<ProfilFooter {...profil} />}
        badges={badges}
        className="sticky top-0 hidden h-screen md:flex"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <main className="relative min-w-0 flex-1 px-5 pb-28 pt-6 md:pb-20 md:pt-9 lg:px-11">
          <EnteteMobile
            espace="responsable"
            user={user}
            menu={RESPONSABLE_MENU}
            badges={badgesMenu}
            profil={profil}
          />
          {children}
        </main>

        <MobileTabBar
          items={RESPONSABLE_NAV.filter((e) => RESPONSABLE_ONGLETS.includes(e.href))}
          badges={badges}
        />
      </div>
    </div>
  );
}

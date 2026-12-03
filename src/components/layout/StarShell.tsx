import { STAR_NAV } from "@/lib/navigation";
import { EnteteMobile, type ProfilLiens } from "./MenuMobile";
import { MobileTabBar } from "./MobileTabBar";
import { ProfilFooter } from "./ProfilFooter";
import { Sidebar, type SidebarUser } from "./Sidebar";

export interface StarShellProps {
  user: SidebarUser;
  /** Liens de profil (autre espace, rejoindre), dans la sidebar et le menu mobile. */
  profil: ProfilLiens;
  /** Pastilles de compteur par href (ex. `{ "/star/notifications": 3 }`). */
  badges?: Record<string, number>;
  children: React.ReactNode;
}

/**
 * Squelette de l'espace Star, responsive :
 * - ≥ md : sidebar 220px + contenu
 * - < md : en-tête (titre de la page, menu) + contenu + tab bar basse
 */
export function StarShell({ user, profil, badges, children }: StarShellProps) {
  return (
    <div className="flex min-h-screen bg-parchment text-ink">
      <Sidebar
        subtitle="Planning · Star"
        items={STAR_NAV}
        user={user}
        width={220}
        footerExtra={<ProfilFooter {...profil} />}
        badges={badges}
        className="sticky top-0 hidden h-screen md:flex"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <EnteteMobile espace="star" user={user} profil={profil} />

        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto p-6">{children}</main>

        <div className="sticky bottom-0 z-30 md:hidden">
          <MobileTabBar items={STAR_NAV} badges={badges} />
        </div>
      </div>
    </div>
  );
}

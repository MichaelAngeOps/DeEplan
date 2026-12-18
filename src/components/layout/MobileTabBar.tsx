import type { NavEntry } from "@/lib/navigation";
import { NavItem } from "./NavItem";

export interface MobileTabBarProps {
  items: NavEntry[];
  /** Pastilles de compteur par href. */
  badges?: Record<string, number>;
}

/**
 * Barre d'onglets basse sur téléphone : capsule blanche qui flotte au-dessus du
 * contenu, au-dessus de la barre d'accueil de l'iPhone. Le contenu de la page
 * réserve sa hauteur (`ESPACE_BARRE_ONGLETS`).
 */
export function MobileTabBar({ items, badges }: MobileTabBarProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(calc(env(safe-area-inset-bottom)-12px),12px)] z-30 px-4 md:hidden">
      <nav className="pointer-events-auto mx-auto flex max-w-[520px] gap-0.5 rounded-full border border-hairline bg-canvas/95 p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.12)] backdrop-blur-md">
        {items.map(({ href, shortLabel, icon: Icon }) => (
          <NavItem
            key={href}
            href={href}
            label={shortLabel}
            icon={<Icon size={21} />}
            variant="tab"
            badge={badges?.[href]}
          />
        ))}
      </nav>
    </div>
  );
}

/** Marge basse du contenu des espaces, sur téléphone, pour ne rien cacher sous la barre. */
export const ESPACE_BARRE_ONGLETS = "pb-28 md:pb-6";

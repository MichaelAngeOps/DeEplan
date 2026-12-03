import {
  Bell,
  Building2,
  CalendarDays,
  ClipboardList,
  Clock,
  FolderTree,
  LayoutDashboard,
  Megaphone,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavEntry {
  /** Segment de route (sous `/responsable` ou `/star`). */
  href: string;
  label: string;
  /** Libellé court pour la tab bar mobile. */
  shortLabel: string;
  icon: LucideIcon;
}

export const RESPONSABLE_NAV: NavEntry[] = [
  { href: "/responsable/dashboard", label: "Tableau de bord", shortLabel: "Bord", icon: LayoutDashboard },
  { href: "/responsable/planning", label: "Planification mensuelle", shortLabel: "Planning", icon: CalendarDays },
  { href: "/responsable/structure", label: "Structure", shortLabel: "Structure", icon: FolderTree },
  { href: "/responsable/stars", label: "Annuaire des stars", shortLabel: "Stars", icon: Users },
  { href: "/responsable/validations", label: "Comptes en attente", shortLabel: "En attente", icon: UserPlus },
  { href: "/responsable/annonces", label: "Annonces", shortLabel: "Annonces", icon: Megaphone },
  { href: "/responsable/notifications", label: "Notifications", shortLabel: "Notifs", icon: Bell },
];

export const STAR_NAV: NavEntry[] = [
  { href: "/star/calendrier", label: "Mon calendrier", shortLabel: "Calendrier", icon: CalendarDays },
  { href: "/star/disponibilites", label: "Mes disponibilités", shortLabel: "Dispos", icon: Clock },
  { href: "/star/mes-departements", label: "Mes départements", shortLabel: "Départs", icon: Building2 },
  { href: "/star/formulaires", label: "Formulaires", shortLabel: "Formulaires", icon: ClipboardList },
  { href: "/star/notifications", label: "Notifications", shortLabel: "Notifs", icon: Bell },
];

/** Onglets de la barre basse du responsable sur téléphone (suivi). */
export const RESPONSABLE_ONGLETS = [
  "/responsable/dashboard",
  "/responsable/planning",
  "/responsable/stars",
  "/responsable/notifications",
];

/** Entrées du responsable absentes de la barre basse : dans le menu mobile. */
export const RESPONSABLE_MENU = RESPONSABLE_NAV.map((e) => e.href).filter(
  (href) => !RESPONSABLE_ONGLETS.includes(href),
);

export type Espace = "responsable" | "star";

export const NAV_PAR_ESPACE: Record<Espace, NavEntry[]> = {
  responsable: RESPONSABLE_NAV,
  star: STAR_NAV,
};

/** Titre de la page courante pour l'en-tête mobile (entrée la plus précise). */
export function titrePage(pathname: string, espace: Espace): string {
  const entree = NAV_PAR_ESPACE[espace]
    .filter((e) => pathname === e.href || pathname.startsWith(e.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return entree?.label ?? "DeEplan";
}

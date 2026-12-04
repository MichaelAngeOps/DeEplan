"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, Building2, LogOut, UserRound, X } from "lucide-react";
import { Avatar } from "@/components/ui";
import { deconnexion } from "@/lib/actions/auth";
import { cn } from "@/lib/cn";
import { NAV_PAR_ESPACE, titrePage, type Espace } from "@/lib/navigation";
import type { SidebarUser } from "./Sidebar";

export interface ProfilLiens {
  /** « Passer à l'autre espace », si le compte cumule les deux rôles validés. */
  autreEspace?: { href: string; label: string };
  /** Lien « Rejoindre un département » (espace Star). */
  rejoindreDepartement?: boolean;
}

/**
 * En-tête des espaces sur téléphone (< md) : titre de la page courante et
 * bouton avatar qui ouvre le menu (pages hors barre d'onglets, autre espace,
 * déconnexion). Sur ordinateur, ces entrées sont dans la barre latérale.
 */
export function EnteteMobile({
  espace,
  user,
  menu = [],
  badges,
  profil,
}: {
  espace: Espace;
  user: SidebarUser;
  /** Hrefs des pages accessibles par le menu (hors barre d'onglets). */
  menu?: string[];
  badges?: Record<string, number>;
  profil: ProfilLiens;
}) {
  const pathname = usePathname();
  const [ouvert, setOuvert] = useState(false);
  const bouton = useRef<HTMLButtonElement>(null);
  const entrees = NAV_PAR_ESPACE[espace].filter((e) => menu.includes(e.href));
  const pastilleMenu = entrees.reduce((n, e) => n + (badges?.[e.href] ?? 0), 0);

  useEffect(() => {
    if (!ouvert) return;
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOuvert(false);
        bouton.current?.focus();
      }
    };
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, [ouvert]);

  const fermer = () => setOuvert(false);

  return (
    <header className="sticky top-0 z-40 flex flex-none items-center justify-between gap-3 border-b border-hairline bg-canvas px-5 py-3 md:hidden">
      <span className="truncate font-display text-[15px] font-semibold text-ink">
        {titrePage(pathname, espace)}
      </span>
      <button
        ref={bouton}
        type="button"
        onClick={() => setOuvert(true)}
        aria-haspopup="dialog"
        aria-expanded={ouvert}
        aria-label="Ouvrir le menu"
        className="relative flex-none rounded-full"
      >
        <Avatar name={user.name} size="sm" />
        {pastilleMenu > 0 && (
          <span className="absolute -right-1 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-accent px-1 text-[8px] font-bold text-white">
            {pastilleMenu > 9 ? "9+" : pastilleMenu}
          </span>
        )}
      </button>

      {ouvert && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end md:hidden">
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={fermer}
            className="absolute inset-0 bg-black/40"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="relative rounded-t-lg bg-canvas px-5 pb-8 pt-4 shadow-lg"
          >
            <div className="flex items-center gap-3 border-b border-hairline pb-4">
              <Avatar name={user.name} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-caption-strong text-ink">{user.name}</p>
                <p className="text-fine text-ink-48">{user.role}</p>
              </div>
              <button
                type="button"
                onClick={fermer}
                aria-label="Fermer le menu"
                className="rounded-full p-1.5 text-ink-48 hover:bg-parchment"
              >
                <X size={18} />
              </button>
            </div>

            <nav className="flex flex-col py-2">
              {entrees.map(({ href, label, icon: Icon }) => {
                const actif = pathname === href || pathname.startsWith(href + "/");
                const n = badges?.[href] ?? 0;
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={fermer}
                    aria-current={actif ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-sm px-2 py-3 text-[14px]",
                      actif ? "font-semibold text-accent" : "text-ink",
                    )}
                  >
                    <Icon size={18} className="flex-none" />
                    <span className="flex-1">{label}</span>
                    {n > 0 && (
                      <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                        {n > 9 ? "9+" : n}
                      </span>
                    )}
                  </Link>
                );
              })}
              {profil.autreEspace && (
                <Link
                  href={profil.autreEspace.href}
                  onClick={fermer}
                  className="flex items-center gap-3 rounded-sm px-2 py-3 text-[14px] text-ink"
                >
                  <ArrowLeftRight size={18} className="flex-none" />
                  {profil.autreEspace.label}
                </Link>
              )}
              {profil.rejoindreDepartement && (
                <Link
                  href="/star/mes-departements"
                  onClick={fermer}
                  className="flex items-center gap-3 rounded-sm px-2 py-3 text-[14px] text-ink"
                >
                  <Building2 size={18} className="flex-none" />
                  Rejoindre un département
                </Link>
              )}
              <Link
                href="/compte"
                onClick={fermer}
                className="flex items-center gap-3 rounded-sm px-2 py-3 text-[14px] text-ink"
              >
                <UserRound size={18} className="flex-none" />
                Mon compte
              </Link>
            </nav>

            <form action={deconnexion} className="border-t border-hairline pt-3">
              <button
                type="submit"
                className="flex w-full items-center gap-3 rounded-sm px-2 py-3 text-[14px] text-danger"
              >
                <LogOut size={18} className="flex-none" />
                Se déconnecter
              </button>
            </form>
          </div>
        </div>
      )}
    </header>
  );
}

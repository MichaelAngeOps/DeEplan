"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";

/**
 * Retour à la page d'où l'on vient (Mon compte, inscription, accueil…). Sans page
 * précédente (lien ouvert seul) : l'accueil, qui renvoie une personne connectée
 * dans son espace (proxy).
 */
export function LienRetour() {
  const router = useRouter();
  return (
    <Link
      href="/"
      onClick={(e) => {
        if (window.history.length > 1) {
          e.preventDefault();
          router.back();
        }
      }}
      className="flex w-fit items-center gap-1 text-caption font-semibold text-ink-48 hover:text-ink"
    >
      <ChevronLeft size={15} />
      Retour
    </Link>
  );
}

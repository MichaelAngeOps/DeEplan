import Link from "next/link";
import { CHEMIN_CONDITIONS } from "@/lib/conditions";
import { CHEMIN_CONFIDENTIALITE } from "@/lib/confidentialite";

/** Mention (conditions et confidentialité) affichée au-dessus du bouton qui crée le compte (M5, Loi 25). */
export function MentionConfidentialite() {
  return (
    <p className="text-center text-fine text-ink-48">
      En créant un compte, vous acceptez les{" "}
      <Link href={CHEMIN_CONDITIONS} target="_blank" className="font-semibold text-accent">
        conditions d&apos;utilisation
      </Link>{" "}
      et la{" "}
      <Link href={CHEMIN_CONFIDENTIALITE} target="_blank" className="font-semibold text-accent">
        politique de confidentialité
      </Link>
      .
    </p>
  );
}

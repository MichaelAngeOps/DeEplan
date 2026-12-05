import Link from "next/link";
import { CHEMIN_CONFIDENTIALITE } from "@/lib/confidentialite";

/** Mention affichée au-dessus du bouton qui crée le compte (M5, Loi 25). */
export function MentionConfidentialite() {
  return (
    <p className="text-center text-fine text-ink-48">
      En créant un compte, vous acceptez la{" "}
      <Link href={CHEMIN_CONFIDENTIALITE} target="_blank" className="font-semibold text-accent">
        politique de confidentialité
      </Link>
      .
    </p>
  );
}

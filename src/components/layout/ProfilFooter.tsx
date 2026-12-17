import Link from "next/link";
import { ArrowLeftRight, LogOut, UserRound } from "lucide-react";
import { FormDeconnexion } from "./FormDeconnexion";

/**
 * Pied de sidebar : lien « Passer à l'autre espace » (si l'utilisateur cumule
 * Responsable + Star validés), lien « Mon compte », puis bouton de déconnexion.
 * « Rejoindre un département » n'est pas ici : il est sur la page « Mes départements ».
 */
export function ProfilFooter({
  autreEspace,
}: {
  autreEspace?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-col gap-2.5">
      {autreEspace && (
        <Link
          href={autreEspace.href}
          className="flex items-center gap-2.5 text-on-dark-muted transition-colors hover:text-on-dark"
        >
          <ArrowLeftRight size={14} />
          {autreEspace.label}
        </Link>
      )}
      <Link
        href="/compte"
        className="flex items-center gap-2.5 text-on-dark-muted transition-colors hover:text-on-dark"
      >
        <UserRound size={14} />
        Mon compte
      </Link>
      <FormDeconnexion>
        <button
          type="submit"
          className="flex items-center gap-2.5 text-on-dark-muted transition-colors hover:text-on-dark"
        >
          <LogOut size={14} />
          Se déconnecter
        </button>
      </FormDeconnexion>
    </div>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { SuppressionCompte } from "@/components/compte/SuppressionCompte";
import { Banner } from "@/components/ui";
import { getAcces, getUser, getUtilisateur, routePardefaut } from "@/lib/auth";
import { messageResponsable } from "@/lib/compte-shared";
import { ChoixApparence } from "@/components/compte/ChoixApparence";
import { CHEMIN_CONDITIONS } from "@/lib/conditions";
import { CHEMIN_CONFIDENTIALITE, CONFIDENTIALITE } from "@/lib/confidentialite";
import { journaliserErreur } from "@/lib/journal";
import { createClient } from "@/lib/supabase/server";

export default async function ComptePage() {
  const acces = await getAcces();
  if (!acces) redirect("/login?suite=%2Fcompte");
  const [user, profil] = await Promise.all([getUser(), getUtilisateur()]);

  // Un responsable qui possède un département ne peut pas supprimer son compte (M3).
  let departement: string | null = null;
  let erreurLecture = false;
  if (acces.estResponsable && acces.departementId) {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("departements")
      .select("nom")
      .eq("id", acces.departementId)
      .maybeSingle();
    if (error) {
      journaliserErreur("compte", error);
      erreurLecture = true;
    }
    departement = data?.nom ?? "";
  }

  const nom = profil ? `${profil.prenom} ${profil.nom}`.trim() : null;
  const email = profil?.email ?? user?.email ?? "";

  return (
    <div className="min-h-screen bg-parchment px-5 py-8 text-ink sm:py-12">
      <div className="mx-auto flex max-w-[560px] flex-col gap-5">
        <Link
          href={routePardefaut(acces)}
          className="flex w-fit items-center gap-1 text-caption font-semibold text-ink-48 hover:text-ink"
        >
          <ChevronLeft size={15} />
          Retour
        </Link>

        <div className="flex items-center gap-3">
          <LogoMark width={28} height={28} className="text-ink" />
          <h1 className="font-display text-[26px] font-semibold tracking-[-0.4px] text-ink">
            Mon compte
          </h1>
        </div>

        <section className="rounded-lg border border-hairline bg-canvas p-5">
          <h2 className="text-caption-strong text-ink">Vos informations</h2>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-caption">
            {nom && (
              <>
                <dt className="text-ink-48">Nom</dt>
                <dd className="text-ink">{nom}</dd>
              </>
            )}
            <dt className="text-ink-48">E-mail</dt>
            <dd className="break-all text-ink">{email}</dd>
          </dl>
        </section>

        <ChoixApparence />

        <section className="rounded-lg border border-hairline bg-canvas p-5">
          <h2 className="text-caption-strong text-ink">Confidentialité et conditions</h2>
          <p className="mt-3 text-caption text-ink-80">
            Ce que DeEplan recueille, qui y a accès et vos droits sont expliqués dans la{" "}
            <Link href={CHEMIN_CONFIDENTIALITE} className="font-semibold text-accent">
              politique de confidentialité
            </Link>
            . Pour obtenir une copie de vos données ou faire corriger un renseignement, écrivez à{" "}
            <a href={`mailto:${CONFIDENTIALITE.email}`} className="break-all font-semibold text-accent">
              {CONFIDENTIALITE.email}
            </a>
            .
          </p>
          <p className="mt-2 text-caption text-ink-80">
            Les règles d&apos;utilisation du service sont dans les{" "}
            <Link href={CHEMIN_CONDITIONS} className="font-semibold text-accent">
              conditions d&apos;utilisation
            </Link>
            .
          </p>
        </section>

        <section className="rounded-lg border border-hairline bg-canvas p-5">
          <h2 className="text-caption-strong text-danger">Supprimer mon compte</h2>
          {erreurLecture ? (
            <Banner tone="danger" className="mt-3">
              Impossible de vérifier votre compte. Rechargez la page.
            </Banner>
          ) : departement !== null ? (
            <Banner tone="warning" className="mt-3">
              {messageResponsable(departement || undefined)}
            </Banner>
          ) : (
            <>
              <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 text-caption text-ink-80">
                <li>
                  Seront effacés : votre profil et votre e-mail, vos disponibilités, vos
                  sections et départements, vos notifications et vos réponses aux
                  formulaires.
                </li>
                <li>
                  Vos shifts à venir seront retirés. Les responsables concernés seront
                  prévenus pour les réattribuer.
                </li>
                <li>
                  Vos shifts passés restent dans l&apos;historique du département, sans
                  votre nom.
                </li>
                <li className="font-semibold text-ink">Cette action est définitive.</li>
              </ul>
              <SuppressionCompte />
            </>
          )}
        </section>
      </div>
    </div>
  );
}

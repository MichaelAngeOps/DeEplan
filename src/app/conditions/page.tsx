import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/Logo";
import { LienRetour } from "@/components/legal/LienRetour";
import { SectionLegale as Section } from "@/components/legal/SectionLegale";
import { CONDITIONS as T } from "@/lib/conditions";
import { CHEMIN_CONFIDENTIALITE, CONFIDENTIALITE as C } from "@/lib/confidentialite";

export const metadata: Metadata = {
  title: "Conditions d'utilisation — DeEplan",
  description:
    "Les règles d'utilisation de DeEplan : votre compte, les rôles de responsable et de star, ce qui est permis, et nos engagements.",
};

/** Conditions d'utilisation publiques. Lisibles sans compte. */
export default function ConditionsPage() {
  const courriel = (
    <a href={`mailto:${T.email}`} className="font-semibold text-accent">
      {T.email}
    </a>
  );
  const politique = (
    <Link href={CHEMIN_CONFIDENTIALITE} className="font-semibold text-accent">
      politique de confidentialité
    </Link>
  );

  return (
    <div className="min-h-screen bg-parchment px-5 py-8 text-ink sm:py-12">
      <main className="mx-auto flex max-w-[720px] flex-col gap-5">
        <LienRetour />

        <header className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <LogoMark width={28} height={28} className="flex-none" />
            <h1 className="font-display text-[26px] font-semibold leading-tight tracking-[-0.4px] text-ink">
              Conditions d&apos;utilisation
            </h1>
          </div>
          <p className="text-caption text-ink-48">Dernière mise à jour : {T.miseAJour}</p>
        </header>

        <Section titre="En bref">
          <ul>
            <li>DeEplan est gratuit et sert à organiser les shifts d&apos;une équipe de bénévoles.</li>
            <li>Vous êtes responsable de votre compte et de ce que vous publiez.</li>
            <li>Respectez les autres membres : pas de harcèlement, pas de contenu illégal.</li>
            <li>Vous pouvez supprimer votre compte à tout moment, depuis « Mon compte ».</li>
          </ul>
        </Section>

        <Section titre="Qui exploite DeEplan">
          <p>
            DeEplan est exploité par {C.exploitant} ({C.lieu}). Pour toute question sur le
            service : {courriel}.
          </p>
        </Section>

        <Section titre="Accepter ces conditions">
          <p>
            En créant un compte ou en utilisant DeEplan, vous acceptez ces conditions et la{" "}
            {politique}, qui explique quels renseignements nous recueillons et comment nous les
            protégeons. Si vous ne les acceptez pas, n&apos;utilisez pas le service.
          </p>
        </Section>

        <Section titre="Le service">
          <p>
            DeEplan permet à un responsable de créer son département, ses sections et ses postes,
            de valider les stars qui le rejoignent et de planifier chaque mois les shifts selon
            leurs disponibilités. Les stars y indiquent leurs disponibilités, consultent leur
            planning, reçoivent les annonces et répondent aux formulaires.
          </p>
          <p>
            Le service est offert gratuitement, sur le site, sur téléphone et sur ordinateur. Nous
            pouvons le faire évoluer, ajouter ou retirer des fonctions.
          </p>
        </Section>

        <Section titre="Votre compte">
          <ul>
            <li>Vous devez avoir {T.ageMinimum} ans ou plus.</li>
            <li>
              Donnez votre vrai prénom et votre vrai nom : votre responsable doit pouvoir vous
              reconnaître.
            </li>
            <li>Un compte par personne. Ne le partagez pas et gardez votre mot de passe secret.</li>
            <li>
              Si vous pensez que quelqu&apos;un utilise votre compte, changez votre mot de passe et
              écrivez-nous.
            </li>
          </ul>
        </Section>

        <Section titre="Si vous êtes responsable">
          <ul>
            <li>
              Vous gérez votre département : validation des stars, sections, postes, planning,
              annonces et formulaires.
            </li>
            <li>
              Vous voyez les nom, e-mail, disponibilités et shifts de vos stars : utilisez-les
              seulement pour organiser le service de votre équipe, et ne les transmettez pas à
              d&apos;autres.
            </li>
            <li>
              Ne demandez pas, dans vos formulaires ou vos annonces, de renseignements sensibles
              (santé, religion, situation financière, numéros d&apos;identité…) dont vous
              n&apos;avez pas besoin.
            </li>
          </ul>
        </Section>

        <Section titre="Si vous êtes star">
          <ul>
            <li>Tenez vos disponibilités à jour, pour que le planning soit juste.</li>
            <li>
              Si vous ne pouvez plus assurer un shift, prévenez votre responsable ou proposez-le à
              un autre star depuis l&apos;application.
            </li>
          </ul>
        </Section>

        <Section titre="Ce qui est interdit">
          <ul>
            <li>Harceler, menacer, insulter ou discriminer une personne.</li>
            <li>Publier un contenu illégal, haineux, violent ou à caractère sexuel.</li>
            <li>Se faire passer pour quelqu&apos;un d&apos;autre.</li>
            <li>
              Tenter d&apos;accéder aux données d&apos;autres personnes, de contourner la sécurité
              ou de perturber le service.
            </li>
            <li>Extraire les données du service par des moyens automatisés.</li>
            <li>Utiliser DeEplan pour envoyer de la publicité ou des messages non sollicités.</li>
          </ul>
        </Section>

        <Section titre="Ce que vous publiez">
          <p>
            Les annonces, formulaires et réponses restent à leur auteur, qui en est responsable.
            Vous nous permettez seulement de les enregistrer et de les afficher aux membres
            concernés de votre département, pour faire fonctionner le service. Nous pouvons
            retirer un contenu qui enfreint ces conditions ou la loi.
          </p>
        </Section>

        <Section titre="Disponibilité du service">
          <p>
            Nous faisons de notre mieux pour que DeEplan fonctionne en tout temps, mais nous ne
            pouvons pas garantir qu&apos;il sera toujours disponible ni sans erreur : une
            maintenance, une panne d&apos;un de nos hébergeurs ou une coupure de réseau peut
            l&apos;interrompre. Gardez un autre moyen de joindre votre équipe pour les urgences.
          </p>
        </Section>

        <Section titre="Responsabilité">
          <p>
            DeEplan est un outil d&apos;organisation : le bon déroulement des shifts reste la
            responsabilité de chaque équipe. Dans les limites permises par la loi, notamment la
            Loi sur la protection du consommateur du Québec, nous ne sommes pas responsables des
            dommages indirects liés à l&apos;utilisation du service ou à son interruption. Rien
            dans ces conditions ne limite les droits que la loi vous accorde.
          </p>
        </Section>

        <Section titre="Suspension et suppression">
          <ul>
            <li>
              Vous pouvez supprimer votre compte vous-même, à tout moment, dans « Mon compte ». Ce
              qui est effacé est décrit dans la {politique}.
            </li>
            <li>
              Nous pouvons suspendre ou supprimer un compte qui enfreint gravement ou à répétition
              ces conditions, après vous en avoir avisé lorsque c&apos;est possible.
            </li>
          </ul>
        </Section>

        <Section titre="Modifications">
          <p>
            Nous pouvons mettre ces conditions à jour. La date en haut de la page indique la
            dernière version. En cas de changement important, nous vous en informerons dans
            l&apos;application avant qu&apos;il s&apos;applique.
          </p>
        </Section>

        <Section titre="Droit applicable">
          <p>
            Ces conditions sont régies par les lois du Québec et les lois du Canada qui
            s&apos;y appliquent. En cas de désaccord, écrivez-nous d&apos;abord à {courriel} :
            nous chercherons une solution ensemble. À défaut, les tribunaux du Québec sont
            compétents.
          </p>
        </Section>
      </main>
    </div>
  );
}

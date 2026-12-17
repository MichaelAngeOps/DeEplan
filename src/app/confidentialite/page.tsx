import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { CONFIDENTIALITE as C } from "@/lib/confidentialite";

export const metadata: Metadata = {
  title: "Politique de confidentialité — DeEplan",
  description:
    "Quels renseignements DeEplan recueille, pourquoi, qui y a accès, et comment exercer vos droits.",
};

/** Politique de confidentialité publique (M5, Loi 25). Lisible sans compte. */
export default function ConfidentialitePage() {
  const courriel = (
    <a href={`mailto:${C.email}`} className="font-semibold text-accent">
      {C.email}
    </a>
  );

  return (
    <div className="min-h-screen bg-parchment px-5 py-8 text-ink sm:py-12">
      <main className="mx-auto flex max-w-[720px] flex-col gap-5">
        <Link
          href="/"
          className="flex w-fit items-center gap-1 text-caption font-semibold text-ink-48 hover:text-ink"
        >
          <ChevronLeft size={15} />
          Accueil
        </Link>

        <header className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <LogoMark width={28} height={28} className="flex-none text-ink" />
            <h1 className="font-display text-[26px] font-semibold leading-tight tracking-[-0.4px] text-ink">
              Politique de confidentialité
            </h1>
          </div>
          <p className="text-caption text-ink-48">Dernière mise à jour : {C.miseAJour}</p>
        </header>

        <Section titre="En bref">
          <ul>
            <li>
              DeEplan sert à organiser les shifts d&apos;une équipe. Vos renseignements ne
              servent qu&apos;à cela.
            </li>
            <li>Aucune publicité, aucune revente, aucun outil de mesure d&apos;audience.</li>
            <li>Vos données sont hébergées à Montréal.</li>
            <li>
              Vous pouvez supprimer votre compte vous-même, à tout moment, depuis « Mon
              compte ».
            </li>
          </ul>
        </Section>

        <Section titre="Qui est responsable de vos renseignements">
          <p>
            DeEplan est exploité par {C.exploitant} ({C.lieu}). La personne responsable de
            la protection des renseignements personnels est {C.responsable}.
          </p>
          <p>Pour toute question ou demande : {courriel}.</p>
        </Section>

        <Section titre="Ce que nous recueillons">
          <ul>
            <li>
              <strong>Votre compte</strong> : prénom, nom, adresse e-mail, mot de passe (enregistré
              sous forme chiffrée, illisible même pour nous), rôles (responsable, star) et date
              d&apos;inscription. Si vous vous connectez avec Google, Google nous transmet votre nom
              et votre adresse e-mail.
            </li>
            <li>
              <strong>Votre équipe</strong> : les départements que vous rejoignez ou gérez, et les
              sections auxquelles vous êtes affecté.
            </li>
            <li>
              <strong>Vos disponibilités</strong> : les jours où vous êtes disponible ou non.
            </li>
            <li>
              <strong>Vos shifts</strong> : date, poste, horaires et statut (par exemple « a
              servi »).
            </li>
            <li>
              <strong>Vos réponses aux formulaires</strong> publiés par votre responsable.
            </li>
            <li>
              <strong>Vos notifications</strong>, et, si vous les activez, l&apos;adresse technique
              d&apos;abonnement de votre appareil aux notifications.
            </li>
            <li>
              <strong>Si vous êtes responsable</strong> : votre département, ses sections et postes,
              vos annonces et vos formulaires.
            </li>
            <li>
              <strong>Données techniques</strong> : nos hébergeurs enregistrent, pour la sécurité et
              le bon fonctionnement, l&apos;adresse IP et l&apos;heure des connexions.
            </li>
          </ul>
          <p>
            Nous ne vous demandons ni date de naissance, ni adresse, ni numéro de téléphone, ni
            renseignement bancaire.
          </p>
        </Section>

        <Section titre="Pourquoi">
          <p>Uniquement pour faire fonctionner l&apos;application :</p>
          <ul>
            <li>vous identifier et protéger votre compte ;</li>
            <li>
              permettre à votre responsable de valider votre inscription et de planifier les shifts
              selon vos disponibilités ;
            </li>
            <li>vous informer d&apos;un shift, d&apos;un changement ou d&apos;une annonce ;</li>
            <li>vous envoyer les e-mails liés à votre compte (confirmation, mot de passe oublié).</li>
          </ul>
          <p>
            Nous ne vendons pas vos renseignements, ne les utilisons pas pour de la publicité et ne
            faisons pas de profilage. Toute autre utilisation demanderait votre consentement.
          </p>
        </Section>

        <Section titre="Qui y a accès">
          <ul>
            <li>
              <strong>Vous</strong>, pour toutes vos données.
            </li>
            <li>
              <strong>Le responsable de chaque département que vous demandez à rejoindre</strong> :
              vos nom et e-mail, vos sections, vos disponibilités, vos shifts dans son département et
              vos réponses à ses formulaires.
            </li>
            <li>
              Les autres stars <strong>ne voient pas</strong> vos disponibilités ni vos coordonnées.
            </li>
            <li>
              L&apos;exploitant de DeEplan, seulement lorsque c&apos;est nécessaire : répondre à
              votre demande, corriger un problème ou assurer la sécurité.
            </li>
          </ul>
        </Section>

        <Section titre="Où sont vos données, et nos prestataires">
          <ul>
            <li>
              <strong>Supabase</strong> (base de données et comptes) : serveurs à Montréal.
            </li>
            <li>
              <strong>Vercel</strong> (hébergement du site) : serveurs à Montréal.
            </li>
            <li>
              <strong>Google</strong>, seulement si vous choisissez « Continuer avec Google ».
            </li>
            <li>
              <strong>Les services de notification</strong> de votre navigateur ou de votre téléphone
              (Google, Apple, Mozilla ou Microsoft), seulement si vous activez les notifications :
              ils acheminent la notification jusqu&apos;à votre appareil.
            </li>
            <li>
              <strong>Un service d&apos;envoi d&apos;e-mails</strong>, pour les e-mails liés à votre
              compte.
            </li>
          </ul>
          <p>
            Certains de ces prestataires peuvent traiter des renseignements hors du Québec. Avant de
            leur en confier, nous avons évalué qu&apos;ils les protègent adéquatement, et ils ne
            reçoivent que le strict nécessaire.
          </p>
        </Section>

        <Section titre="Témoins (cookies)">
          <p>
            DeEplan utilise seulement les témoins nécessaires pour garder votre session ouverte.
            Aucun témoin publicitaire ni de mesure d&apos;audience.
          </p>
          <p>
            Pour la consultation sans connexion, une copie est aussi gardée sur votre appareil : votre
            calendrier si vous êtes star ; les stars de service des prochains jours si vous êtes
            responsable. Elle est effacée quand vous vous déconnectez.
          </p>
        </Section>

        <Section titre="Combien de temps">
          <ul>
            <li>Vos renseignements sont conservés tant que votre compte existe.</li>
            <li>
              Quand vous supprimez votre compte, votre profil, vos disponibilités, vos notifications
              et vos réponses aux formulaires sont effacés aussitôt, ainsi que vos shifts à venir.
              Vos shifts passés restent dans l&apos;historique du département,{" "}
              <strong>sans votre nom</strong>.
            </li>
            <li>
              Les journaux techniques et les copies de sauvegarde de nos hébergeurs sont effacés
              automatiquement après une courte période.
            </li>
          </ul>
        </Section>

        <Section titre="Sécurité">
          <p>
            Les échanges sont chiffrés (HTTPS), les mots de passe sont enregistrés sous forme
            chiffrée, et des règles dans la base de données limitent chaque personne à ce
            qu&apos;elle a le droit de voir. En cas d&apos;incident de confidentialité présentant un
            risque de préjudice sérieux, nous avisons les personnes concernées et la Commission
            d&apos;accès à l&apos;information.
          </p>
        </Section>

        <Section titre="Vos droits">
          <ul>
            <li>
              <strong>Accéder</strong> à vos renseignements et en obtenir une copie, y compris dans
              un format informatique structuré.
            </li>
            <li>
              <strong>Faire corriger</strong> un renseignement inexact ou incomplet.
            </li>
            <li>
              <strong>Retirer votre consentement</strong> et <strong>supprimer votre compte</strong>,
              directement dans « Mon compte ».
            </li>
          </ul>
          <p>
            Écrivez à {courriel}. Nous répondons dans un délai de 30 jours. Si notre réponse ne vous
            satisfait pas, vous pouvez vous adresser à la{" "}
            <a
              href="https://www.cai.gouv.qc.ca"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-accent"
            >
              Commission d&apos;accès à l&apos;information du Québec
            </a>
            .
          </p>
        </Section>

        <Section titre="Âge minimum">
          <p>DeEplan s&apos;adresse aux personnes de 14 ans et plus.</p>
        </Section>

        <Section titre="Modifications">
          <p>
            Nous pouvons mettre cette politique à jour. La date en haut de la page indique la
            dernière version. En cas de changement important, nous vous en informerons dans
            l&apos;application.
          </p>
        </Section>
      </main>
    </div>
  );
}

function Section({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-hairline bg-canvas p-5">
      <h2 className="text-caption-strong text-ink">{titre}</h2>
      <div className="mt-3 flex flex-col gap-3 text-caption leading-relaxed text-ink-80 [&_p]:text-caption [&_p]:leading-relaxed [&_li]:pl-0.5 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

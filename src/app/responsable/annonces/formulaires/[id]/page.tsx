import { notFound, redirect } from "next/navigation";
import { Banner } from "@/components/ui";
import { FormulaireDetailResponsable } from "@/components/formulaires/FormulaireDetailResponsable";
import { FormulaireEditeur } from "@/components/formulaires/FormulaireEditeur";
import { journaliserErreur } from "@/lib/journal";
import { getAcces } from "@/lib/auth";
import {
  getFormulaire,
  getReponsesFormulaire,
  type FormulaireDetail,
  type ReponseNominative,
} from "@/lib/data/formulaires";

export const metadata = { title: "Formulaire — DeEplan" };

export default async function FormulairePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const acces = await getAcces();
  if (!acces?.estResponsable || !acces.departementId) redirect("/login");

  const { id } = await params;

  let formulaire: FormulaireDetail | null;
  let reponses: ReponseNominative[] = [];
  try {
    formulaire = await getFormulaire(acces.departementId, id);
    if (formulaire && formulaire.statut !== "brouillon") {
      reponses = await getReponsesFormulaire(formulaire.id);
    }
  } catch (e) {
    journaliserErreur("responsable/annonces/formulaires/[id]", e);
    return (
      <Banner tone="danger" className="max-w-[760px]">
        Impossible de charger ce formulaire. Rechargez la page.
      </Banner>
    );
  }
  if (!formulaire) notFound();

  return formulaire.statut === "brouillon" ? (
    <FormulaireEditeur key={formulaire.id} initial={formulaire} />
  ) : (
    <FormulaireDetailResponsable formulaire={formulaire} reponses={reponses} />
  );
}

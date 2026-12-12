"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Card, IconButton, Select } from "@/components/ui";
import type { QuestionFormulaire, ReponseNominative } from "@/lib/data/formulaires";
import { dateFormulaire } from "@/lib/formulaires-shared";
import { ReponsesStar } from "./ReponsesStar";

/**
 * Carte « Réponses reçues » : le nombre de réponses, puis les réponses d'un
 * star à la fois (liste déroulante et flèches précédent / suivant), comme la
 * vue « Individuelle » de Google Forms. Évite de passer par la fiche du star.
 */
export function ReponsesParStar({
  questions,
  reponses,
}: {
  questions: QuestionFormulaire[];
  /** Triées par nom de star. */
  reponses: ReponseNominative[];
}) {
  const [index, setIndex] = useState(0);
  const total = reponses.length;
  const courante = reponses[Math.min(index, total - 1)];

  return (
    <>
      <Card className="mt-6" title="Réponses reçues">
        <p className="font-display text-[32px] font-semibold tracking-[-0.3px] text-accent">
          {total}
        </p>

        {courante && (
          <div className="mt-4 border-t border-hairline pt-4">
            <div className="flex items-center gap-2">
              <IconButton
                variant="outline"
                icon={<ChevronLeft size={16} />}
                label="Star précédent"
                onClick={() => setIndex((i) => i - 1)}
                disabled={index === 0}
                className="flex-none disabled:opacity-40"
              />
              <Select
                aria-label="Choisir un star"
                value={index}
                onChange={(e) => setIndex(Number(e.target.value))}
                className="min-w-0 flex-1"
              >
                {reponses.map((r, i) => (
                  <option key={r.starId} value={i}>
                    {r.starNom}
                  </option>
                ))}
              </Select>
              <IconButton
                variant="outline"
                icon={<ChevronRight size={16} />}
                label="Star suivant"
                onClick={() => setIndex((i) => i + 1)}
                disabled={index >= total - 1}
                className="flex-none disabled:opacity-40"
              />
            </div>
            <p className="mt-2 text-fine text-ink-48">
              {index + 1} sur {total} · Remplies le {dateFormulaire(courante.dateModification)}
            </p>
          </div>
        )}
      </Card>

      {courante && (
        <div className="mt-3">
          <ReponsesStar questions={questions} reponses={courante.reponses} />
        </div>
      )}
    </>
  );
}

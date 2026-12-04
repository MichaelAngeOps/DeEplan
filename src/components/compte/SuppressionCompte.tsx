"use client";

import { useState, useTransition } from "react";
import { Button, Field, Input } from "@/components/ui";
import { supprimerMonCompte } from "@/lib/actions/compte";
import { MOT_DE_CONFIRMATION } from "@/lib/compte-shared";

/** Confirmation de la suppression : il faut taper le mot exact (M3). */
export function SuppressionCompte() {
  const [saisie, setSaisie] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const confirme = saisie.trim() === MOT_DE_CONFIRMATION;

  function envoyer(e: React.FormEvent) {
    e.preventDefault();
    if (!confirme) {
      setErreur(`Tapez ${MOT_DE_CONFIRMATION} pour confirmer.`);
      return;
    }
    setErreur(null);
    demarrer(async () => {
      // En cas de succès, l'action redirige vers la connexion.
      const res = await supprimerMonCompte(saisie);
      if (res?.erreur) setErreur(res.erreur);
    });
  }

  return (
    <form onSubmit={envoyer} className="mt-4 flex flex-col gap-3" noValidate>
      <Field
        label={`Pour confirmer, tapez ${MOT_DE_CONFIRMATION}`}
        htmlFor="confirmation-suppression"
      >
        <Input
          id="confirmation-suppression"
          value={saisie}
          onChange={(e) => {
            setSaisie(e.target.value);
            setErreur(null);
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={erreur ? true : undefined}
          aria-describedby={erreur ? "erreur-suppression" : undefined}
        />
      </Field>
      {erreur && (
        <p id="erreur-suppression" role="alert" className="text-caption text-danger">
          {erreur}
        </p>
      )}
      <Button type="submit" variant="danger" disabled={!confirme || enCours} className="self-start">
        {enCours ? "Suppression…" : "Supprimer définitivement mon compte"}
      </Button>
    </form>
  );
}

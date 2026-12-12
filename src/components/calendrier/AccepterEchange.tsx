"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui";
import { accepterEchange } from "@/lib/actions/echanges";

/** V6 — bouton « Accepter ce shift » de la page d'invitation. */
export function AccepterEchange({
  echangeId,
  calendrier,
}: {
  echangeId: string;
  calendrier: string;
}) {
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [accepte, setAccepte] = useState(false);

  async function accepter() {
    setErreur(null);
    setEnCours(true);
    const res = await accepterEchange(echangeId);
    setEnCours(false);
    if (res.ok) setAccepte(true);
    else setErreur(res.erreur);
  }

  if (accepte)
    return (
      <p
        role="status"
        className="rounded-sm bg-success/10 p-3 text-caption text-success"
      >
        C&apos;est fait : ce shift est maintenant le vôtre et le responsable est
        prévenu.{" "}
        <Link href={calendrier} className="font-semibold underline">
          Voir mon calendrier
        </Link>
      </p>
    );

  return (
    <div className="flex flex-col gap-3">
      <Button
        size="lg"
        onClick={accepter}
        disabled={enCours}
        className="w-full"
      >
        {enCours ? "Vérification…" : "Accepter ce shift"}
      </Button>
      {erreur && (
        <p role="alert" className="text-caption text-danger">
          {erreur}
        </p>
      )}
    </div>
  );
}

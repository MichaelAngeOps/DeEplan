"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { Button } from "@/components/ui";
import { annulerEchange, creerEchange } from "@/lib/actions/echanges";
import { pontMobile, partageAnnule } from "@/lib/app-mobile";
import { texteInvitation } from "@/lib/echanges-shared";

/**
 * V6 — « Donner mon shift à quelqu'un d'autre » : crée une invitation et ouvre
 * le partage du téléphone (WhatsApp, iMessage, SMS…). Sans partage natif
 * (ordinateur), le lien est copié et affiché.
 */
export function DonnerShift({
  planningId,
  echangeEnAttente,
  jourLisible,
  posteNom,
}: {
  planningId: string;
  echangeEnAttente: string | null;
  jourLisible: string;
  posteNom: string;
}) {
  const [echangeId, setEchangeId] = useState<string | null>(echangeEnAttente);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [lienAffiche, setLienAffiche] = useState<string | null>(null);
  const [copie, setCopie] = useState(false);

  async function partager(id: string) {
    const url = `${window.location.origin}/echange/${id}`;
    const text = texteInvitation(jourLisible, posteNom);
    const invitation = { title: "Shift à donner", text, url };
    const pont = pontMobile();
    if (pont || typeof navigator.share === "function") {
      try {
        await (pont ? pont.Plugins.Share.share(invitation) : navigator.share(invitation));
        return;
      } catch (e) {
        if (partageAnnule(e)) return;
      }
    }
    setLienAffiche(url);
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopie(true);
    } catch {
      setCopie(false);
    }
  }

  async function donner() {
    setErreur(null);
    setEnCours(true);
    const res = await creerEchange(planningId);
    setEnCours(false);
    if (!res.ok) {
      setErreur(res.erreur);
      return;
    }
    setEchangeId(res.id);
    await partager(res.id);
  }

  async function annuler() {
    if (!echangeId) return;
    setErreur(null);
    setEnCours(true);
    const res = await annulerEchange(echangeId);
    setEnCours(false);
    if (!res.ok) {
      setErreur(res.erreur);
      return;
    }
    setEchangeId(null);
    setLienAffiche(null);
    setCopie(false);
  }

  return (
    <div className="flex flex-col gap-2 rounded-sm bg-parchment p-3">
      {echangeId ? (
        <>
          <p className="text-caption text-ink-80">
            Invitation envoyée : le premier star de votre section, disponible ce
            jour-là, qui l&apos;accepte prendra ce shift. Votre responsable sera
            prévenu.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => partager(echangeId)}
              disabled={enCours}
            >
              <Share2 size={14} />
              Partager à nouveau
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={annuler}
              disabled={enCours}
            >
              {enCours ? "Annulation…" : "Annuler l'invitation"}
            </Button>
          </div>
        </>
      ) : (
        <Button
          size="sm"
          variant="secondary"
          onClick={donner}
          disabled={enCours}
          className="self-start"
        >
          <Share2 size={14} />
          {enCours ? "Préparation…" : "Donner mon shift à quelqu'un d'autre"}
        </Button>
      )}

      {lienAffiche && (
        <div className="flex flex-col gap-1">
          <p className="text-fine text-ink-48">
            {copie
              ? "Lien copié : collez-le dans WhatsApp, iMessage ou un SMS."
              : "Copiez ce lien et envoyez-le par WhatsApp, iMessage ou SMS :"}
          </p>
          <input
            readOnly
            value={lienAffiche}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-sm border border-hairline bg-canvas px-2 py-1.5 text-fine text-ink"
            aria-label="Lien de l'invitation"
          />
        </div>
      )}

      {erreur && (
        <p role="alert" className="text-fine text-danger">
          {erreur}
        </p>
      )}
    </div>
  );
}

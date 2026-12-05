"use client";

import { useState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { AuthShell } from "@/components/layout";
import { Button } from "@/components/ui";
import { journaliserErreur } from "@/lib/journal";
import { createClient } from "@/lib/supabase/client";

/**
 * Compte créé mais e-mail pas encore confirmé (S1) : explique quoi faire et
 * permet de renvoyer le lien.
 */
export function VerifierEmail({ email }: { email: string }) {
  const [etat, setEtat] = useState<"repos" | "envoi" | "envoye" | "erreur" | "trop">("repos");

  async function renvoyer() {
    setEtat("envoi");
    const { error } = await createClient().auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (!error) return setEtat("envoye");
    if (error.status === 429 || error.code === "over_email_send_rate_limit") return setEtat("trop");
    journaliserErreur("renvoi-confirmation", error);
    setEtat("erreur");
  }

  return (
    <AuthShell heading="Vérifiez votre boîte de réception">
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/10">
          <MailCheck size={22} className="text-accent" />
        </span>
        <p className="text-caption text-ink-80">
          Nous avons envoyé un lien de confirmation à{" "}
          <strong className="break-all text-ink">{email}</strong>. Cliquez dessus pour
          activer votre compte.
        </p>
        <p className="text-fine text-ink-48">
          Rien reçu après quelques minutes ? Regardez dans les courriels indésirables, ou
          vérifiez que l&apos;adresse est bien écrite.
        </p>
        <div role="status" className="min-h-[20px] text-fine">
          {etat === "envoye" && <span className="text-success">Un nouveau lien a été envoyé.</span>}
          {etat === "trop" && (
            <span className="text-warning">Patientez une minute avant de redemander un lien.</span>
          )}
          {etat === "erreur" && (
            <span className="text-danger">L&apos;envoi a échoué. Réessayez dans un instant.</span>
          )}
        </div>
        <Button fullWidth variant="secondary" onClick={renvoyer} disabled={etat === "envoi"}>
          {etat === "envoi" ? "Envoi…" : "Renvoyer le lien"}
        </Button>
        <Link href="/login" className="text-caption font-semibold text-accent">
          Retour à la connexion
        </Link>
      </div>
    </AuthShell>
  );
}

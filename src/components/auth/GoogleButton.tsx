"use client";

import { useState } from "react";
import { pontMobile, RETOUR_CONNEXION_APP } from "@/lib/app-mobile";
import { createClient } from "@/lib/supabase/client";

/** Bouton « Continuer avec Google » (OAuth Supabase). */
export function GoogleButton({ suite }: { suite?: string | null }) {
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function connecter() {
    setChargement(true);
    setErreur(null);

    const pont = pontMobile();
    if (pont) {
      const { data, error } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: RETOUR_CONNEXION_APP, skipBrowserRedirect: true },
      });
      try {
        if (error || !data.url) throw error;
        await pont.Plugins.Browser.open({ url: data.url });
      } catch {
        setErreur("Connexion Google indisponible pour le moment.");
      }
      // L'app reste derrière le navigateur : le bouton doit resservir si la connexion est abandonnée.
      setChargement(false);
      return;
    }

    const redirectTo = new URL("/auth/callback", window.location.origin);
    if (suite) redirectTo.searchParams.set("next", "/apres-login");
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirectTo.toString() },
    });
    if (error) {
      setChargement(false);
      setErreur("Connexion Google indisponible pour le moment.");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={connecter}
        disabled={chargement}
        className="flex w-full items-center justify-center gap-2.5 rounded-pill border border-hairline bg-canvas px-5 py-3 text-[14px] font-semibold text-ink transition duration-fast ease-smooth active:scale-press disabled:opacity-60"
      >
        <GoogleLogo />
        {chargement ? "Redirection…" : "Continuer avec Google"}
      </button>
      {erreur && (
        <p role="alert" className="text-caption text-danger">
          {erreur}
        </p>
      )}
    </div>
  );
}

function GoogleLogo() {
  return (
    <svg width={17} height={17} viewBox="0 0 48 48" aria-hidden>
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

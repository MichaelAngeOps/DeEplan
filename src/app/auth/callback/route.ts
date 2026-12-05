import { NextResponse, type NextRequest } from "next/server";
import { finaliserInscription } from "@/lib/inscription-serveur";
import { createClient } from "@/lib/supabase/server";

/**
 * Point d'entrée des retours d'authentification : liens email (réinitialisation
 * de mot de passe, confirmation d'inscription) **et** OAuth (Google). Échange le
 * `code` PKCE contre une session puis redirige vers `next` (défaut : `/apres-login`,
 * qui route selon les droits — ou `/completer-profil` si le profil n'existe pas).
 * Après une inscription confirmée, le profil est créé ici (S1).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next");
  const dest = next && next.startsWith("/") && !next.startsWith("//") ? next : null;

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const suite = dest ?? (data.user ? await finaliserInscription(supabase, data.user) : "/apres-login");
      return NextResponse.redirect(`${origin}${suite}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?erreur=lien_invalide`);
}

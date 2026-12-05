import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { finaliserInscription } from "@/lib/inscription-serveur";
import { createClient } from "@/lib/supabase/server";

/**
 * Liens des e-mails de Supabase au format `token_hash` (S1). Contrairement au
 * `code` PKCE de `/auth/callback`, ils fonctionnent même ouverts sur un autre
 * appareil ou navigateur que celui de l'inscription. Modèles d'e-mail :
 * `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email` (inscription)
 * et `…&type=recovery` (mot de passe oublié).
 */
const TYPES: EmailOtpType[] = ["email", "signup", "recovery", "email_change", "invite", "magiclink"];

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  if (tokenHash && type && TYPES.includes(type)) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error && data.user) {
      const suite =
        type === "recovery"
          ? "/reinitialiser-mot-de-passe"
          : await finaliserInscription(supabase, data.user);
      return NextResponse.redirect(`${origin}${suite}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?erreur=lien_invalide`);
}

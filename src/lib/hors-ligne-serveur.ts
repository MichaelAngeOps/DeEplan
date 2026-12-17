// Serveur uniquement : réponses des routes `copie-hors-ligne`.
import { NextResponse } from "next/server";
import { creerCopie, type DonneesCopie } from "@/lib/hors-ligne";
import { journaliserErreur } from "@/lib/journal";

const SANS_CACHE = { "Cache-Control": "private, no-store" };

/** `lire` renvoie `null` si l'utilisateur n'a pas accès à cet espace. */
export async function repondreCopie(
  contexte: string,
  lire: () => Promise<DonneesCopie | null>,
): Promise<NextResponse> {
  try {
    const donnees = await lire();
    if (!donnees) return new NextResponse(null, { status: 403, headers: SANS_CACHE });
    return NextResponse.json(creerCopie(donnees), { headers: SANS_CACHE });
  } catch (e) {
    journaliserErreur(contexte, e);
    return new NextResponse(null, { status: 503, headers: SANS_CACHE });
  }
}

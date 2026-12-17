import { NextResponse } from "next/server";
import { getAcces, getUser } from "@/lib/auth";
import { getShiftsStar } from "@/lib/data/calendrier-star";
import { getDisponibilites } from "@/lib/data/disponibilites";
import { moisCourant, moisDecale, ym } from "@/lib/dates";
import { creerCopie } from "@/lib/hors-ligne";
import { journaliserErreur } from "@/lib/journal";

const SANS_CACHE = { "Cache-Control": "private, no-store" };

/**
 * Données gardées sur l'appareil du star pour la consultation hors ligne : calendrier du mois
 * précédent aux deux mois suivants, disponibilités du mois courant et du suivant (comme l'écran).
 */
export async function GET() {
  const user = await getUser();
  if (!user) return new NextResponse(null, { status: 401, headers: SANS_CACHE });
  const acces = await getAcces();
  if (acces?.star?.statut !== "valide")
    return new NextResponse(null, { status: 403, headers: SANS_CACHE });

  const { annee, mois } = moisCourant();
  try {
    const [shifts, dispos] = await Promise.all([
      getShiftsStar(user.id, moisDecale(annee, mois, -1), moisDecale(annee, mois, 3)),
      getDisponibilites(user.id, moisDecale(annee, mois, 0), moisDecale(annee, mois, 2)),
    ]);
    return NextResponse.json(
      creerCopie({
        moisCalendrier: [-1, 0, 1, 2].map((n) => ym(annee, mois + n)),
        shifts,
        moisDispos: [0, 1].map((n) => ym(annee, mois + n)),
        dispos,
      }),
      { headers: SANS_CACHE },
    );
  } catch (e) {
    journaliserErreur("star/copie-hors-ligne", e);
    return new NextResponse(null, { status: 503, headers: SANS_CACHE });
  }
}

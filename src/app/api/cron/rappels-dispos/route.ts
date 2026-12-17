import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { journaliserErreur } from "@/lib/journal";
import { pousserRappelsDispos } from "@/lib/notify";

export const maxDuration = 60;

const empreinte = (v: string) => createHash("sha256").update(v).digest();

/**
 * Appelée une fois par jour par Vercel (`vercel.json`), après la tâche de la base qui crée les
 * rappels de disponibilités (14 h UTC). Vercel envoie `CRON_SECRET` dans l'en-tête Authorization ;
 * sans ce secret, la route est fermée à tous.
 */
export async function GET(requete: Request) {
  const secret = process.env.CRON_SECRET;
  const recu = requete.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(empreinte(recu), empreinte(`Bearer ${secret}`)))
    return NextResponse.json({ erreur: "Accès refusé." }, { status: 401 });

  try {
    return NextResponse.json(await pousserRappelsDispos());
  } catch (e) {
    journaliserErreur("cron/rappels-dispos", e);
    return NextResponse.json({ erreur: "Envoi impossible." }, { status: 500 });
  }
}

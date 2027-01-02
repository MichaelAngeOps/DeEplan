import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import {
  COOKIE_DERNIER_ESPACE,
  OPTIONS_COOKIE_DERNIER_ESPACE,
  destinationAccueil,
  espaceDuChemin,
} from "@/lib/dernier-espace";

/** Préfixes accessibles sans être connecté. */
const PUBLIC_PREFIXES = [
  "/",
  "/login",
  "/inscription",
  "/mot-de-passe-oublie",
  "/auth",
  "/confidentialite",
  "/conditions",
];

/** Chemins de bruit (sondes, monitoring) : ne pas solliciter l'auth Supabase. */
const IGNORES = ["/metrics", "/health", "/healthz", "/.well-known", "/robots.txt"];

function isPublic(pathname: string): boolean {
  return PUBLIC_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );
}

function isIgnore(pathname: string): boolean {
  return IGNORES.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

export async function proxy(request: NextRequest) {
  if (isIgnore(request.nextUrl.pathname)) return NextResponse.next();

  const { response, user, error } = await updateSession(request);

  // Erreur transitoire côté auth (rate limit, indisponibilité) : ne pas
  // déconnecter l'utilisateur — laisser passer, les gardes de page décideront.
  const authIndisponible =
    !user && !!error && (error.status === 429 || (error.status ?? 0) >= 500);

  if (!user && !authIndisponible && !isPublic(request.nextUrl.pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("suite", request.nextUrl.pathname);
    const redirect = NextResponse.redirect(url);
    // Reporter les cookies de session rafraîchis par `updateSession` :
    // sans ça, un refresh + redirection perd la nouvelle session.
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  // Déjà connecté : la page d'accueil (« Se connecter ») n'a pas lieu d'être. C'est aussi la première
  // page des applications ; sans cela, on s'y croirait déconnecté à chaque ouverture.
  // Elle va droit à son dernier espace (voir src/lib/dernier-espace.ts), sinon à /apres-login.
  const dernierEspace = request.cookies.get(COOKIE_DERNIER_ESPACE)?.value;
  if (user && request.nextUrl.pathname === "/") {
    const cible = destinationAccueil(dernierEspace);
    const redirect = NextResponse.redirect(new URL(cible, request.url));
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  const espace = user ? espaceDuChemin(request.nextUrl.pathname) : null;
  if (espace && espace !== dernierEspace) {
    response.cookies.set(COOKIE_DERNIER_ESPACE, espace, OPTIONS_COOKIE_DERNIER_ESPACE);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Toutes les requêtes sauf :
     * - _next/static, _next/image
     * - hors-ligne (page statique sans donnée, gardée par le service worker)
     * - api/cron (tâches de Vercel, protégées par CRON_SECRET)
     * - favicon, fichiers d'images
     * - metrics / health / .well-known (sondes de monitoring)
     */
    "/((?!_next/static|_next/image|favicon.ico|sw.js|hors-ligne|api/cron/|manifest.json|metrics|health|healthz|\\.well-known|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};

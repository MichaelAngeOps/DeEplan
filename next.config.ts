import type { NextConfig } from "next";

/**
 * En-têtes de sécurité de toutes les pages. Les apps (Electron, Android, iOS) affichent le site en
 * page principale, jamais dans un cadre : interdire l'affichage dans un cadre ne les touche pas.
 */
const ENTETES_SECURITE = [
  // Aucun site ne peut afficher DeEplan dans un cadre (piège à clics).
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

const nextConfig: NextConfig = {
  // Évite que `next dev` génère un AGENTS.md dans le dépôt.
  agentRules: false,
  experimental: {
    // Une page déjà vue dans les 30 dernières secondes se réaffiche tout de suite, sans écran de
    // chargement (lot U2). Une modification (action serveur) recharge quand même les pages touchées.
    staleTimes: { dynamic: 30 },
  },
  async headers() {
    return [{ source: "/:path*", headers: ENTETES_SECURITE }];
  },
};

export default nextConfig;

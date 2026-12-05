// Partagé client. Pont avec l'application de bureau (Electron), exposé par desktop/preload.js.

export interface PontBureau {
  notifier(n: { corps: string; lien?: string | null }): void;
}

declare global {
  interface Window {
    deeplanBureau?: PontBureau;
  }
}

/** Le pont si la page tourne dans l'application de bureau, sinon `null` (navigateur, mobile). */
export function pontBureau(): PontBureau | null {
  if (typeof window === "undefined") return null;
  const p = window.deeplanBureau;
  return p && typeof p.notifier === "function" ? p : null;
}

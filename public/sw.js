/* Service Worker DeEplan — notifications push (Lot A7d) et consultation hors ligne. */

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const titre = data.title || "DeEplan";
  const options = {
    body: data.body || "",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: data.tag || undefined,
    // Même sujet qu'une notification encore affichée : elle est remplacée, mais sonne de nouveau.
    renotify: Boolean(data.tag),
    data: { url: data.url || "/star/notifications" },
  };
  event.waitUntil(self.registration.showNotification(titre, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => {
        for (const client of list) {
          if (client.url.includes(url) && "focus" in client) {
            return client.focus();
          }
        }
        return self.clients.openWindow(url);
      }),
  );
});

/*
 * Consultation hors ligne : la page statique /hors-ligne et ses fichiers sont gardés en cache.
 * Quand une page ne peut pas être chargée faute de réseau, on l'ouvre à la place ; elle affiche la
 * copie gardée sur l'appareil (src/lib/hors-ligne.ts). Avec du réseau, rien ne vient du cache.
 */
const PAGE_HORS_LIGNE = "/hors-ligne";
const CACHE = "deeplan-hors-ligne-v1";

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "preparer-hors-ligne")
    event.waitUntil(preparerHorsLigne().catch(() => {}));
});

/** Garde la page et ses fichiers. La page est remplacée en dernier : jamais de version à moitié. */
async function preparerHorsLigne() {
  const page = await fetch(PAGE_HORS_LIGNE, { cache: "no-store" });
  if (!page.ok || page.redirected) return;
  const html = await page.clone().text();
  const fichiers = new Set(
    (html.match(/\/_next\/static\/[^"'\\\s)<>]+/g) || []).map(
      (f) => new URL(f.replace(/&amp;/g, "&"), self.location.origin).href,
    ),
  );
  const cache = await caches.open(CACHE);
  await Promise.all(
    [...fichiers].map(async (f) => {
      if (!(await cache.match(f))) await cache.add(f);
    }),
  );
  await cache.put(PAGE_HORS_LIGNE, page);
  // Fichiers d'une version précédente du site.
  for (const requete of await cache.keys()) {
    const { pathname, href } = new URL(requete.url);
    if (pathname !== PAGE_HORS_LIGNE && !fichiers.has(href))
      await cache.delete(requete);
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") event.respondWith(naviguer(request, url));
  else if (url.pathname.startsWith("/_next/static/"))
    event.respondWith(
      fetch(request).catch(async (erreur) => {
        const copie = await caches.match(request, { cacheName: CACHE });
        if (copie) return copie;
        throw erreur;
      }),
    );
});

async function naviguer(request, url) {
  try {
    return await fetch(request);
  } catch (erreur) {
    const page = await caches.match(PAGE_HORS_LIGNE, { cacheName: CACHE });
    if (!page) throw erreur; // jamais préparée : écran d'erreur habituel
    if (url.pathname === PAGE_HORS_LIGNE) return page;
    const cible = encodeURIComponent(url.pathname + url.search);
    return Response.redirect(`${PAGE_HORS_LIGNE}?cible=${cible}`);
  }
}

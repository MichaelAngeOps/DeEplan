"use client";

import { useEffect, useState } from "react";
import { BellOff, BellRing } from "lucide-react";
import { Button } from "@/components/ui";
import { pontBureau } from "@/lib/bureau";
import {
  enregistrerAbonnementPush,
  supprimerAbonnementPush,
} from "@/lib/actions/push";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

type Etat = "chargement" | "non_supporte" | "bureau" | "inactif" | "actif";

export function PushToggle() {
  const [etat, setEtat] = useState<Etat>("chargement");
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    // Application de bureau : pas de push (Electron n'a pas de service push), mais des
    // notifications du système tant que l'app est ouverte.
    const supporte =
      Boolean(VAPID) &&
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window;
    const etatInitial: Promise<Etat> = pontBureau()
      ? Promise.resolve("bureau")
      : supporte
        ? navigator.serviceWorker
            .register("/sw.js")
            .then((reg) => reg.pushManager.getSubscription())
            .then((sub): Etat => (sub ? "actif" : "inactif"))
            .catch((): Etat => "non_supporte")
        : Promise.resolve("non_supporte");
    etatInitial.then(setEtat);
  }, []);

  async function activer() {
    setEnCours(true);
    setErreur(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setErreur(
          "Autorisation refusée. Activez les notifications pour ce site dans votre navigateur.",
        );
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: VAPID,
      });
      const json = sub.toJSON() as {
        endpoint?: string;
        keys?: { p256dh?: string; auth?: string };
      };
      const res = await enregistrerAbonnementPush({
        endpoint: json.endpoint ?? "",
        keys: {
          p256dh: json.keys?.p256dh ?? "",
          auth: json.keys?.auth ?? "",
        },
      });
      if (res.ok) setEtat("actif");
      else {
        setErreur(res.erreur);
        await sub.unsubscribe().catch(() => {});
      }
    } catch {
      setErreur("Activation impossible.");
    } finally {
      setEnCours(false);
    }
  }

  async function desactiver() {
    setEnCours(true);
    setErreur(null);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await supprimerAbonnementPush(sub.endpoint);
        await sub.unsubscribe();
      }
      setEtat("inactif");
    } catch {
      setErreur("Désactivation impossible.");
    } finally {
      setEnCours(false);
    }
  }

  if (etat === "chargement" || etat === "non_supporte") return null;

  if (etat === "bureau") {
    return (
      <div className="mb-4 flex items-center gap-2.5 rounded-lg border border-hairline bg-canvas px-4 py-3">
        <BellRing size={16} className="flex-none text-success" />
        <span className="text-caption text-ink">
          Tant que l&apos;application DeEplan est ouverte, même réduite, vos notifications
          s&apos;affichent sur votre ordinateur.
        </span>
      </div>
    );
  }

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-hairline bg-canvas px-4 py-3">
      <div className="flex items-center gap-2.5">
        {etat === "actif" ? (
          <BellRing size={16} className="text-success" />
        ) : (
          <BellOff size={16} className="text-ink-48" />
        )}
        <span className="text-caption text-ink">
          Notifications push{" "}
          {etat === "actif" ? "activées sur cet appareil" : "désactivées"}
        </span>
      </div>
      <Button
        size="sm"
        variant={etat === "actif" ? "secondary" : "primary"}
        onClick={etat === "actif" ? desactiver : activer}
        disabled={enCours}
      >
        {enCours ? "…" : etat === "actif" ? "Désactiver" : "Activer"}
      </Button>
      {erreur && (
        <p role="alert" className="w-full text-fine text-danger">
          {erreur}
        </p>
      )}
    </div>
  );
}

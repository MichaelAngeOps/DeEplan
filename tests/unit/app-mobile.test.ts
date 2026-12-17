import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  cheminRetourConnexion,
  partageAnnule,
  pontMobile,
  RETOUR_CONNEXION_APP,
} from "@/lib/app-mobile";

describe("retour de la connexion Google dans l'app", () => {
  it("transmet seulement le code au site", () => {
    expect(cheminRetourConnexion(`${RETOUR_CONNEXION_APP}?code=abc-123&next=//pirate.test`)).toBe(
      "/auth/callback?code=abc-123",
    );
    expect(cheminRetourConnexion(`${RETOUR_CONNEXION_APP}?code=a%26next%3D%2Fx`)).toBe(
      "/auth/callback?code=a%26next%3D%2Fx",
    );
  });

  it("une connexion refusée ramène à la page de connexion", () => {
    expect(cheminRetourConnexion(`${RETOUR_CONNEXION_APP}?error=access_denied`)).toBe("/auth/callback");
  });

  it("ignore toute autre adresse", () => {
    for (const u of [
      "",
      "com.deeplan.app://autre?code=a",
      "com.deeplan.app://auth/callback/x?code=a",
      "https://auth/callback?code=a",
      "autre.app://auth/callback?code=a",
    ])
      expect(cheminRetourConnexion(u), u).toBeNull();
  });

  it("Android ouvre l'app pour cette adresse", () => {
    const manifeste = readFileSync("mobile/android/app/src/main/AndroidManifest.xml", "utf8");
    const { protocol, host, pathname } = new URL(RETOUR_CONNEXION_APP);
    expect(manifeste).toContain(
      `<data android:scheme="${protocol.slice(0, -1)}" android:host="${host}" android:path="${pathname}" />`,
    );
  });
});

it("partage fermé par l'utilisateur : ni erreur ni lien de secours", () => {
  expect(partageAnnule(new DOMException("x", "AbortError"))).toBe(true);
  expect(partageAnnule(new Error("Share canceled"))).toBe(true);
  expect(partageAnnule(new Error("Unsupported url"))).toBe(false);
});

it("pas de pont hors de l'app", () => expect(pontMobile()).toBeNull());

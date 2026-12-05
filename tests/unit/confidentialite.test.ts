import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHEMIN_CONFIDENTIALITE, CONFIDENTIALITE } from "@/lib/confidentialite";

describe("politique de confidentialité (M5)", () => {
  it("ne publie aucun champ à compléter", () => {
    for (const [cle, valeur] of Object.entries(CONFIDENTIALITE))
      expect(valeur, cle).not.toMatch(/COMPLÉTER|^\s*$/i);
  });

  it("donne une adresse de contact valable", () => {
    expect(CONFIDENTIALITE.email).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/);
  });

  it("reste lisible sans être connecté", () => {
    const proxy = readFileSync("src/proxy.ts", "utf8");
    expect(proxy).toContain(`"${CHEMIN_CONFIDENTIALITE}"`);
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHEMIN_CONDITIONS, CONDITIONS } from "@/lib/conditions";

describe("conditions d'utilisation", () => {
  it("ne publie aucun champ à compléter", () => {
    for (const [cle, valeur] of Object.entries(CONDITIONS))
      expect(String(valeur), cle).not.toMatch(/COMPLÉTER|^\s*$/i);
  });

  it("donne une adresse de contact valable", () => {
    expect(CONDITIONS.email).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/);
  });

  it("garde le même âge minimum que la politique de confidentialité", () => {
    const page = readFileSync("src/app/confidentialite/page.tsx", "utf8");
    expect(page).toContain(`${CONDITIONS.ageMinimum} ans et plus`);
  });

  it("reste lisible sans être connecté", () => {
    const proxy = readFileSync("src/proxy.ts", "utf8");
    expect(proxy).toContain(`"${CHEMIN_CONDITIONS}"`);
  });

  it("est proposée à l'inscription", () => {
    const mention = readFileSync("src/components/auth/MentionConfidentialite.tsx", "utf8");
    expect(mention).toContain("CHEMIN_CONDITIONS");
  });
});

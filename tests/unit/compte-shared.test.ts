import { describe, expect, it } from "vitest";
import { messageResponsable, messageSuppressionRefusee } from "@/lib/compte-shared";

describe("refus de suppression d'un compte responsable (M3)", () => {
  it("nomme le département renvoyé par la base", () => {
    expect(
      messageSuppressionRefusee({
        message: "Ce compte gere le departement Chorale du dimanche.",
        hint: "compte_responsable",
      }),
    ).toBe(messageResponsable("Chorale du dimanche"));
    expect(messageResponsable("X")).toContain("Contactez l'administrateur");
  });

  it("reste lisible si le nom manque", () => {
    expect(messageSuppressionRefusee({ message: "autre", hint: "compte_responsable" })).toBe(
      "Votre compte gère un département. Contactez l'administrateur de DeEplan pour le supprimer.",
    );
  });

  it("toute autre erreur n'est pas traduite (elle est journalisée)", () => {
    expect(messageSuppressionRefusee({ message: "boom", hint: null })).toBeNull();
    expect(messageSuppressionRefusee({ message: "Ce compte gere le departement X." })).toBeNull();
  });
});

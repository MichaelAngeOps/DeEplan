import { describe, expect, it } from "vitest";
import { destinationAccueil, espaceDuChemin } from "@/lib/dernier-espace";

describe("dernier espace ouvert (ouverture des apps)", () => {
  it("reconnaît l'espace d'un chemin", () => {
    expect(espaceDuChemin("/responsable/dashboard")).toBe("responsable");
    expect(espaceDuChemin("/responsable")).toBe("responsable");
    expect(espaceDuChemin("/star/calendrier")).toBe("star");
    expect(espaceDuChemin("/starter")).toBeNull();
    expect(espaceDuChemin("/compte")).toBeNull();
    expect(espaceDuChemin("/")).toBeNull();
  });

  it("« / » mène droit au dernier espace", () => {
    expect(destinationAccueil("responsable")).toBe("/responsable/dashboard");
    expect(destinationAccueil("star")).toBe("/star/calendrier");
  });

  it("sans souvenir valable, on passe par le tri habituel", () => {
    expect(destinationAccueil(undefined)).toBe("/apres-login");
    expect(destinationAccueil("")).toBe("/apres-login");
    expect(destinationAccueil("admin")).toBe("/apres-login");
    expect(destinationAccueil("/https://ailleurs.example")).toBe("/apres-login");
  });
});

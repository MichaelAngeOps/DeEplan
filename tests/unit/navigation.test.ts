import { describe, expect, it } from "vitest";
import {
  RESPONSABLE_MENU,
  RESPONSABLE_NAV,
  RESPONSABLE_ONGLETS,
  titrePage,
} from "@/lib/navigation";

describe("navigation mobile du responsable (M2)", () => {
  it("4 onglets de suivi, dans l'ordre retenu", () => {
    expect(RESPONSABLE_ONGLETS).toEqual([
      "/responsable/dashboard",
      "/responsable/planning",
      "/responsable/stars",
      "/responsable/notifications",
    ]);
  });

  it("chaque page est joignable sur téléphone, par un onglet ou par le menu", () => {
    const joignables = [...RESPONSABLE_ONGLETS, ...RESPONSABLE_MENU].sort();
    expect(joignables).toEqual(RESPONSABLE_NAV.map((e) => e.href).sort());
    expect(RESPONSABLE_MENU).toEqual([
      "/responsable/structure",
      "/responsable/validations",
      "/responsable/annonces",
    ]);
  });
});

describe("titre de l'en-tête mobile", () => {
  it("prend le libellé de la page", () => {
    expect(titrePage("/responsable/planning", "responsable")).toBe("Planification mensuelle");
    expect(titrePage("/star/disponibilites", "star")).toBe("Mes disponibilités");
  });

  it("une sous-page prend le titre de sa section", () => {
    expect(titrePage("/responsable/stars/abc", "responsable")).toBe("Annuaire des stars");
    expect(titrePage("/star/formulaires/abc", "star")).toBe("Formulaires");
  });

  it("ne confond pas deux pages au début identique", () => {
    expect(titrePage("/responsable/starsX", "responsable")).toBe("DeEplan");
  });

  it("repli sur DeEplan hors navigation", () => {
    expect(titrePage("/ailleurs", "star")).toBe("DeEplan");
  });
});

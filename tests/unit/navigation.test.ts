import { describe, expect, it } from "vitest";
import {
  RESPONSABLE_MENU,
  RESPONSABLE_NAV,
  RESPONSABLE_ONGLETS,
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

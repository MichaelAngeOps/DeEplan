import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHEMIN_HORS_LIGNE, cibleSure, creerCopie, lireCopie } from "@/lib/hors-ligne";

const copie = creerCopie(
  {
    moisCalendrier: [{ annee: 2026, mois: 12 }],
    shifts: {},
    moisDispos: [{ annee: 2026, mois: 12 }],
    dispos: { "2026-12-20": "disponible" },
  },
  new Date("2026-12-16T19:30:00Z"),
);

describe("copie hors ligne", () => {
  it("relit une copie enregistrée", () => {
    expect(lireCopie(JSON.stringify(copie))).toEqual(copie);
    expect(copie.enregistreLe).toBe("2026-12-16T19:30:00.000Z");
  });

  it("ignore une copie absente, abîmée, incomplète ou d'une autre version", () => {
    for (const brut of [
      null,
      "",
      "{",
      "null",
      "[]",
      JSON.stringify({ ...copie, version: 0 }),
      JSON.stringify({ ...copie, shifts: null }),
      JSON.stringify({ ...copie, moisCalendrier: [] }),
      JSON.stringify({ ...copie, enregistreLe: "hier" }),
    ])
      expect(lireCopie(brut), String(brut)).toBeNull();
  });
});

describe("page rouverte au retour du réseau", () => {
  const site = "https://deeplan.test";

  it("garde un chemin interne et ses paramètres", () => {
    expect(cibleSure("/star/calendrier?mois=2026-12", site)).toBe("/star/calendrier?mois=2026-12");
  });

  it("refuse un autre site, un script et la page hors ligne elle-même", () => {
    for (const c of [null, "//pirate.test/x", "/\\pirate.test", "https://pirate.test", "javascript:alert(1)", "/hors-ligne?cible=/x"])
      expect(cibleSure(c, site), String(c)).toBe("/");
  });
});

describe("accord avec le service worker et le proxy", () => {
  it("la même page est gardée en cache et lisible sans session", () => {
    expect(readFileSync("public/sw.js", "utf8")).toContain(`"${CHEMIN_HORS_LIGNE}"`);
    expect(readFileSync("src/proxy.ts", "utf8")).toContain("|hors-ligne|");
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHEMIN_HORS_LIGNE, cibleSure, creerCopie, espaceAAfficher, lireCopie } from "@/lib/hors-ligne";

const star = creerCopie(
  { espace: "star", mois: [{ annee: 2026, mois: 12 }], shifts: {} },
  new Date("2026-12-16T19:30:00Z"),
);
const responsable = creerCopie(
  { espace: "responsable", jours: { "2026-12-17": [] } },
  new Date("2026-12-17T08:00:00Z"),
);

describe("copie hors ligne", () => {
  it("relit une copie enregistrée", () => {
    expect(lireCopie(JSON.stringify(star), "star")).toEqual(star);
    expect(lireCopie(JSON.stringify(responsable), "responsable")).toEqual(responsable);
  });

  it("ignore une copie absente, abîmée, incomplète, d'un autre espace ou d'une autre version", () => {
    for (const brut of [
      null,
      "",
      "{",
      "null",
      "[]",
      JSON.stringify(responsable),
      JSON.stringify({ ...star, version: 1 }),
      JSON.stringify({ ...star, shifts: null }),
      JSON.stringify({ ...star, mois: [] }),
      JSON.stringify({ ...star, enregistreLe: "hier" }),
    ])
      expect(lireCopie(brut, "star"), String(brut)).toBeNull();
  });
});

describe("espace affiché hors ligne", () => {
  it("suit la page demandée", () => {
    expect(espaceAAfficher("/star/disponibilites", { star, responsable })).toBe("star");
    expect(espaceAAfficher("/responsable/planning", { star, responsable })).toBe("responsable");
  });

  it("sinon le dernier espace utilisé, ou le seul disponible", () => {
    expect(espaceAAfficher("/", { star, responsable })).toBe("responsable");
    expect(espaceAAfficher("/responsable/planning", { star, responsable: null })).toBe("star");
    expect(espaceAAfficher("/", { star: null, responsable: null })).toBeNull();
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

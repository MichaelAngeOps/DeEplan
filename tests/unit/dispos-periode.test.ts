import { describe, expect, it } from "vitest";
import {
  dateSaisissable,
  moisEnSaisie,
  periodeSaisie,
  saisieOuverte,
} from "@/lib/dispos-periode";

describe("période de saisie des disponibilités (V5)", () => {
  it("février : du 24 janvier au 5 février", () => {
    expect(periodeSaisie(2027, 2)).toEqual({
      ouverture: "2027-01-24",
      fermeture: "2027-02-05",
    });
    expect(periodeSaisie(2027, 1)).toEqual({
      ouverture: "2026-12-24",
      fermeture: "2027-01-05",
    });
  });

  it("bornes incluses", () => {
    expect(saisieOuverte(2027, 2, "2027-01-23")).toBe(false);
    expect(saisieOuverte(2027, 2, "2027-01-24")).toBe(true);
    expect(saisieOuverte(2027, 2, "2027-02-05")).toBe(true);
    expect(saisieOuverte(2027, 2, "2027-02-06")).toBe(false);
  });

  it("mois en saisie selon le jour", () => {
    expect(moisEnSaisie("2026-12-24")).toEqual({ annee: 2027, mois: 1 });
    expect(moisEnSaisie("2027-01-05")).toEqual({ annee: 2027, mois: 1 });
    expect(moisEnSaisie("2027-01-06")).toBeNull();
    expect(moisEnSaisie("2027-01-23")).toBeNull();
    expect(moisEnSaisie("2027-01-31")).toEqual({ annee: 2027, mois: 2 });
  });

  it("une date n'est saisissable que pendant la période de son mois", () => {
    expect(dateSaisissable("2027-02-14", "2027-01-30")).toBe(true);
    expect(dateSaisissable("2027-01-30", "2027-01-30")).toBe(false);
    expect(dateSaisissable("2027-03-01", "2027-01-30")).toBe(false);
  });
});

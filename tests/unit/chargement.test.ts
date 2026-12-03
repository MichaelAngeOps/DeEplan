import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * Convention du prompt §4 : tout écran qui attend des données affiche un état
 * de chargement explicite. Une page serveur qui attend (`await`) doit donc
 * avoir un `loading.tsx` dans son dossier ou dans un dossier parent propre à
 * sa page (ex. `formulaires/` couvre `formulaires/[id]`). Les racines des
 * espaces (`responsable/`, `star/`) et `app/` ne comptent pas : un écran
 * générique y masquerait l'oubli d'une page.
 */

const APP = join(dirname(fileURLToPath(import.meta.url)), "../../src/app");
const RACINES_EXCLUES = new Set([APP, join(APP, "responsable"), join(APP, "star")]);

function pages(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return pages(chemin);
    return nom === "page.tsx" ? [chemin] : [];
  });
}

function attendDesDonnees(page: string): boolean {
  const source = readFileSync(page, "utf8");
  if (/^\s*["']use client["']/.test(source)) return false;
  return /\bawait\b/.test(source);
}

function aUnChargement(page: string): boolean {
  let dossier = dirname(page);
  while (!RACINES_EXCLUES.has(dossier) && dossier.startsWith(APP)) {
    if (existsSync(join(dossier, "loading.tsx"))) return true;
    dossier = dirname(dossier);
  }
  return false;
}

describe("écrans de chargement", () => {
  const pagesServeur = pages(APP).filter(attendDesDonnees);

  it("trouve les pages qui attendent des données", () => {
    expect(pagesServeur.length).toBeGreaterThanOrEqual(20);
  });

  it("chaque page qui attend des données a son écran de chargement", () => {
    const manquantes = pagesServeur
      .filter((p) => !aUnChargement(p))
      .map((p) => relative(APP, p));
    expect(manquantes).toEqual([]);
  });

  it("aucun écran générique à la racine d'un espace", () => {
    for (const racine of RACINES_EXCLUES) {
      expect(existsSync(join(racine, "loading.tsx")), relative(APP, racine) || "app").toBe(false);
    }
  });
});

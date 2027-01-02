import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { estSombre, lireApparence, SCRIPT_APPARENCE } from "@/lib/apparence";

describe("mode sombre", () => {
  it("lit le choix enregistré, « Automatique » par défaut", () => {
    expect(lireApparence("sombre")).toBe("sombre");
    expect(lireApparence("clair")).toBe("clair");
    expect(lireApparence(null)).toBe("auto");
    expect(lireApparence("n'importe quoi")).toBe("auto");
  });

  it("suit le système seulement en automatique", () => {
    expect(estSombre("auto", true)).toBe(true);
    expect(estSombre("auto", false)).toBe(false);
    expect(estSombre("clair", true)).toBe(false);
    expect(estSombre("sombre", false)).toBe(true);
  });

  it("le script d'avant affichage est du JavaScript valable", () => {
    expect(() => new Function(SCRIPT_APPARENCE)).not.toThrow();
  });

  it("chaque couleur claire a sa valeur sombre", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    const racine = css.slice(css.indexOf(":root {"), css.indexOf("\n}\n", css.indexOf(":root {")));
    const sombre = css.slice(css.indexOf("html.dark {"), css.indexOf("\n}\n", css.indexOf("html.dark {")));
    const jetons = [...racine.matchAll(/--c-([a-z0-9-]+):/g)].map((m) => m[1]);
    expect(jetons.length).toBeGreaterThan(15);
    const identiques = ["on-dark", "on-dark-muted"]; // texte sur la barre de côté, déjà sombre
    for (const j of jetons.filter((x) => !identiques.includes(x))) expect(sombre, j).toContain(`--c-${j}:`);
  });

  it("Tailwind lit les couleurs dans les variables", () => {
    const config = readFileSync("tailwind.config.ts", "utf8");
    expect(config).not.toMatch(/(ink|canvas|parchment|hairline|accent|success|danger|warning)[^\n]*"#[0-9a-f]{6}"/i);
  });
});

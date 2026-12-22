import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { creerBase, en, ID, preparerDeuxDepartements } from "./outils";

/** Noms de département uniques (migration 20261222140000). Existants : « Département A » et « B ». */
describe("nom de département unique", () => {
  let db: PGlite;
  const nouveau = "00000000-0000-4000-8000-0000000000c1";

  beforeAll(async () => {
    db = await creerBase();
    await preparerDeuxDepartements(db);
    await db.query("insert into auth.users (id) values ($1)", [nouveau]);
    await db.query(
      "insert into utilisateurs (id, email, nom, prenom) values ($1, 'c@test.local', 'Test', 'C')",
      [nouveau],
    );
  });
  afterAll(() => db.close());

  const creer = (nom: string) =>
    en(db, nouveau, "insert into departements (nom, responsable_id) values ($1, $2)", [nom, nouveau]);

  it.each(["Département A", "département a", "  DEPARTEMENT   A ", "Dèpartement A"])(
    "refuse « %s », même nom que « Département A »",
    async (nom) => {
      await expect(creer(nom)).rejects.toThrow(/departements_nom_unique/);
    },
  );

  it.each([
    ["Département A", true],
    ["  departement  a", true],
    ["Département C", false],
  ])("nom_departement_pris(« %s ») = %s, même sans connexion", async (nom, attendu) => {
    const [r] = await en<{ pris: boolean }>(db, null, "select public.nom_departement_pris($1) as pris", [nom]);
    expect(r.pris).toBe(attendu);
  });

  it("accepte un nom différent", async () => {
    await expect(creer("Département A Gatineau")).resolves.toEqual([]);
  });

  it("refuse de renommer un département avec le nom d'un autre", async () => {
    await expect(
      en(db, ID.respB, "update departements set nom = 'DÉPARTEMENT A' where id = $1", [ID.deptB]),
    ).rejects.toThrow(/departements_nom_unique/);
  });
});

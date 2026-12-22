import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { creerBase, en, ID, preparerDeuxDepartements } from "./outils";

const JOUR = "2027-01-10";

/** Fonctions SECURITY DEFINER fermées aux visiteurs (migration 20261222120000). */
describe("fonctions fermées aux visiteurs", () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await creerBase();
    await preparerDeuxDepartements(db);
    await db.query(
      `insert into disponibilites (star_id, date, statut) values
         ($1, $3, 'disponible'), ($2, $3, 'disponible')`,
      [ID.starA, ID.starB, JOUR],
    );
    await db.query(
      `insert into plannings (star_id, poste_id, date, cree_par) values
         ($1, $3, $5, $6), ($2, $4, $5, $7)`,
      [ID.starA, ID.starB, ID.posteA, ID.posteB, JOUR, ID.respA, ID.respB],
    );
    await db.query(
      `insert into push_subscriptions (user_id, endpoint, p256dh, auth) values
         ($1, 'https://push/star-a', 'k', 'a'), ($2, 'https://push/star-b', 'k', 'a')`,
      [ID.starA, ID.starB],
    );
  });
  afterAll(() => db.close());

  it.each([
    "select public.push_subscriptions_pour('00000000-0000-4000-8000-0000000000a1')",
    "select public.stars_planifies_le(array['00000000-0000-4000-8000-0000000000a1']::uuid[], '2027-01-10', null)",
    "select public.supprimer_abonnement_push('https://push/star-a')",
    "select public.notifier_stars_sans_departement()",
    "select public.sync_statut_role_star()",
  ])("un visiteur ne peut pas appeler : %s", async (sql) => {
    await expect(en(db, null, sql)).rejects.toThrow(/permission denied/);
  });

  it("un utilisateur connecté ne peut pas appeler une fonction de déclencheur", async () => {
    await expect(
      en(db, ID.respA, "select public.sync_statut_role_star()"),
    ).rejects.toThrow(/permission denied/);
  });

  it("les déclencheurs fonctionnent toujours (création de département, nouvelle demande)", async () => {
    const dept = "00000000-0000-4000-8000-000000000d0c";
    await en(
      db,
      ID.respA,
      "insert into departements (id, nom, responsable_id) values ($1, 'Département C', $2)",
      [dept, ID.respA],
    );
    await en(
      db,
      ID.starB,
      "insert into demandes_departement (star_id, departement_id) values ($1, $2)",
      [ID.starB, dept],
    );
    const lignes = await db.query("select 1 from demandes_departement where departement_id = $1", [dept]);
    expect(lignes.rows).toHaveLength(1);
  });

  it("stars_planifies_le : le responsable voit ses stars, pas ceux d'un autre département", async () => {
    const lignes = await en<{ star_id: string }>(
      db,
      ID.respA,
      "select public.stars_planifies_le($1::uuid[], $2, null) as star_id",
      [[ID.starA, ID.starB], JOUR],
    );
    expect(lignes.map((l) => l.star_id)).toEqual([ID.starA]);
  });

  it("stars_planifies_le : un star ne voit rien", async () => {
    const lignes = await en(
      db,
      ID.starB,
      "select public.stars_planifies_le($1::uuid[], $2, null)",
      [[ID.starA, ID.starB], JOUR],
    );
    expect(lignes).toHaveLength(0);
  });

  it("supprimer_abonnement_push : sans effet sur l'abonnement d'un autre département", async () => {
    await en(db, ID.respA, "select public.supprimer_abonnement_push('https://push/star-b')");
    const reste = await db.query("select 1 from push_subscriptions where endpoint = 'https://push/star-b'");
    expect(reste.rows).toHaveLength(1);
  });

  it("supprimer_abonnement_push : le responsable supprime celui de son star, le star le sien", async () => {
    await en(db, ID.respA, "select public.supprimer_abonnement_push('https://push/star-a')");
    await en(db, ID.starB, "select public.supprimer_abonnement_push('https://push/star-b')");
    const reste = await db.query("select 1 from push_subscriptions");
    expect(reste.rows).toHaveLength(0);
  });

  it("push_subscriptions_pour reste disponible pour un utilisateur connecté", async () => {
    await expect(
      en(db, ID.respA, "select * from public.push_subscriptions_pour($1)", [ID.starA]),
    ).resolves.toEqual([]);
  });
});

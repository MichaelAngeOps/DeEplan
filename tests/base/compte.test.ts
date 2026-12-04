import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { creerBase, en, ID, preparerDeuxDepartements } from "./outils";

const PASSE = "2020-01-05";
const PASSE_2 = "2020-01-12";
const FUTUR = "2099-03-10";
const FUTUR_2 = "2099-04-02";

describe("suppression de son propre compte (M3)", () => {
  let db: PGlite;

  beforeEach(async () => {
    db = await creerBase();
    await preparerDeuxDepartements(db);
  });
  afterEach(() => db.close());

  async function shift(star: string, poste: string, cree_par: string, date: string) {
    await db.query(
      `insert into disponibilites (star_id, date, statut) values ($1, $2, 'disponible')
       on conflict (star_id, date) do nothing`,
      [star, date],
    );
    await db.query(
      "insert into plannings (star_id, poste_id, date, cree_par) values ($1, $2, $3, $4)",
      [star, poste, date, cree_par],
    );
  }
  const supprimer = (qui: string | null) => en(db, qui, "select public.supprimer_mon_compte()");
  const compter = async (sql: string, params: unknown[] = []) =>
    Number((await db.query<{ n: number }>(`select count(*)::int as n from ${sql}`, params)).rows[0].n);

  it("refusée sans connexion", async () => {
    await expect(supprimer(null)).rejects.toThrow();
  });

  it("refusée au responsable qui possède un département, sans rien effacer", async () => {
    await shift(ID.starA, ID.posteA, ID.respA, FUTUR);
    await expect(supprimer(ID.respA)).rejects.toThrow(/gere le departement Département A/);
    expect(await compter("auth.users where id = $1", [ID.respA])).toBe(1);
    expect(await compter("departements where id = $1", [ID.deptA])).toBe(1);
    expect(await compter("plannings")).toBe(1);
  });

  it("refusée aussi quand le responsable cumule le rôle star", async () => {
    await db.query("insert into roles_utilisateurs (utilisateur_id, role) values ($1, 'star')", [ID.respA]);
    await expect(supprimer(ID.respA)).rejects.toThrow(/gere le departement/);
    expect(await compter("utilisateurs where id = $1", [ID.respA])).toBe(1);
  });

  it("star : passé anonymisé, à venir supprimé, responsable prévenu sans le nom", async () => {
    await shift(ID.starA, ID.posteA, ID.respA, PASSE);
    await shift(ID.starA, ID.posteA, ID.respA, PASSE_2);
    await shift(ID.starA, ID.posteA, ID.respA, FUTUR_2);
    await shift(ID.starA, ID.posteA, ID.respA, FUTUR);
    await shift(ID.starB, ID.posteB, ID.respB, FUTUR);

    await supprimer(ID.starA);

    const restants = (
      await db.query<{ star_id: string | null; date: string }>(
        "select star_id, date::text from plannings where poste_id = $1 order by date",
        [ID.posteA],
      )
    ).rows;
    expect(restants).toEqual([
      { star_id: null, date: PASSE },
      { star_id: null, date: PASSE_2 },
    ]);

    const notes = (
      await db.query<{ utilisateur_id: string; type: string; contenu: string; lien: string }>(
        "select utilisateur_id, type, contenu, lien from notifications where type = 'compte_supprime'",
      )
    ).rows;
    expect(notes).toEqual([
      {
        utilisateur_id: ID.respA,
        type: "compte_supprime",
        contenu: "Un star a supprimé son compte. Shifts à réattribuer : 10/03 (Poste A), 02/04 (Poste A).",
        lien: "/responsable/planning?mois=2099-03",
      },
    ]);
    expect(notes[0].contenu).not.toMatch(/Compte|Test/);

    // L'autre département n'est pas touché.
    expect(await compter("plannings where star_id = $1", [ID.starB])).toBe(1);
  });

  it("star : plus aucune donnée personnelle", async () => {
    await shift(ID.starA, ID.posteA, ID.respA, PASSE);
    await db.query(
      "insert into notifications (utilisateur_id, type, contenu) values ($1, 'annonce', 'x')",
      [ID.starA],
    );
    await db.query(
      "insert into push_subscriptions (user_id, endpoint, p256dh, auth) values ($1, 'https://e', 'k', 'a')",
      [ID.starA],
    );

    await supprimer(ID.starA);

    for (const [table, colonne] of [
      ["auth.users", "id"],
      ["utilisateurs", "id"],
      ["roles_utilisateurs", "utilisateur_id"],
      ["disponibilites", "star_id"],
      ["star_sections", "star_id"],
      ["demandes_departement", "star_id"],
      ["notifications", "utilisateur_id"],
      ["push_subscriptions", "user_id"],
      ["formulaire_reponses", "star_id"],
      ["plannings", "star_id"],
    ]) {
      expect(await compter(`${table} where ${colonne} = $1`, [ID.starA]), table).toBe(0);
    }
  });

  it("chacun ne supprime que son propre compte", async () => {
    await supprimer(ID.starA);
    expect(await compter("utilisateurs where id in ($1, $2, $3)", [ID.starB, ID.respA, ID.respB])).toBe(3);
  });

  it("un star sans shift : aucune notification", async () => {
    await supprimer(ID.starEnAttente);
    expect(await compter("notifications where type = 'compte_supprime'")).toBe(0);
    expect(await compter("utilisateurs where id = $1", [ID.starEnAttente])).toBe(0);
  });

  it("tout ou rien : un échec en cours de route annule l'anonymisation et les notifications", async () => {
    await shift(ID.starA, ID.posteA, ID.respA, PASSE);
    await shift(ID.starA, ID.posteA, ID.respA, FUTUR);
    // Une annonce rattachée au star bloque la suppression de son profil (clé sans cascade).
    await db.query(
      "insert into annonces (departement_id, responsable_id, titre, contenu) values ($1, $2, 't', 'c')",
      [ID.deptA, ID.starA],
    );
    await expect(supprimer(ID.starA)).rejects.toThrow();
    expect(await compter("plannings where star_id = $1", [ID.starA])).toBe(2);
    expect(await compter("notifications where type = 'compte_supprime'")).toBe(0);
    expect(await compter("utilisateurs where id = $1", [ID.starA])).toBe(1);
  });
});

describe("shift sans star : réservé à l'anonymisation du passé", () => {
  let db: PGlite;

  beforeEach(async () => {
    db = await creerBase();
    await preparerDeuxDepartements(db);
    for (const date of [PASSE, FUTUR]) {
      await db.query("insert into disponibilites (star_id, date, statut) values ($1, $2, 'disponible')", [ID.starA, date]);
      await db.query("insert into plannings (star_id, poste_id, date, cree_par) values ($1, $2, $3, $4)", [ID.starA, ID.posteA, date, ID.respA]);
    }
  });
  afterEach(() => db.close());

  it("le responsable ne peut pas créer un shift sans star", async () => {
    await expect(
      en(db, ID.respA, "insert into plannings (star_id, poste_id, date, cree_par) values (null, $1, '2099-05-01', $2)", [ID.posteA, ID.respA]),
    ).rejects.toThrow(/attribue a un star/);
  });

  it("ni vider un shift à venir", async () => {
    await expect(
      en(db, ID.respA, "update plannings set star_id = null where date = $1", [FUTUR]),
    ).rejects.toThrow(/attribue a un star/);
  });

  it("un shift passé anonymisé ne peut être réattribué qu'à un candidat valable", async () => {
    await db.query("update plannings set star_id = null where date = $1", [PASSE]);
    await expect(
      en(db, ID.respA, "update plannings set star_id = $1 where date = $2", [ID.starB, PASSE]),
    ).rejects.toThrow(/section/);
  });
});

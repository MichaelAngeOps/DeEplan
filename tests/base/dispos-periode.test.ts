import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { saisieOuverte } from "@/lib/dispos-periode";
import {
  creerBase,
  en,
  ID,
  preparerDeuxDepartements,
  simulerAujourdhui,
} from "./outils";

describe("V5 — période de saisie des disponibilités (24 du mois précédent → 5 du mois)", () => {
  let db: PGlite;

  const ouverte = async (date: string, aujourdhui: string) =>
    (
      await db.query<{ o: boolean }>(
        "select public.dispos_periode_ouverte($1, $2) as o",
        [date, aujourdhui],
      )
    ).rows[0].o;
  const declarer = (
    date: string,
    statut = "disponible",
    star: string = ID.starA,
  ) =>
    en(
      db,
      star,
      `insert into disponibilites (star_id, date, statut) values ($1, $2, $3)
       on conflict (star_id, date) do update set statut = excluded.statut`,
      [star, date, statut],
    );
  const effacer = (date: string) =>
    en(
      db,
      ID.starA,
      "delete from disponibilites where star_id = $1 and date = $2",
      [ID.starA, date],
    );
  const rappels = async (jour: string) =>
    (
      await db.query<{ n: number }>(
        "select public.rappels_disponibilites($1) as n",
        [jour],
      )
    ).rows[0].n;
  const notifs = async () =>
    (
      await db.query<{ utilisateur_id: string; contenu: string; lien: string }>(
        "select utilisateur_id, contenu, lien from notifications where type = 'rappel_dispos' order by utilisateur_id",
      )
    ).rows;

  beforeAll(async () => {
    db = await creerBase();
    await preparerDeuxDepartements(db);
    // starB validé lui aussi, pour avoir deux destinataires.
    await db.query(
      "update roles_utilisateurs set statut = 'valide' where utilisateur_id in ($1, $2)",
      [ID.starA, ID.starB],
    );
  });
  afterAll(() => db.close());
  beforeEach(async () => {
    await db.exec("delete from notifications; delete from disponibilites;");
  });

  it("calcule la période : février se saisit du 24 janvier au 5 février", async () => {
    expect(await ouverte("2099-02-14", "2099-01-23")).toBe(false);
    expect(await ouverte("2099-02-14", "2099-01-24")).toBe(true);
    expect(await ouverte("2099-02-14", "2099-02-05")).toBe(true);
    expect(await ouverte("2099-02-14", "2099-02-06")).toBe(false);
    // Le 25 janvier, janvier est déjà fermé et mars pas encore ouvert.
    expect(await ouverte("2099-01-28", "2099-01-25")).toBe(false);
    expect(await ouverte("2099-03-02", "2099-01-25")).toBe(false);
    // Passage d'année : janvier se saisit du 24 décembre au 5 janvier.
    expect(await ouverte("2099-01-10", "2098-12-24")).toBe(true);
  });

  it("donne le même résultat que la règle de l'application, jour par jour sur deux ans", async () => {
    const { rows } = await db.query<{ jour: string; mois: string; o: boolean }>(
      `select to_char(j, 'YYYY-MM-DD') as jour, to_char(m, 'YYYY-MM') as mois,
              public.dispos_periode_ouverte(m::date, j::date) as o
       from generate_series('2098-11-01'::date, '2100-01-31'::date, interval '1 day') j,
            generate_series('2098-12-01'::date, '2100-01-01'::date, interval '1 month') m`,
    );
    const ecarts = rows.filter((r) => {
      const [a, m] = r.mois.split("-").map(Number);
      return saisieOuverte(a, m, r.jour) !== r.o;
    });
    expect(rows.length).toBeGreaterThan(6_000);
    expect(ecarts).toEqual([]);
  });

  it("pendant la période, le star ajoute, modifie et efface", async () => {
    await simulerAujourdhui(db, "2099-01-30");
    await declarer("2099-02-14");
    await declarer("2099-02-14", "indisponible");
    await effacer("2099-02-14");
  });

  it("hors période, le star ne peut plus rien changer pour ce mois", async () => {
    await db.query(
      "insert into disponibilites (star_id, date, statut) values ($1, '2099-02-14', 'disponible')",
      [ID.starA],
    );
    await simulerAujourdhui(db, "2099-02-06");
    await expect(declarer("2099-02-14", "indisponible")).rejects.toThrow(
      /fermee/,
    );
    await expect(effacer("2099-02-14")).rejects.toThrow(/fermee/);
    await expect(declarer("2099-02-20")).rejects.toThrow(/fermee/);
    // Mars n'est pas encore ouvert non plus.
    await expect(declarer("2099-03-10")).rejects.toThrow(/fermee/);
  });

  it("ne concerne que le star lui-même (suppression de compte comprise)", async () => {
    await simulerAujourdhui(db, "2099-02-06");
    const star = "00000000-0000-4000-8000-0000000000a9";
    await db.query("insert into auth.users (id) values ($1)", [star]);
    await db.query(
      "insert into utilisateurs (id, email, nom, prenom) values ($1, 'x@test.local', 'X', 'Y')",
      [star],
    );
    await db.query(
      "insert into disponibilites (star_id, date, statut) values ($1, '2099-02-14', 'disponible')",
      [star],
    );
    await en(db, star, "select public.supprimer_mon_compte()");
    const reste = await db.query(
      "select 1 from disponibilites where star_id = $1",
      [star],
    );
    expect(reste.rows).toHaveLength(0);
  });

  it("à l'ouverture, prévient tous les stars validés", async () => {
    await db.query(
      "insert into disponibilites (star_id, date, statut) values ($1, '2099-02-14', 'disponible')",
      [ID.starA],
    );
    expect(await rappels("2099-01-24")).toBe(2);
    const [n] = await notifs();
    expect(n.contenu).toBe(
      "Les disponibilités de février sont ouvertes jusqu'au 5 février. Remplissez-les dans « Mes disponibilités ».",
    );
    expect(n.lien).toBe("/star/disponibilites");
  });

  it("tous les 5 jours puis la veille, seulement ceux qui n'ont rien rempli", async () => {
    await db.query(
      "insert into disponibilites (star_id, date, statut) values ($1, '2099-02-14', 'indisponible')",
      [ID.starA],
    );
    expect(await rappels("2099-01-29")).toBe(1);
    expect((await notifs()).map((n) => n.utilisateur_id)).toEqual([ID.starB]);

    await db.exec("delete from notifications");
    expect(await rappels("2099-02-03")).toBe(1);
    expect((await notifs())[0].contenu).toMatch(
      /^Rappel : vous n'avez pas encore rempli/,
    );

    await db.exec("delete from notifications");
    expect(await rappels("2099-02-04")).toBe(1);
    expect((await notifs())[0].contenu).toBe(
      "Dernier rappel : la saisie des disponibilités de février se termine demain (5 février). Sans disponibilités, aucun shift ne pourra vous être attribué.",
    );
  });

  it("aucun rappel les autres jours, ni deux fois le même jour", async () => {
    for (const jour of [
      "2099-01-25",
      "2099-01-30",
      "2099-02-05",
      "2099-02-06",
      "2099-02-15",
      "2099-02-23",
    ])
      expect(await rappels(jour)).toBe(0);
    expect(await rappels("2099-01-24")).toBe(2);
    expect(await rappels("2099-01-24")).toBe(0);
  });

  it("ignore les stars en attente de validation", async () => {
    expect(await rappels("2099-01-24")).toBe(2);
    const ids = (await notifs()).map((n) => n.utilisateur_id);
    expect(ids).not.toContain(ID.starEnAttente);
  });

  it("personne ne peut lancer les rappels depuis l'application", async () => {
    await expect(
      en(db, ID.starA, "select public.rappels_disponibilites('2099-01-24')"),
    ).rejects.toThrow(/permission/);
  });
});

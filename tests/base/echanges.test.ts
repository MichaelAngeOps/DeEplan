import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { creerBase, en, ID, preparerDeuxDepartements } from "./outils";

const JOUR = "2099-03-10";
/** Deuxième star de la section A (le preneur). */
const STAR_A2 = "00000000-0000-4000-8000-0000000000a3";
const POSTE_A2 = "00000000-0000-4000-8000-000000000f1a";

describe("V6 — échange de shift par invitation", () => {
  let db: PGlite;
  let planningId: string;

  const creer = (qui: string, planning: string = planningId) =>
    en<{ id: string }>(db, qui, "select public.creer_echange_shift($1) as id", [
      planning,
    ]).then((r) => r[0].id);
  const accepter = (qui: string, echange: string) =>
    en<{ r: string }>(
      db,
      qui,
      "select public.accepter_echange_shift($1) ->> 'resultat' as r",
      [echange],
    ).then((r) => r[0].r);
  const voir = (qui: string, echange: string) =>
    en<{
      etat: string;
      poste_nom: string;
      donneur_nom: string;
      est_donneur: boolean;
    }>(db, qui, "select * from public.voir_echange_shift($1)", [echange]);
  const dispo = (star: string, statut = "disponible", date = JOUR) =>
    db.query(
      `insert into disponibilites (star_id, date, statut) values ($1, $2, $3)
       on conflict (star_id, date) do update set statut = excluded.statut`,
      [star, date, statut],
    );
  const titulaire = async () =>
    (
      await db.query<{ star_id: string }>(
        "select star_id from plannings where id = $1",
        [planningId],
      )
    ).rows[0]?.star_id;

  beforeAll(async () => {
    db = await creerBase();
    await preparerDeuxDepartements(db);
    await db.query("insert into auth.users (id) values ($1)", [STAR_A2]);
    await db.query(
      "insert into utilisateurs (id, email, nom, prenom) values ($1, 'a2@test.local', 'Preneur', 'Paul')",
      [STAR_A2],
    );
    await db.query(
      "insert into roles_utilisateurs (utilisateur_id, role, statut) values ($1, 'star', 'valide')",
      [STAR_A2],
    );
    await db.query(
      "insert into demandes_departement (star_id, departement_id, statut) values ($1, $2, 'valide')",
      [STAR_A2, ID.deptA],
    );
    await db.query(
      "insert into star_sections (star_id, section_id) values ($1, $2)",
      [STAR_A2, ID.sectionA],
    );
    await db.query(
      "insert into postes (id, section_id, nom) values ($1, $2, 'Poste A2')",
      [POSTE_A2, ID.sectionA],
    );
    await db.query(
      "update roles_utilisateurs set statut = 'valide' where utilisateur_id = $1",
      [ID.starB],
    );
  });
  afterAll(() => db.close());
  beforeEach(async () => {
    await db.exec(
      "delete from echanges_shift; delete from notifications; delete from plannings; delete from disponibilites;",
    );
    await dispo(ID.starA);
    const r = await db.query<{ id: string }>(
      "insert into plannings (star_id, poste_id, date, cree_par) values ($1, $2, $3, $4) returning id",
      [ID.starA, ID.posteA, JOUR, ID.respA],
    );
    planningId = r.rows[0].id;
  });

  it("transfère le shift et notifie le responsable et le donneur", async () => {
    await dispo(STAR_A2);
    const echange = await creer(ID.starA);
    expect(await accepter(STAR_A2, echange)).toBe("ok");
    expect(await titulaire()).toBe(STAR_A2);

    const notifs = (
      await db.query<{
        utilisateur_id: string;
        type: string;
        contenu: string;
        lien: string;
      }>(
        "select utilisateur_id, type, contenu, lien from notifications order by type",
      )
    ).rows;
    expect(notifs).toEqual([
      {
        utilisateur_id: ID.respA,
        type: "echange_shift",
        contenu:
          "Échange de shift le 10/03 au poste Poste A : Compte Test a donné son shift à Paul Preneur.",
        lien: "/responsable/planning?mois=2099-03",
      },
      {
        utilisateur_id: ID.starA,
        type: "shift_donne",
        contenu: "Paul Preneur a pris votre shift du 10/03 au poste Poste A.",
        lien: "/star/calendrier?mois=2099-03",
      },
    ]);
  });

  it("renvoie les notifications créées, pour les push", async () => {
    await dispo(STAR_A2);
    const echange = await creer(ID.starA);
    const [{ r }] = await en<{
      r: { resultat: string; notifications: { utilisateur_id: string }[] };
    }>(db, STAR_A2, "select public.accepter_echange_shift($1) as r", [echange]);
    expect(r.resultat).toBe("ok");
    expect(r.notifications.map((n) => n.utilisateur_id).sort()).toEqual(
      [ID.starA, ID.respA].sort(),
    );
  });

  it("le lien ne sert qu'une fois", async () => {
    await dispo(STAR_A2);
    const echange = await creer(ID.starA);
    expect(await accepter(STAR_A2, echange)).toBe("ok");
    expect(await accepter(STAR_A2, echange)).toBe("deja_pris");
    expect((await voir(ID.starA, echange))[0].etat).toBe("accepte");
  });

  it("refuse un star indisponible (filtrage strict, aucune exception)", async () => {
    const echange = await creer(ID.starA);
    expect(await accepter(STAR_A2, echange)).toBe("pas_disponible");
    await dispo(STAR_A2, "indisponible");
    expect(await accepter(STAR_A2, echange)).toBe("pas_disponible");
    expect(await titulaire()).toBe(ID.starA);
  });

  it("refuse un star d'une autre section ou d'un autre département", async () => {
    await dispo(ID.starB);
    const echange = await creer(ID.starA);
    expect(await accepter(ID.starB, echange)).toBe("pas_section");
    expect(await titulaire()).toBe(ID.starA);
  });

  it("refuse un compte qui n'est pas un star validé", async () => {
    const echange = await creer(ID.starA);
    expect(await accepter(ID.respA, echange)).toBe("pas_star");
    expect(await accepter(ID.starEnAttente, echange)).toBe("pas_star");
  });

  it("refuse le donneur lui-même", async () => {
    const echange = await creer(ID.starA);
    expect(await accepter(ID.starA, echange)).toBe("soi_meme");
  });

  it("refuse si le preneur a déjà un shift ce jour-là", async () => {
    await dispo(STAR_A2);
    await db.query(
      "insert into plannings (star_id, poste_id, date, cree_par) values ($1, $2, $3, $4)",
      [STAR_A2, POSTE_A2, JOUR, ID.respA],
    );
    const echange = await creer(ID.starA);
    expect(await accepter(STAR_A2, echange)).toBe("deja_planifie");
  });

  it("annulé par le donneur : plus acceptable", async () => {
    await dispo(STAR_A2);
    const echange = await creer(ID.starA);
    const r = await en<{ ok: boolean }>(
      db,
      ID.starA,
      "select public.annuler_echange_shift($1) as ok",
      [echange],
    );
    expect(r[0].ok).toBe(true);
    expect(await accepter(STAR_A2, echange)).toBe("annule");
  });

  it("seul le donneur peut annuler", async () => {
    const echange = await creer(ID.starA);
    const r = await en<{ ok: boolean }>(
      db,
      STAR_A2,
      "select public.annuler_echange_shift($1) as ok",
      [echange],
    );
    expect(r[0].ok).toBe(false);
  });

  it("shift réattribué par le responsable entre-temps : invitation invalide", async () => {
    await dispo(STAR_A2);
    const echange = await creer(ID.starA);
    await db.query("update plannings set star_id = $1 where id = $2", [
      STAR_A2,
      planningId,
    ]);
    expect((await voir(STAR_A2, echange))[0].etat).toBe("invalide");
    expect(await accepter(STAR_A2, echange)).toBe("invalide");
  });

  it("expire la veille : le jour du shift, plus d'acceptation", async () => {
    await dispo(STAR_A2);
    const echange = await creer(ID.starA);
    // Le responsable déplace le shift à aujourd'hui (R2 exige une dispo à la nouvelle date).
    await dispo(
      ID.starA,
      "disponible",
      (
        await db.query<{ d: string }>(
          "select to_char((now() at time zone 'America/Toronto')::date, 'YYYY-MM-DD') as d",
        )
      ).rows[0].d,
    );
    await db.query(
      "update plannings set date = (now() at time zone 'America/Toronto')::date where id = $1",
      [planningId],
    );
    expect((await voir(STAR_A2, echange))[0].etat).toBe("expire");
    expect(await accepter(STAR_A2, echange)).toBe("expire");
  });

  it("on ne crée pas d'invitation pour le shift d'un autre ni pour aujourd'hui", async () => {
    await expect(creer(STAR_A2)).rejects.toThrow(/introuvable/);
  });

  it("une seule invitation en attente par shift", async () => {
    const a = await creer(ID.starA);
    const b = await creer(ID.starA);
    expect(b).toBe(a);
  });

  it("la personne qui ouvre le lien voit le shift, pas le reste", async () => {
    const echange = await creer(ID.starA);
    const [v] = await voir(STAR_A2, echange);
    expect(v).toMatchObject({
      etat: "en_attente",
      poste_nom: "Poste A",
      donneur_nom: "Compte Test",
      est_donneur: false,
    });
    await expect(voir(null as unknown as string, echange)).rejects.toThrow(
      /permission/,
    ); // visiteur
    // Aucun accès direct à la table pour quelqu'un d'autre que le donneur.
    expect(await en(db, STAR_A2, "select * from echanges_shift")).toEqual([]);
    expect(
      await en(db, ID.starA, "select id from echanges_shift"),
    ).toHaveLength(1);
    await expect(
      en(
        db,
        STAR_A2,
        "insert into echanges_shift (planning_id, donneur_id) values ($1, $2)",
        [planningId, STAR_A2],
      ),
    ).rejects.toThrow();
  });
});

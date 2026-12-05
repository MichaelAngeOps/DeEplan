import { describe, expect, it } from "vitest";
import {
  estPrevisible,
  exigencesMotDePasse,
  forceMotDePasse,
  MDP_LONGUEUR_MIN,
  validerMotDePasse,
} from "@/lib/mot-de-passe";
import { profilDepuisMetadonnees } from "@/lib/inscription-shared";

describe("validerMotDePasse", () => {
  it("exige 10 caractères", () => {
    expect(MDP_LONGUEUR_MIN).toBe(10);
    expect(validerMotDePasse("Kx7#pq2v")).toMatch(/au moins 10 caractères/);
    expect(validerMotDePasse("")).toMatch(/au moins 10 caractères/);
  });

  it("exige une lettre et un chiffre", () => {
    expect(validerMotDePasse("tournesolbleu")).toMatch(/une lettre et un chiffre/);
    expect(validerMotDePasse("8471920365")).toMatch(/une lettre et un chiffre/);
    expect(validerMotDePasse("éléphant42rouge")).toBeNull();
  });

  it.each([
    "motdepasse12",
    "Motdepasse2024!",
    "MotDePasse123",
    "password123",
    "azerty12345",
    "Soleil12345",
    "deeplan2026",
    "a1a1a1a1a1a1",
    "abcabcabc123",
    "ab12345678",
    "x1234567890",
    "mot-de-passe-1",
  ])("refuse le mot de passe prévisible %s", (mdp) => {
    expect(validerMotDePasse(mdp)).toMatch(/trop facile à deviner/);
  });

  it("refuse le nom, le prénom ou l'e-mail de la personne", () => {
    const ctx = { email: "jean.tremblay@exemple.com", prenom: "Héloïse", nom: "Tremblay" };
    expect(validerMotDePasse("tremblay2026x", ctx)).toMatch(/trop facile/);
    expect(validerMotDePasse("heloise-1987!", ctx)).toMatch(/trop facile/);
    expect(validerMotDePasse("Jean.tremblay9", ctx)).toMatch(/trop facile/);
    expect(validerMotDePasse("velo-rouge-1987", ctx)).toBeNull();
  });

  it("ignore les morceaux personnels de moins de 3 lettres", () => {
    expect(validerMotDePasse("lune-orange-77", { prenom: "Lu", email: "o@x.ca" })).toBeNull();
  });

  it("accepte des mots de passe raisonnables", () => {
    for (const mdp of ["velo-rouge-1987", "Tournesol7Bleu", "3 chats sur un toit", "kx7pq2vbnm"])
      expect(validerMotDePasse(mdp), mdp).toBeNull();
  });
});

describe("exigencesMotDePasse", () => {
  it("donne l'état de chaque exigence", () => {
    expect(exigencesMotDePasse("").map((e) => e.ok)).toEqual([false, false, false]);
    expect(exigencesMotDePasse("motdepasse12").map((e) => e.ok)).toEqual([true, true, false]);
    expect(exigencesMotDePasse("velo2").map((e) => e.ok)).toEqual([false, true, false]);
    expect(exigencesMotDePasse("velo-rouge-1987").map((e) => e.ok)).toEqual([true, true, true]);
  });
});

describe("forceMotDePasse", () => {
  it("monte avec la longueur et la variété", () => {
    expect(forceMotDePasse("motdepasse12")).toBe("faible");
    expect(forceMotDePasse("kx7pq2vbnm")).toBe("moyen");
    expect(forceMotDePasse("kx7pq2vbnmzt")).toBe("bon");
    expect(forceMotDePasse("Kx7#pq2vbnmz")).toBe("solide");
    expect(forceMotDePasse("velo-rouge-1987-tournesol")).toBe("solide");
  });
});

describe("estPrevisible", () => {
  it("détecte un caractère répété", () => {
    expect(estPrevisible("aaaaaaaaaa1")).toBe(true);
    expect(estPrevisible("velo-rouge-1987")).toBe(false);
  });
});

describe("profilDepuisMetadonnees", () => {
  const meta = {
    prenom: "Rita",
    nom: "Essai",
    inscription: { roles: ["responsable", "star"], departement: { nom: "Accueil", description: "" } },
  };

  it("relit le profil gardé pendant la confirmation", () => {
    expect(profilDepuisMetadonnees(meta)).toEqual({
      prenom: "Rita",
      nom: "Essai",
      roles: ["responsable", "star"],
      departement: { nom: "Accueil", description: "" },
    });
  });

  it("écarte les rôles inconnus et les doublons", () => {
    const p = profilDepuisMetadonnees({ ...meta, inscription: { roles: ["star", "admin", "star"] } });
    expect(p?.roles).toEqual(["star"]);
  });

  it("refuse des métadonnées absentes ou incomplètes", () => {
    expect(profilDepuisMetadonnees(undefined)).toBeNull();
    expect(profilDepuisMetadonnees({ full_name: "Compte Google" })).toBeNull();
    expect(profilDepuisMetadonnees({ ...meta, inscription: { roles: [] } })).toBeNull();
    expect(profilDepuisMetadonnees({ ...meta, inscription: { roles: ["responsable"] } })).toBeNull();
  });
});

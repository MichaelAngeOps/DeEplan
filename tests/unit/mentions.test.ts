import { describe, expect, it } from "vitest";
import {
  insererMention,
  jetonMention,
  mentionEnCours,
  morceaux,
  nettoyerMentions,
  nomsMentionnes,
  proposer,
  resoudreMentions,
  sansMarques,
} from "@/lib/mentions";

const MC = "Marie-Christine Beauchemin-Tremblay";
const stars = [
  { id: "1", nom: MC },
  { id: "2", nom: "Sam Essai" },
  { id: "3", nom: "Éloïse Côté" },
];

describe("mentions dans les annonces", () => {
  it("lit les noms mentionnés, même avec espaces et traits d'union", () => {
    const t = `Merci ${jetonMention(MC)} et ${jetonMention("Sam Essai")}, et encore ${jetonMention("Sam Essai")} !`;
    expect(nomsMentionnes(t)).toEqual([MC, "Sam Essai"]);
    expect(sansMarques(t)).toBe(`Merci @${MC} et @Sam Essai, et encore @Sam Essai !`);
  });

  it("découpe le texte pour mettre les mentions en couleur", () => {
    expect(morceaux(`Bravo ${jetonMention("Sam Essai")} !`)).toEqual([
      { texte: "Bravo ", mention: false },
      { texte: "Sam Essai", mention: true },
      { texte: " !", mention: false },
    ]);
    expect(morceaux("Aucune mention, @Sam tapé à la main")).toEqual([
      { texte: "Aucune mention, @Sam tapé à la main", mention: false },
    ]);
  });

  it("le serveur ne garde que les mentions permises", () => {
    const t = `${jetonMention("Sam Essai")} ${jetonMention("Intrus Ailleurs")} \u2068reste\u2069`;
    const propre = nettoyerMentions(t, new Set(["Sam Essai"]));
    expect(nomsMentionnes(propre)).toEqual(["Sam Essai"]);
    expect(sansMarques(propre)).toBe("@Sam Essai @Intrus Ailleurs reste");
    expect(propre).not.toContain("\u0000");
  });

  it("repère une mention en cours de frappe", () => {
    expect(mentionEnCours("Bonjour @ma", 11)).toEqual({ debut: 8, requete: "ma" });
    expect(mentionEnCours("@", 1)).toEqual({ debut: 0, requete: "" });
    expect(mentionEnCours("Bonjour @Marie Chr", 18)).toEqual({ debut: 8, requete: "Marie Chr" });
    expect(mentionEnCours("courriel@exemple", 16)).toBeNull();
    expect(mentionEnCours("@ bonjour", 9)).toBeNull();
    expect(mentionEnCours("@un deux trois quatre", 21)).toBeNull();
    expect(mentionEnCours("@sam\nsuite", 10)).toBeNull();
  });

  it("propose les stars par prénom ou nom de famille, accents ignorés", () => {
    expect(proposer(stars, "").map((s) => s.id)).toEqual(["1", "2", "3"]);
    expect(proposer(stars, "trem").map((s) => s.id)).toEqual(["1"]);
    expect(proposer(stars, "eloi").map((s) => s.id)).toEqual(["3"]);
    expect(proposer(stars, "cote").map((s) => s.id)).toEqual(["3"]);
    expect(proposer(stars, "sam e").map((s) => s.id)).toEqual(["2"]);
    expect(proposer(stars, "zz")).toEqual([]);
  });

  it("insère la mention à la place de ce qui a été tapé", () => {
    const r = insererMention("Merci @sa à tous", 6, 9, "Sam Essai");
    expect(sansMarques(r.texte)).toBe("Merci @Sam Essai à tous");
    expect(r.texte.slice(0, r.curseur)).toBe(`Merci ${jetonMention("Sam Essai")} `);
  });

  it("serveur : seuls les stars choisis et permis sont mentionnés", () => {
    const t = `Merci ${jetonMention("Sam Essai")} et ${jetonMention("Intrus Ailleurs")} et ${jetonMention(MC)}`;
    // 9 = id d'un star d'un autre département envoyé par un client trafiqué.
    const r = resoudreMentions(t, stars, ["2", "9"]);
    expect(r.mentionnes).toEqual(["2"]);
    expect(nomsMentionnes(r.contenu)).toEqual(["Sam Essai"]);
    expect(sansMarques(r.contenu)).toBe(`Merci @Sam Essai et @Intrus Ailleurs et @${MC}`);
  });

  it("serveur : à la modification, seuls les nouveaux mentionnés sont avertis", () => {
    const avant = `Bravo ${jetonMention("Sam Essai")}`;
    const apres = `Bravo ${jetonMention("Sam Essai")} et ${jetonMention(MC)}`;
    const r = resoudreMentions(apres, stars, ["1", "2"], avant);
    expect(r.mentionnes.sort()).toEqual(["1", "2"]);
    expect(r.nouveaux).toEqual(["1"]);
    expect(resoudreMentions(avant, stars, ["2"], avant).nouveaux).toEqual([]);
  });

  it("serveur : un star choisi puis effacé du texte n'est pas averti", () => {
    expect(resoudreMentions("Bravo à tous", stars, ["2"]).mentionnes).toEqual([]);
  });
});

import { morceaux } from "@/lib/mentions";

/** Texte d'annonce où chaque mention « @Prénom Nom » ressort en couleur. */
export function TexteAvecMentions({ texte }: { texte: string }) {
  return (
    <>
      {morceaux(texte).map((m, i) =>
        m.mention ? (
          <span key={i} className="font-semibold text-accent">
            @{m.texte}
          </span>
        ) : (
          <span key={i}>{m.texte}</span>
        ),
      )}
    </>
  );
}

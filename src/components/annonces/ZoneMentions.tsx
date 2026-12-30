"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Textarea } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  insererMention,
  mentionEnCours,
  proposer,
  type StarMentionnable,
} from "@/lib/mentions";

/**
 * Zone de texte où « @ » ouvre la liste des stars du département, comme sur WhatsApp. La liste
 * se filtre au fil des lettres (prénom ou nom, accents ignorés) ; un toucher, Entrée ou Tab
 * insère la mention. Échap ferme la liste.
 */
export function ZoneMentions({
  id,
  value,
  onChange,
  stars,
  onMention,
  rows = 5,
  placeholder,
  maxLength,
}: {
  id: string;
  value: string;
  onChange: (texte: string) => void;
  stars: StarMentionnable[];
  onMention: (starId: string) => void;
  rows?: number;
  placeholder?: string;
  maxLength?: number;
}) {
  const zone = useRef<HTMLTextAreaElement>(null);
  const [frappe, setFrappe] = useState<{ debut: number; requete: string } | null>(null);
  const [actif, setActif] = useState(0);
  const [ferme, setFerme] = useState(false);
  // Place du curseur après une insertion, appliquée dès que le nouveau texte est affiché
  // (avant la prochaine frappe, sinon la lettre suivante tomberait en fin de texte).
  const curseurVoulu = useRef<number | null>(null);
  useLayoutEffect(() => {
    const c = curseurVoulu.current;
    if (c === null || !zone.current) return;
    curseurVoulu.current = null;
    zone.current.setSelectionRange(c, c);
  });

  const propositions = frappe && !ferme && stars.length ? proposer(stars, frappe.requete) : [];
  const ouverte = propositions.length > 0;
  const idListe = `${id}-mentions`;

  function relire(texte: string, curseur: number | null) {
    const f = curseur === null ? null : mentionEnCours(texte, curseur);
    if (f?.debut !== frappe?.debut || f?.requete !== frappe?.requete) {
      setActif(0);
      setFerme(false);
    }
    setFrappe(f);
  }

  function choisir(s: StarMentionnable) {
    const el = zone.current;
    if (!frappe || !el) return;
    const r = insererMention(value, frappe.debut, el.selectionStart, s.nom);
    curseurVoulu.current = r.curseur;
    el.focus();
    onChange(r.texte);
    onMention(s.id);
    setFrappe(null);
  }

  function touche(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (!ouverte) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = propositions.length;
      setActif((a) => (a + (e.key === "ArrowDown" ? 1 : n - 1)) % n);
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      choisir(propositions[Math.min(actif, propositions.length - 1)]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation(); // ferme la liste, pas la fenêtre
      setFerme(true);
    }
  }

  return (
    <div>
      <Textarea
        ref={zone}
        id={id}
        rows={rows}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        role="combobox"
        aria-expanded={ouverte}
        aria-controls={idListe}
        aria-autocomplete="list"
        aria-activedescendant={ouverte ? `${idListe}-${actif}` : undefined}
        onChange={(e) => {
          onChange(e.target.value);
          relire(e.target.value, e.target.selectionStart);
        }}
        onSelect={(e) => relire(e.currentTarget.value, e.currentTarget.selectionStart)}
        onKeyDown={touche}
        onBlur={() => setFrappe(null)}
      />
      {ouverte && (
        <ul
          id={idListe}
          role="listbox"
          aria-label="Stars à mentionner"
          className="mt-1.5 overflow-hidden rounded-md border border-hairline bg-canvas shadow-sm"
        >
          {propositions.map((s, i) => (
            <li
              key={s.id}
              id={`${idListe}-${i}`}
              role="option"
              aria-selected={i === actif}
              // Choix dès le contact : sur iPhone, la zone de texte perdrait le curseur avant le clic.
              onPointerDown={(e) => {
                e.preventDefault();
                choisir(s);
              }}
              onClick={() => choisir(s)} // lecteurs d'écran (sans contact)
              className={cn(
                "cursor-pointer px-3 py-2.5 text-caption text-ink",
                i === actif ? "bg-parchment" : "hover:bg-parchment",
              )}
            >
              <span className="font-semibold text-accent">@</span>
              {s.nom}
            </li>
          ))}
        </ul>
      )}
      {stars.length > 0 && !ouverte && (
        <p className="mt-1.5 text-fine text-ink-48">
          Tapez @ pour mentionner un star : il recevra une notification.
        </p>
      )}
    </div>
  );
}

import type { SVGProps } from "react";

/**
 * Logo officiel de DeEplan : trois carrés arrondis empilés, bleu accent
 * (source : public/brand/mark.svg, fourni par l'ingénieur principal le 2026-12-31).
 * Le symbole garde ses couleurs ; seul le texte du wordmark hérite de `currentColor`.
 *
 * Le nom s'écrit « DeEplan », avec une majuscule (décision du 2027-01-01).
 */

type MarkProps = SVGProps<SVGSVGElement> & { title?: string };

/** Les trois carrés, dans un repère de 1706 × 1706. */
function Carres() {
  return (
    <g fill="#1668e3">
      <rect x="512" y="0" width="1194" height="1194" rx="340" fillOpacity={0.28} />
      <rect x="256" y="256" width="1194" height="1194" rx="340" fillOpacity={0.6} />
      <rect x="0" y="512" width="1194" height="1194" rx="340" />
    </g>
  );
}

/** Symbole seul. */
export function LogoMark({ title = "DeEplan", ...props }: MarkProps) {
  return (
    <svg
      viewBox="0 0 1706 1706"
      width={36}
      height={36}
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <Carres />
    </svg>
  );
}

/** Symbole + nom « DeEplan » (le texte prend la couleur héritée). */
export function LogoWordmark({ title = "DeEplan", ...props }: MarkProps) {
  return (
    <svg
      viewBox="0 0 156 36"
      width={156}
      height={36}
      fill="none"
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <g transform="translate(2,4) scale(0.016413)">
        <Carres />
      </g>
      <text
        x="40"
        y="26"
        fontFamily="var(--font-inter), system-ui, sans-serif"
        fontSize="23"
        fontWeight="700"
        letterSpacing="-0.6"
        fill="currentColor"
      >
        DeEplan
      </text>
    </svg>
  );
}

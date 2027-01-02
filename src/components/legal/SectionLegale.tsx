/** Carte d'une section des pages légales (confidentialité, conditions d'utilisation). */
export function SectionLegale({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-hairline bg-canvas p-5">
      <h2 className="text-caption-strong text-ink">{titre}</h2>
      <div className="mt-3 flex flex-col gap-3 text-caption leading-relaxed text-ink-80 [&_p]:text-caption [&_p]:leading-relaxed [&_li]:pl-0.5 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

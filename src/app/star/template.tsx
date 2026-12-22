/** Recréé à chaque changement de page : la nouvelle page apparaît en fondu court (lot U2). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="fondu-page">{children}</div>;
}

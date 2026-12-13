/** Legende unter einem Diagramm oder Balken: Farbpunkt und Name. */
export default function Legende({ eintraege }: { eintraege: { id: string; name: string | undefined; farbe: string }[] }) {
  return (
    <div className="legend-row">
      {eintraege.map((e) => (
        <span key={e.id} className="legend-item">
          <span className="legend-dot" style={{ background: e.farbe }} />
          {e.name}
        </span>
      ))}
    </div>
  );
}

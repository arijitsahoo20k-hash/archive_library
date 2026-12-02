export default function ReadingProgress({ page, total }) {
  const pct = total ? Math.min(100, (page / total) * 100) : 0;
  return <div className="reader-progress" role="progressbar" aria-label="Reading progress" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>;
}

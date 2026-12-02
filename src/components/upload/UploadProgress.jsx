export default function UploadProgress({ value }) {
  const pct = Math.round(value * 100);
  return <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>;
}

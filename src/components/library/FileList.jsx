import FileCard from './FileCard.jsx';
export default function FileList({ files, view, menuFor, selecting, selected, onSelect, isFav }) {
  return (
    <div className={`grid ${view === 'list' ? 'list' : ''}`}>
      {files.map((f) => <FileCard key={f.id} file={f} menu={menuFor?.(f)} selecting={selecting} selected={selected?.has(f.id)} onSelect={onSelect} favourite={isFav?.('file', f.id)} />)}
    </div>
  );
}

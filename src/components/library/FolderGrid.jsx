import FolderCard from './FolderCard.jsx';
export default function FolderGrid({ folders, view, color, menuFor, countFor, selecting, selected, onSelect, isFav }) {
  return (
    <div className={`grid ${view === 'list' ? 'list' : ''}`}>
      {folders.map((f) => <FolderCard key={f.id} folder={f} color={color} menu={menuFor?.(f)} count={countFor?.(f)} selecting={selecting} selected={selected?.has(f.id)} onSelect={onSelect} favourite={isFav?.('folder', f.id)} />)}
    </div>
  );
}

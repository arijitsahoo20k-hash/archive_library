import { FolderInput, Pencil, Star, Trash2, ExternalLink } from 'lucide-react';

// Builds the dropdown item list for a file. Kept separate so grid and list share it.
export function fileMenu({ file, isFav, navigate, onRename, onMove, onFavourite, onDelete }) {
  return [
    { label: 'Open', icon: ExternalLink, onClick: () => navigate(`/read/${file.id}`) },
    { label: 'Rename', icon: Pencil, onClick: () => onRename(file) },
    { label: 'Move', icon: FolderInput, onClick: () => onMove(file) },
    { label: isFav ? 'Remove favourite' : 'Favourite', icon: Star, onClick: () => onFavourite(file) },
    { divider: true },
    { label: 'Delete', icon: Trash2, danger: true, onClick: () => onDelete(file) }
  ];
}
export function folderMenu({ folder, isFav, onRename, onMove, onFavourite, onDelete }) {
  return [
    { label: 'Rename', icon: Pencil, onClick: () => onRename(folder) },
    { label: 'Move', icon: FolderInput, onClick: () => onMove(folder) },
    { label: isFav ? 'Remove favourite' : 'Favourite', icon: Star, onClick: () => onFavourite(folder) },
    { divider: true },
    { label: 'Delete', icon: Trash2, danger: true, onClick: () => onDelete(folder) }
  ];
}

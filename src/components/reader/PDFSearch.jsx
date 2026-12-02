import { useEffect, useRef } from 'react';
import { ChevronUp, ChevronDown, X } from 'lucide-react';
import IconButton from '../common/IconButton.jsx';

export default function PDFSearch({ query, setQuery, matches, index, searching, onNext, onPrev, onClose }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <div className="search-pop" role="search">
      <input ref={ref} className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search in document" aria-label="Search in document"
        onKeyDown={(e) => { if (e.key === 'Enter') (e.shiftKey ? onPrev() : onNext()); if (e.key === 'Escape') onClose(); }} />
      <span className="muted num" style={{ whiteSpace: 'nowrap', fontSize: '0.85rem' }}>
        {!query.trim() ? '' : searching && !matches.length ? 'Searching' : matches.length ? `Page ${matches[index]} (${index + 1}/${matches.length})` : 'No matches'}
      </span>
      <IconButton icon={ChevronUp} label="Previous match" onClick={onPrev} />
      <IconButton icon={ChevronDown} label="Next match" onClick={onNext} />
      <IconButton icon={X} label="Close search" onClick={onClose} />
    </div>
  );
}

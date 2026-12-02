import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Expand, Minimize2, Info, RotateCcw } from 'lucide-react';
import IconButton from '../common/IconButton.jsx';
import { signedUrl } from '../../services/fileService.js';
import { formatBytes, formatDate } from '../../utils/formatBytes.js';
import { friendlyError } from '../../utils/errors.js';

export default function ImageViewer({ file, siblings, backTo }) {
  const navigate = useNavigate();
  const rootRef = useRef(null);
  const [src, setSrc] = useState(null);
  const [error, setError] = useState('');
  const [view, setView] = useState({ s: 1, x: 0, y: 0 });
  const [dims, setDims] = useState(null);
  const [info, setInfo] = useState(false);
  const [fs, setFs] = useState(false);
  const pointers = useRef(new Map());
  const pinch = useRef(null);
  const idx = siblings.findIndex((f) => f.id === file.id);

  useEffect(() => { setSrc(null); setError(''); setView({ s: 1, x: 0, y: 0 }); setDims(null); signedUrl(file.storage_path).then(setSrc).catch((e) => setError(friendlyError(e))); }, [file.id, file.storage_path]);

  const go = useCallback((d) => { const n = siblings[idx + d]; if (n) navigate(`/read/${n.id}`, { replace: true }); }, [siblings, idx, navigate]);
  const zoom = (f) => setView((v) => ({ ...v, s: Math.min(8, Math.max(1, v.s * f)) }));

  useEffect(() => {
    const k = (e) => {
      if (e.key === 'Escape' && !document.fullscreenElement) navigate(backTo);
      else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === '+' || e.key === '=') zoom(1.25); else if (e.key === '-') zoom(0.8);
    };
    const fsc = () => setFs(Boolean(document.fullscreenElement));
    document.addEventListener('keydown', k); document.addEventListener('fullscreenchange', fsc);
    return () => { document.removeEventListener('keydown', k); document.removeEventListener('fullscreenchange', fsc); };
  }, [go, navigate, backTo]);

  const down = (e) => { e.currentTarget.setPointerCapture(e.pointerId); pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
  const move = (e) => {
    const p = pointers.current.get(e.pointerId); if (!p) return;
    const prev = { ...p }; p.x = e.clientX; p.y = e.clientY;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.current) setView((v) => ({ ...v, s: Math.min(8, Math.max(1, v.s * (d / pinch.current))) }));
      pinch.current = d;
    } else if (view.s > 1) setView((v) => ({ ...v, x: v.x + e.clientX - prev.x, y: v.y + e.clientY - prev.y }));
  };
  const up = (e) => { pointers.current.delete(e.pointerId); pinch.current = null; };
  const wheel = (e) => zoom(e.deltaY < 0 ? 1.12 : 0.89);

  return (
    <div className="reader" ref={rootRef} style={{ gridTemplateRows: 'auto 1fr' }}>
      <div className="reader-bar" role="toolbar" aria-label="Image controls">
        <Link to={backTo} className="icon-btn" aria-label="Back to library" title="Back (Esc)"><ArrowLeft size={18} strokeWidth={1.6} /></Link>
        <div className="reader-title" title={file.name}>{file.name}</div>
        {siblings.length > 1 && <span className="muted num hide-sm" style={{ fontSize: '0.85rem' }}>{idx + 1} / {siblings.length}</span>}
        <IconButton icon={ChevronLeft} label="Previous image" onClick={() => go(-1)} disabled={idx <= 0} />
        <IconButton icon={ChevronRight} label="Next image" onClick={() => go(1)} disabled={idx >= siblings.length - 1} />
        <IconButton icon={ZoomOut} label="Zoom out" onClick={() => zoom(0.8)} />
        <IconButton icon={ZoomIn} label="Zoom in" onClick={() => zoom(1.25)} />
        <IconButton icon={RotateCcw} label="Reset view" onClick={() => setView({ s: 1, x: 0, y: 0 })} />
        <IconButton icon={Info} label="Image details" onClick={() => setInfo((i) => !i)} aria-pressed={info} />
        <IconButton icon={fs ? Minimize2 : Expand} label="Fullscreen" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : rootRef.current?.requestFullscreen?.())} />
      </div>
      <div className="img-stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={wheel}
        onDoubleClick={() => setView((v) => (v.s > 1 ? { s: 1, x: 0, y: 0 } : { ...v, s: 2.5 }))} style={{ cursor: view.s > 1 ? 'grab' : 'default' }}>
        {src && <img src={src} alt={file.name} draggable={false} onLoad={(e) => setDims(`${e.currentTarget.naturalWidth} x ${e.currentTarget.naturalHeight}`)} style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})` }} />}
        {!src && !error && <div className="reader-state muted" role="status">Loading image</div>}
        {error && <div className="reader-state" role="alert"><p className="muted">{error}</p></div>}
        {info && (
          <div className="img-info" onPointerDown={(e) => e.stopPropagation()}>
            <strong>{file.name}</strong>
            <span className="muted num">{dims || 'Reading size'}</span>
            <span className="muted num">{formatBytes(file.file_size)} / {file.mime_type}</span>
            <span className="muted">Added {formatDate(file.created_at)}</span>
          </div>
        )}
      </div>
    </div>
  );
}

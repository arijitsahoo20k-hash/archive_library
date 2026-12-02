import { ArrowLeft, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, MoveHorizontal, Maximize2, Search, PanelLeft, Expand, Minimize2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import IconButton from '../common/IconButton.jsx';

export default function PDFToolbar({ title, backTo, page, total, onJump, onPrev, onNext, onZoomIn, onZoomOut, onFitWidth, onFitPage, onSearch, onThumbs, onFullscreen, fullscreen, scalePct }) {
  return (
    <div className="reader-bar" role="toolbar" aria-label="PDF controls">
      <Link to={backTo} className="icon-btn" aria-label="Back to library" title="Back"><ArrowLeft size={18} strokeWidth={1.6} /></Link>
      <IconButton icon={PanelLeft} label="Toggle thumbnails" onClick={onThumbs} />
      <div className="reader-title" title={title}>{title}</div>
      <IconButton icon={ChevronLeft} label="Previous page" onClick={onPrev} disabled={page <= 1} />
      <label className="page-jump">
        <span className="sr-only">Page</span>
        <input key={page} defaultValue={page} inputMode="numeric" aria-label="Jump to page"
          onKeyDown={(e) => { if (e.key === 'Enter') { onJump(parseInt(e.currentTarget.value, 10)); e.currentTarget.blur(); } }}
          onBlur={(e) => { e.currentTarget.value = page; }} />
        / {total}
      </label>
      <IconButton icon={ChevronRight} label="Next page" onClick={onNext} disabled={page >= total} />
      <IconButton icon={ZoomOut} label="Zoom out (-)" onClick={onZoomOut} />
      <span className="muted num hide-sm" style={{ fontSize: '0.8rem', minWidth: 38, textAlign: 'center' }}>{scalePct}%</span>
      <IconButton icon={ZoomIn} label="Zoom in (+)" onClick={onZoomIn} />
      <IconButton icon={MoveHorizontal} label="Fit to width" onClick={onFitWidth} />
      <IconButton icon={Maximize2} label="Fit to page" onClick={onFitPage} />
      <IconButton icon={Search} label="Search (Ctrl+F)" onClick={onSearch} />
      <IconButton icon={fullscreen ? Minimize2 : Expand} label="Fullscreen (F)" onClick={onFullscreen} />
    </div>
  );
}

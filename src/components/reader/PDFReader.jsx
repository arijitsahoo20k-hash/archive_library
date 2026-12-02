import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { loadPdfjs, PDF_OPTS } from '../../utils/pdfjs.js';
import { signedUrl } from '../../services/fileService.js';
import PDFToolbar from './PDFToolbar.jsx';
import PDFPage from './PDFPage.jsx';
import PDFSearch from './PDFSearch.jsx';
import PDFThumbnailSidebar from './PDFThumbnailSidebar.jsx';
import ReadingProgress from './ReadingProgress.jsx';
import { friendlyError } from '../../utils/errors.js';

const PAD = 24;
const clampScale = (s) => Math.min(4, Math.max(0.2, s));

export default function PDFReader({ file, initial, backTo, onProgress }) {
  const rootRef = useRef(null);
  const [scrollEl, setScrollEl] = useState(null);
  const [doc, setDoc] = useState(null);
  const [base, setBase] = useState({ w: 612, h: 792 });
  const [sizes, setSizes] = useState([]);
  const [state, setState] = useState('loading');
  const [error, setError] = useState('');
  const [page, setPage] = useState(initial?.current_page || 1);
  const [mode, setMode] = useState(initial?.zoom_level ? 'custom' : 'width');
  const [custom, setCustom] = useState(initial?.zoom_level || 1);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [thumbs, setThumbs] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState([]);
  const [mIndex, setMIndex] = useState(0);
  const [searching, setSearching] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const restored = useRef(false);
  const anchor = useRef({ n: initial?.current_page || 1, frac: 0 }); // what is at the middle of the viewport
  const lastSaved = useRef({ page: initial?.current_page || 1, zoom: initial?.zoom_level ?? null });
  const total = doc?.numPages || 0;

  // Load through a signed URL. Every await re-checks `dead`, so leaving mid-load never leaks a worker.
  useEffect(() => {
    let task, loaded, dead = false;
    (async () => {
      const pdfjs = await loadPdfjs();
      if (dead) return;
      const url = await signedUrl(file.storage_path);
      if (dead) return;
      task = pdfjs.getDocument({ url, ...PDF_OPTS });
      loaded = await task.promise;
      if (dead) { loaded.destroy(); return; }
      const v = (await loaded.getPage(1)).getViewport({ scale: 1 });
      if (dead) return;
      setBase({ w: v.width, h: v.height }); setDoc(loaded); setState('ready');
    })().catch((e) => { if (!dead) { setError(e?.name === 'PasswordException' ? 'This PDF is password protected.' : friendlyError(e)); setState('error'); } });
    return () => { dead = true; task?.destroy(); };
  }, [file.storage_path]);

  // Measure every page in the background so placeholders have their real size (mixed-size PDFs).
  useEffect(() => {
    if (!doc) return;
    let dead = false;
    (async () => {
      const out = new Array(doc.numPages);
      for (let i = 1; i <= doc.numPages; i++) {
        const v = (await doc.getPage(i)).getViewport({ scale: 1 });
        if (dead) return;
        out[i - 1] = { w: v.width, h: v.height };
        if (i % 25 === 0 || i === doc.numPages) setSizes(out.slice());
      }
    })().catch(() => {});
    return () => { dead = true; };
  }, [doc]);

  useEffect(() => {
    if (!scrollEl) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(scrollEl);
    return () => ro.disconnect();
  }, [scrollEl]);

  const fitWidth = size.w ? clampScale((size.w - PAD) / base.w) : 1;
  const fitPage = size.w ? clampScale(Math.min((size.w - PAD) / base.w, (size.h - PAD) / base.h)) : 1;
  const scale = mode === 'custom' ? custom : mode === 'page' ? fitPage : fitWidth;

  // Track the page in the middle of the viewport. This is the single source of the "current page".
  useEffect(() => {
    if (!scrollEl) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const kids = scrollEl.children;
      if (!kids.length) return;
      const center = scrollEl.scrollTop + scrollEl.clientHeight / 2;
      let lo = 0, hi = kids.length - 1;
      while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (kids[mid].offsetTop <= center) lo = mid; else hi = mid - 1; }
      const k = kids[lo];
      anchor.current = { n: lo + 1, frac: Math.min(1, Math.max(0, (center - k.offsetTop) / (k.offsetHeight || 1))) };
      let n = lo + 1;
      if (scrollEl.scrollTop <= 2) n = 1;
      else if (scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 2) n = kids.length; // last page can never reach the middle band
      setPage(n);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure); };
    scrollEl.addEventListener('scroll', onScroll, { passive: true });
    return () => { scrollEl.removeEventListener('scroll', onScroll); if (raf) cancelAnimationFrame(raf); };
  }, [scrollEl]);

  // Keep the reader on the same spot when zoom, fit mode, window size or page sizes change.
  useLayoutEffect(() => {
    if (!scrollEl || !scrollEl.children.length) return;
    const { n, frac } = anchor.current;
    const k = scrollEl.children[n - 1];
    if (k) scrollEl.scrollTop = k.offsetTop + frac * k.offsetHeight - scrollEl.clientHeight / 2;
  }, [scale, sizes, scrollEl]);

  const goTo = useCallback((n) => {
    const target = Math.min(Math.max(1, n || 1), total || 1);
    const el = scrollEl?.children[target - 1];
    if (el) {
      anchor.current = { n: target, frac: Math.max(0, (scrollEl.clientHeight / 2 - 8) / (el.offsetHeight || 1)) };
      scrollEl.scrollTop = el.offsetTop - 8;
    }
    setPage(target);
  }, [scrollEl, total]);

  // Restore the saved page once layout is known.
  useEffect(() => {
    if (state === 'ready' && size.w && !restored.current) { restored.current = true; requestAnimationFrame(() => goTo(initial?.current_page || 1)); }
  }, [state, size.w, goTo, initial]);

  // One write per change (not on open, and not twice).
  useEffect(() => {
    if (!restored.current || !total) return;
    const zoom = mode === 'custom' ? custom : null;
    if (page === lastSaved.current.page && zoom === lastSaved.current.zoom) return;
    lastSaved.current = { page, zoom };
    onProgress(page, zoom);
  }, [page, mode, custom, total]); // eslint-disable-line

  const zoomBy = (f) => { setCustom(clampScale(scale * f)); setMode('custom'); };

  // Text search runs page by page; a newer query or unmounting cancels the old scan.
  const token = useRef(0);
  useEffect(() => {
    const q = query.trim().toLowerCase();
    const my = ++token.current;
    setMatches([]); setMIndex(0);
    if (!doc || !q) { setSearching(false); return () => { token.current++; }; }
    setSearching(true);
    const t = setTimeout(async () => {
      const found = [];
      try {
        for (let i = 1; i <= doc.numPages; i++) {
          if (token.current !== my) return;
          const tc = await (await doc.getPage(i)).getTextContent();
          if (token.current !== my) return;
          if (tc.items.map((x) => x.str).join(' ').toLowerCase().includes(q)) {
            found.push(i); setMatches([...found]);
            if (found.length === 1) goTo(i);
          }
        }
      } catch { /* document destroyed while scanning */ }
      if (token.current === my) setSearching(false);
    }, 300);
    return () => { clearTimeout(t); token.current++; };
  }, [query, doc]); // eslint-disable-line

  const stepMatch = (d) => { if (!matches.length) return; const i = (mIndex + d + matches.length) % matches.length; setMIndex(i); goTo(matches[i]); };

  const toggleFullscreen = () => { if (document.fullscreenElement) document.exitFullscreen(); else rootRef.current?.requestFullscreen?.(); };
  useEffect(() => {
    const on = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);

  // Keyboard shortcuts: bound once, always calling the latest handler.
  const keyRef = useRef(null);
  keyRef.current = (e) => {
    if (e.target.matches('input,textarea,select')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); setSearchOpen(true); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser zoom / Alt+Left (back) alone
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); goTo(page + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); goTo(page - 1); }
    else if (e.key === '+' || e.key === '=') zoomBy(1.2);
    else if (e.key === '-') zoomBy(1 / 1.2);
    else if (e.key.toLowerCase() === 'f') toggleFullscreen();
    else if (e.key === 'Home') goTo(1);
    else if (e.key === 'End') goTo(total);
  };
  useEffect(() => {
    const h = (e) => keyRef.current(e);
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, []);

  const pages = useMemo(() => (doc ? Array.from({ length: doc.numPages }, (_, i) => i + 1) : []), [doc]);

  return (
    <div className="reader" ref={rootRef}>
      <PDFToolbar title={file.name} backTo={backTo} page={page} total={total} onJump={(n) => n && goTo(n)} onPrev={() => goTo(page - 1)} onNext={() => goTo(page + 1)}
        onZoomIn={() => zoomBy(1.2)} onZoomOut={() => zoomBy(1 / 1.2)} onFitWidth={() => setMode('width')} onFitPage={() => setMode('page')}
        onSearch={() => setSearchOpen((o) => !o)} onThumbs={() => setThumbs((t) => !t)} onFullscreen={toggleFullscreen} fullscreen={fullscreen} scalePct={Math.round(scale * 100)} />
      <ReadingProgress page={page} total={total} />
      <div className="reader-body">
        {searchOpen && <PDFSearch query={query} setQuery={setQuery} matches={matches} index={mIndex} searching={searching} onNext={() => stepMatch(1)} onPrev={() => stepMatch(-1)} onClose={() => { setSearchOpen(false); setQuery(''); }} />}
        <div className="reader-main">
          {thumbs && doc && <PDFThumbnailSidebar doc={doc} total={total} current={page} onSelect={(n) => goTo(n)} />}
          <div className="pdf-scroll" ref={setScrollEl}>
            {state === 'ready' && pages.map((n) => <PDFPage key={n} doc={doc} number={n} scale={scale} size={sizes[n - 1] || base} term={searchOpen ? query.trim() : ''} root={scrollEl} />)}
          </div>
          {state === 'loading' && <div className="reader-state muted" role="status">Opening document</div>}
          {state === 'error' && <div className="reader-state" role="alert"><div><h2 className="serif" style={{ fontSize: '1.8rem' }}>This PDF could not be opened</h2><p className="muted">{error}</p></div></div>}
        </div>
      </div>
    </div>
  );
}

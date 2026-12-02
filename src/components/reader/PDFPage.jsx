import { memo, useEffect, useRef, useState } from 'react';
import { loadPdfjs } from '../../utils/pdfjs.js';

const MAX_CANVAS_PIXELS = 16_000_000; // iOS Safari refuses larger canvases (renders blank)

// Renders only while within ~1.5 viewports of the scroll position; canvas memory is
// released as soon as the page moves far away. `size` is the page's real size at 100%.
function PDFPage({ doc, number, scale, size, term, root }) {
  const wrap = useRef(null), canvas = useRef(null), text = useRef(null);
  const [near, setNear] = useState(false);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    if (!root || !wrap.current) return;
    // Entries are queued oldest-first: only the newest one reflects the current state.
    const io = new IntersectionObserver((entries) => setNear(entries[entries.length - 1].isIntersecting), { root, rootMargin: '150% 0px' });
    io.observe(wrap.current);
    return () => io.disconnect();
  }, [root]);

  useEffect(() => {
    if (!near) return;
    let cancelled = false, task, layer;
    (async () => {
      const page = await doc.getPage(number);
      if (cancelled) return;
      const vp = page.getViewport({ scale });
      const out = Math.max(0.5, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_CANVAS_PIXELS / (vp.width * vp.height))));
      const c = canvas.current;
      c.width = Math.floor(vp.width * out); c.height = Math.floor(vp.height * out);
      c.style.width = `${vp.width}px`; c.style.height = `${vp.height}px`;
      task = page.render({ canvasContext: c.getContext('2d'), viewport: vp, transform: out !== 1 ? [out, 0, 0, out, 0, 0] : null });
      await task.promise;
      if (cancelled) return;
      const pdfjs = await loadPdfjs();
      if (cancelled) return;
      const tc = text.current;
      tc.replaceChildren();
      tc.style.width = `${vp.width}px`; tc.style.height = `${vp.height}px`;
      tc.style.setProperty('--scale-factor', vp.scale); tc.style.setProperty('--total-scale-factor', vp.scale);
      layer = new pdfjs.TextLayer({ textContentSource: page.streamTextContent(), container: tc, viewport: vp });
      await layer.render();
      if (!cancelled) setRendered(true);
    })().catch((e) => { if (e?.name !== 'RenderingCancelledException' && !cancelled) console.warn('PDF page render failed', number, e); });
    return () => {
      cancelled = true; task?.cancel(); layer?.cancel(); setRendered(false);
      const c = canvas.current; if (c) { c.width = 0; c.height = 0; }
      text.current?.replaceChildren();
    };
  }, [near, scale, doc, number]);

  useEffect(() => {
    if (!rendered || !text.current) return;
    const t = (term || '').toLowerCase();
    text.current.querySelectorAll('span').forEach((s) => s.classList.toggle('hit', Boolean(t) && s.textContent.toLowerCase().includes(t)));
  }, [term, rendered]);

  return (
    <div ref={wrap} className="pdf-page" data-page={number} style={{ width: size.w * scale, height: size.h * scale }} aria-label={`Page ${number}`}>
      <canvas ref={canvas} />
      <div ref={text} className="textLayer" />
    </div>
  );
}
export default memo(PDFPage);

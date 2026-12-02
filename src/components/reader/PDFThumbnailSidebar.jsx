import { useEffect, useRef, useState } from 'react';

function Thumb({ doc, number, root }) {
  const box = useRef(null), canvas = useRef(null);
  const [vis, setVis] = useState(false);
  useEffect(() => {
    if (!root || !box.current) return;
    const io = new IntersectionObserver((entries) => setVis(entries[entries.length - 1].isIntersecting), { root, rootMargin: '300px 0px' });
    io.observe(box.current);
    return () => io.disconnect();
  }, [root]);
  useEffect(() => {
    if (!vis) return;
    let dead = false, task;
    (async () => {
      const page = await doc.getPage(number);
      const vp = page.getViewport({ scale: 110 / page.getViewport({ scale: 1 }).width });
      if (dead) return;
      const c = canvas.current; c.width = vp.width; c.height = vp.height;
      task = page.render({ canvasContext: c.getContext('2d'), viewport: vp });
      await task.promise;
    })().catch(() => {});
    return () => { dead = true; task?.cancel(); const c = canvas.current; if (c) { c.width = 0; c.height = 0; } };
  }, [vis, doc, number]);
  return <div ref={box} className="pdf-thumb-box"><canvas ref={canvas} /></div>;
}

export default function PDFThumbnailSidebar({ doc, total, current, onSelect }) {
  const [root, setRoot] = useState(null);
  return (
    <nav className="pdf-thumbs" ref={setRoot} aria-label="Page thumbnails">
      {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
        <button key={n} type="button" aria-current={n === current} aria-label={`Go to page ${n}`} onClick={() => onSelect(n)}>
          <Thumb doc={doc} number={n} root={root} /><span>{n}</span>
        </button>
      ))}
    </nav>
  );
}

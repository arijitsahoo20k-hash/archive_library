import { useEffect, useRef, useState } from 'react';
import { FileText, Image as ImageIcon } from 'lucide-react';
import { signedUrl } from '../../services/fileService.js';
import { loadPdfjs, PDF_OPTS } from '../../utils/pdfjs.js';

const cache = new Map();
let chain = Promise.resolve(); // render PDF thumbnails one at a time to stay light on phones

export default function FileThumb({ file }) {
  const ref = useRef(null);
  const [src, setSrc] = useState(cache.get(file.id) || null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (src || !ref.current) return;
    const io = new IntersectionObserver((entries) => { if (entries[entries.length - 1].isIntersecting) { setVisible(true); io.disconnect(); } }, { rootMargin: '200px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [src]);

  useEffect(() => {
    if (!visible || src) return;
    let dead = false;
    (async () => {
      const url = await signedUrl(file.storage_path);
      if (file.file_type === 'image') { if (!dead) setSrc(url); return; }
      chain = chain.then(async () => {
        if (dead) return;
        const pdfjs = await loadPdfjs();
        const task = pdfjs.getDocument({ url, ...PDF_OPTS, disableAutoFetch: true });
        const timer = setTimeout(() => task.destroy(), 15000); // a stalled download must not block the queue
        try {
          const doc = await task.promise;
          const page = await doc.getPage(1);
          const vp = page.getViewport({ scale: 240 / page.getViewport({ scale: 1 }).width });
          const c = document.createElement('canvas');
          c.width = vp.width; c.height = vp.height;
          await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
          const data = c.toDataURL('image/jpeg', 0.7);
          cache.set(file.id, data);
          if (!dead) setSrc(data);
        } finally { clearTimeout(timer); task.destroy(); }
      }).catch(() => {});
    })().catch(() => {});
    return () => { dead = true; };
  }, [visible, src, file]);

  const Icon = file.file_type === 'pdf' ? FileText : ImageIcon;
  return (
    <div ref={ref} className="thumb">
      {src ? <img src={src} alt="" loading="lazy" decoding="async" /> : <div className="thumb-ph"><Icon size={28} strokeWidth={1.3} aria-hidden="true" /></div>}
    </div>
  );
}

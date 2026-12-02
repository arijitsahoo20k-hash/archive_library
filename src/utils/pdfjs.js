let promise;
// Legacy build: works on older Chrome/Safari/Firefox (the modern build needs Promise.withResolvers).
// Loaded on demand so it never touches the initial bundle.
export function loadPdfjs() {
  promise ??= import('pdfjs-dist/legacy/build/pdf.mjs').then((m) => {
    m.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString();
    return m;
  });
  return promise;
}
export const PDF_OPTS = { isEvalSupported: false };

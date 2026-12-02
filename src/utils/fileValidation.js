import { ACCEPT, MAX_FILE_SIZE } from './constants.js';
import { formatBytes } from './formatBytes.js';

export function fileKind(mime) {
  if (mime === 'application/pdf') return 'pdf';
  if (mime && mime.startsWith('image/')) return 'image';
  return null;
}
export function guessMime(name) {
  const ext = name.split('.').pop().toLowerCase();
  for (const [mime, exts] of Object.entries(ACCEPT)) if (exts.includes('.' + ext)) return mime;
  return '';
}
const ascii = (b, from, to) => String.fromCharCode(...b.slice(from, to));

// Detect the real type from the first bytes, so a mislabelled file cannot be uploaded as a PDF/image.
export async function sniffMime(file) {
  const b = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (ascii(b, 0, 5) === '%PDF-') return 'application/pdf';
  if (b[0] === 0x89 && ascii(b, 1, 4) === 'PNG') return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP') return 'image/webp';
  if (ascii(b, 0, 3) === 'GIF') return 'image/gif';
  if (ascii(b, 0, 2) === 'BM') return 'image/bmp';
  if (ascii(b, 4, 8) === 'ftyp' && /avif|avis/.test(ascii(b, 8, 12))) return 'image/avif';
  return '';
}

// Cheap checks first (size, extension/type). Returns an error string or null.
export function validateFile(file) {
  if (file.size === 0) return `"${file.name}" is empty.`;
  if (file.size > MAX_FILE_SIZE) return `"${file.name}" is ${formatBytes(file.size)}. The limit is ${formatBytes(MAX_FILE_SIZE)}.`;
  const claimed = ACCEPT[file.type] ? file.type : guessMime(file.name); // handles image/jpg, empty type, octet-stream
  if (!claimed) return `"${file.name}" is not a supported file type. Use PDF, PNG, JPG, WEBP, GIF, AVIF or BMP.`;
  return null;
}
export function uniqueName(name, taken) {
  const lower = new Set([...taken].map((n) => n.toLowerCase()));
  if (!lower.has(name.toLowerCase())) return name;
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : '';
  for (let i = 2; ; i++) {
    const candidate = `${base} (${i})${ext}`;
    if (!lower.has(candidate.toLowerCase())) return candidate;
  }
}

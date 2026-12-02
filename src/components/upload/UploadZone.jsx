import { useDropzone } from 'react-dropzone';
import { ACCEPT } from '../../utils/constants.js';

// Wraps its children in a drag-and-drop area; exposes `open` for the Upload button.
export default function UploadZone({ onFiles, children }) {
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop: onFiles, noClick: true, noKeyboard: true, multiple: true, accept: ACCEPT,
    onDropRejected: (rej) => onFiles(rej.map((r) => r.file)) // let validation produce the readable error
  });
  return (
    <div {...getRootProps()} style={{ minHeight: '50vh' }}>
      <input {...getInputProps()} aria-label="Upload files" />
      {isDragActive && <div className="dz-overlay" aria-hidden="true">Drop files to upload</div>}
      {children(open)}
    </div>
  );
}

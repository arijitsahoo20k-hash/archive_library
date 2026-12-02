import { Clock } from 'lucide-react';
import { useLibrary } from '../app/providers/LibraryProvider.jsx';
import FileList from '../components/library/FileList.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { useSettings } from '../app/providers/ThemeProvider.jsx';

export default function RecentPage() {
  const { progress, files, isFav } = useLibrary();
  const { settings } = useSettings();
  const byId = new Map(files.map((f) => [f.id, f]));
  const recent = [...progress].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).map((p) => byId.get(p.file_id)).filter(Boolean).slice(0, 40);
  return (
    <>
      <h1 className="page-title">Recent.</h1>
      <p className="page-sub">Documents you opened lately, on any device.</p>
      <div style={{ marginTop: 32 }}>
        {recent.length ? <FileList files={recent} view={settings.view} isFav={isFav} /> : <EmptyState icon={Clock} title="Nothing opened yet" text="Open a PDF or image and it will appear here." />}
      </div>
    </>
  );
}

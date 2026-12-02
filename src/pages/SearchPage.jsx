import { useSearchParams } from 'react-router-dom';
import SearchPanel from '../components/search/SearchPanel.jsx';
export default function SearchPage() { const [p] = useSearchParams(); return <div style={{ maxWidth: 640 }}><h1 className="page-title" style={{ marginBottom: 24 }}>Search.</h1><SearchPanel autoFocus initial={p.get('q') || ''} /></div>; }

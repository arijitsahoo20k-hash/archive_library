import { useParams } from 'react-router-dom';
import Browser from '../components/library/Browser.jsx';
export default function FolderPage() { const { subjectId, folderId } = useParams(); return <Browser key={folderId} subjectId={subjectId} folderId={folderId} />; }

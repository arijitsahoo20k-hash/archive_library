import { useParams } from 'react-router-dom';
import Browser from '../components/library/Browser.jsx';
export default function SubjectPage() { const { subjectId } = useParams(); return <Browser key={subjectId} subjectId={subjectId} />; }

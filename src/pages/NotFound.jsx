import { Link } from 'react-router-dom';
export default function NotFound() {
  return <div className="center-screen"><div><h1 className="page-title">Page not found.</h1><p className="page-sub" style={{ margin: '10px auto 20px' }}>That address does not lead anywhere in your library.</p><Link className="btn primary" to="/">Back to library</Link></div></div>;
}

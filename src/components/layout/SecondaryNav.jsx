import { NavLink, useLocation, useMatch } from 'react-router-dom';
import { LayoutGrid, List } from 'lucide-react';
import Breadcrumbs from './Breadcrumbs.jsx';
import IconButton from '../common/IconButton.jsx';
import { useSettings } from '../../app/providers/ThemeProvider.jsx';

export default function SecondaryNav() {
  const { pathname } = useLocation();
  const inFolder = useMatch('/subject/:subjectId/folder/:folderId');
  const inSubject = useMatch('/subject/:subjectId');
  const { settings, update } = useSettings();
  const params = (inFolder || inSubject)?.params;

  if (params) {
    return (
      <div className="subnav">
        <Breadcrumbs subjectId={params.subjectId} folderId={params.folderId} />
        <div className="view-toggle" role="group" aria-label="View mode">
          <IconButton icon={LayoutGrid} label="Grid view" aria-pressed={settings.view === 'grid'} onClick={() => update({ view: 'grid' })} />
          <IconButton icon={List} label="List view" aria-pressed={settings.view === 'list'} onClick={() => update({ view: 'list' })} />
        </div>
      </div>
    );
  }
  if (['/', '/recent', '/favourites'].includes(pathname)) {
    return (
      <div className="subnav">
        <div className="subnav-tabs">
          <NavLink to="/" end>Library</NavLink>
          <NavLink to="/recent">Recent</NavLink>
          <NavLink to="/favourites">Favourites</NavLink>
        </div>
      </div>
    );
  }
  const title = pathname.startsWith('/settings') ? 'Settings' : 'Search';
  return <div className="subnav"><nav className="crumbs" aria-label="Breadcrumb"><span aria-current="page">{title}</span></nav></div>;
}

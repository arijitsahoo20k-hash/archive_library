import { NavLink } from 'react-router-dom';
import { Library, Search, Clock, Star, Settings } from 'lucide-react';

export default function MobileNavigation({ onSearch }) {
  const ic = { size: 20, strokeWidth: 1.6, 'aria-hidden': true };
  return (
    <nav className="mobile-nav" aria-label="Primary">
      <NavLink to="/" end><Library {...ic} />Library</NavLink>
      <button type="button" onClick={onSearch}><Search {...ic} />Search</button>
      <NavLink to="/recent"><Clock {...ic} />Recent</NavLink>
      <NavLink to="/favourites"><Star {...ic} />Saved</NavLink>
      <NavLink to="/settings"><Settings {...ic} />Settings</NavLink>
    </nav>
  );
}

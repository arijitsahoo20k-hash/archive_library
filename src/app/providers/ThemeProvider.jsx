import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const KEY = 'archive.settings.v1';
// UI preferences only (never library data). The scenic app background is OFF by default.
const DEFAULTS = { appBackground: false, view: 'grid', sort: 'name' };
const Ctx = createContext(null);
export const useSettings = () => useContext(Ctx);

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return DEFAULTS; }
}

export default function ThemeProvider({ children }) {
  const [settings, setSettings] = useState(load);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* storage unavailable */ }
    document.documentElement.classList.toggle('has-bg-image', settings.appBackground);
  }, [settings]);
  const update = useCallback((patch) => setSettings((s) => ({ ...s, ...patch })), []);
  const value = useMemo(() => ({ settings, update }), [settings, update]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

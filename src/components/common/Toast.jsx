import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const Ctx = createContext(null);
export const useToast = () => useContext(Ctx);

export default function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const push = useCallback((message, type = 'info') => {
    const id = crypto.randomUUID();
    setList((l) => [...l.slice(-3), { id, message, type }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), type === 'error' ? 7000 : 3500);
  }, []);
  const value = useMemo(() => ({ push, error: (m) => push(m, 'error') }), [push]);
  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        <AnimatePresence>
          {list.map((t) => (
            <motion.div key={t.id} role={t.type === 'error' ? 'alert' : undefined} className={`toast ${t.type}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
              {t.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}

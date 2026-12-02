import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MoreHorizontal } from 'lucide-react';

export default function Dropdown({ items, label = 'More actions', icon: Icon = MoreHorizontal, trigger, align = 'right' }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null), trig = useRef(null), menu = useRef(null);
  const close = (refocus) => { setOpen(false); if (refocus) trig.current?.focus(); };

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector('button')?.focus();
    const down = (e) => !root.current?.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', down);
    return () => document.removeEventListener('pointerdown', down);
  }, [open]);

  const onMenuKey = (e) => {
    const btns = [...menu.current.querySelectorAll('button')];
    const i = btns.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); btns[(i + 1) % btns.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); }
    else if (e.key === 'Home') { e.preventDefault(); btns[0].focus(); }
    else if (e.key === 'End') { e.preventDefault(); btns[btns.length - 1].focus(); }
    else if (e.key === 'Escape') { e.stopPropagation(); close(true); }
    else if (e.key === 'Tab') close(false);
  };

  const list = items.filter(Boolean);
  return (
    <div className="dd" ref={root}>
      <button ref={trig} type="button" className={trigger ? 'dd-trigger' : 'icon-btn'} aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen((o) => !o); }}>
        {trigger || <Icon size={18} strokeWidth={1.6} aria-hidden="true" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul ref={menu} role="menu" onKeyDown={onMenuKey} className={`dd-menu ${align}`} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
            {list.map((it, i) => it.divider ? <li key={i} className="dd-sep" role="separator" /> : (
              <li key={it.label} role="none">
                <button type="button" role="menuitem" className={it.danger ? 'danger' : ''} onClick={(e) => { e.stopPropagation(); close(true); it.onClick(); }}>
                  {it.icon && <it.icon size={16} strokeWidth={1.6} aria-hidden="true" />}{it.label}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

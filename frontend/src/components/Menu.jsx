import { useEffect, useId, useRef, useState } from 'react';
import Icon from './Icon';

// Disclosure-style dropdown: toggles with the button, closes on Escape,
// outside click, or after choosing an item.
export default function Menu({ label, icon, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const buttonRef = useRef(null);
  const id = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="menu" ref={ref}>
      <button
        ref={buttonRef}
        type="button"
        className="menu-trigger"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        {icon && <Icon name={icon} size={18} />}
        <span>{label}</span>
        <Icon name="chevron" size={14} />
      </button>
      {open && (
        <ul id={id} className="menu-list" onClick={() => setOpen(false)}>
          {children}
        </ul>
      )}
    </div>
  );
}

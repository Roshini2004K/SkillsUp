import { useEffect, useId, useRef } from 'react';

export default function FilterDropdown({
  id,
  label,
  options,
  value,
  isOpen,
  onToggle,
  onClose,
  onSelect,
}) {
  const wrapRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const labelId = useId();
  const menuId = useId();

  const selectedOption = options.find((opt) => String(opt.value) === String(value)) || options[0];

  useEffect(() => {
    if (!isOpen) return;
    const onMouseDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        onClose();
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const handleTriggerKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        onToggle();
      }
      requestAnimationFrame(() => {
        const items = [...(menuRef.current?.querySelectorAll('[role="option"]') || [])];
        if (!items.length) return;
        const target = e.key === 'ArrowDown' ? items[0] : items[items.length - 1];
        target?.focus();
      });
    }
  };

  const handleMenuKeyDown = (e) => {
    const items = [...(menuRef.current?.querySelectorAll('[role="option"]') || [])];
    const idx = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      (items[idx + 1] || items[0])?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      (items[idx - 1] || items[items.length - 1])?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1]?.focus();
    } else if (e.key === 'Tab') {
      onClose();
    }
  };

  return (
    <div ref={wrapRef} className={`sel fdd${isOpen ? ' open' : ''}`}>
      <span id={labelId} className="sel-lbl">
        {label}
      </span>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className="fdd-btn"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-labelledby={`${labelId} ${id}`}
        onClick={onToggle}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className="fdd-val">{selectedOption?.label}</span>
        <svg className="chev" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      <div
        ref={menuRef}
        id={menuId}
        className="fdd-menu"
        role="listbox"
        aria-labelledby={labelId}
        onKeyDown={handleMenuKeyDown}
      >
        {options.map((opt, idx) => {
          const isSelected = String(opt.value) === String(value);
          return (
            <button
              key={String(opt.value)}
              type="button"
              role="option"
              aria-selected={isSelected}
              className={`fdd-item${isSelected ? ' active' : ''}`}
              style={{ '--i': idx }}
              tabIndex={isOpen ? 0 : -1}
              onClick={() => {
                onSelect(opt.value);
                onClose();
                triggerRef.current?.focus();
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

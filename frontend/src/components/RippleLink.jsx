import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

let rippleCounter = 0;

export default function RippleLink({
  className = '',
  rippleTone = 'light',
  onClick,
  children,
  ...rest
}) {
  const [ripples, setRipples] = useState([]);
  const reducedMotion = useReducedMotion();
  const timersRef = useRef(new Map());

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  const removeRipple = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setRipples((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const handleClick = (e) => {
    if (!reducedMotion) {
      const rect = e.currentTarget.getBoundingClientRect();
      const isKeyboard = e.clientX === 0 && e.clientY === 0;
      const x = isKeyboard ? rect.width / 2 : e.clientX - rect.left;
      const y = isKeyboard ? rect.height / 2 : e.clientY - rect.top;
      const id = ++rippleCounter;

      setRipples((prev) => [...prev, { id, x, y }]);
      const fallback = setTimeout(() => removeRipple(id), 650);
      timersRef.current.set(id, fallback);
    }

    if (onClick) onClick(e);
  };

  return (
    <a
      className={`ripple-host${className ? ` ${className}` : ''}`}
      onClick={handleClick}
      {...rest}
    >
      {children}
      {ripples.map((r) => (
        <span
          key={r.id}
          className={`ripple${rippleTone === 'brand' ? ' ripple-brand' : ''}`}
          style={{ left: r.x, top: r.y }}
          aria-hidden="true"
          onAnimationEnd={() => removeRipple(r.id)}
        />
      ))}
    </a>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/**
 * Interactive CTA button with hover lift + shine sweep + arrow glide,
 * click-point expanding ripple (removed after 700ms), press scale (0.94),
 * and release spring bounce (0.92 -> 1.07 -> 1).
 */
export default function AnimatedButton({
  href,
  variant = 'black',
  showArrow = true,
  className = '',
  children,
  onClick,
  ...rest
}) {
  const reducedMotion = useReducedMotion();
  const [pressed, setPressed] = useState(false);
  const [bouncing, setBouncing] = useState(false);
  const [ripples, setRipples] = useState([]);
  const timersRef = useRef([]);
  const nextIdRef = useRef(0);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handlePointerDown = (e) => {
    if (reducedMotion) return;
    setPressed(true);
    setBouncing(false);

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
    const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
    const size = Math.max(rect.width, rect.height) * 2.2;
    const id = ++nextIdRef.current;

    setRipples((prev) => [...prev, { id, x, y, size }]);

    const timerId = window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 700);
    timersRef.current.push(timerId);
  };

  const handlePointerUp = () => {
    if (reducedMotion || !pressed) return;
    setPressed(false);
    setBouncing(true);
    const timerId = window.setTimeout(() => {
      setBouncing(false);
    }, 440);
    timersRef.current.push(timerId);
  };

  const handlePointerLeave = () => {
    if (pressed) setPressed(false);
  };

  const classes = [
    'adm-abtn',
    `adm-abtn--${variant}`,
    pressed ? 'is-pressed' : '',
    bouncing ? 'is-bouncing' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <span className="adm-abtn-shine" aria-hidden="true" />
      {ripples.map((r) => (
        <span
          key={r.id}
          className="adm-abtn-ripple"
          aria-hidden="true"
          style={{
            left: `${r.x}px`,
            top: `${r.y}px`,
            width: `${r.size}px`,
            height: `${r.size}px`,
          }}
        />
      ))}
      <span className="adm-abtn-label">
        <span>{children}</span>
        {showArrow && (
          <span className="adm-abtn-arrow" aria-hidden="true">
            →
          </span>
        )}
      </span>
    </>
  );

  const sharedProps = {
    className: classes,
    onPointerDown: handlePointerDown,
    onPointerUp: handlePointerUp,
    onPointerCancel: handlePointerLeave,
    onPointerLeave: handlePointerLeave,
    onClick,
    ...rest,
  };

  if (href) {
    if (href.startsWith('/')) {
      return (
        <Link to={href} {...sharedProps}>
          {content}
        </Link>
      );
    }
    return (
      <a href={href} {...sharedProps}>
        {content}
      </a>
    );
  }

  return (
    <button type="button" {...sharedProps}>
      {content}
    </button>
  );
}

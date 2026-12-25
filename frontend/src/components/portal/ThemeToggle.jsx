import { useRef } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';

/**
 * Single-button Light/Dark theme toggle with View Transitions corner-ripple animation.
 */
export default function ThemeToggle({ theme = 'light', onChange, className = '' }) {
  const isDark = theme === 'dark';
  const nextTheme = isDark ? 'light' : 'dark';
  const isAnimatingRef = useRef(false);

  const handleToggle = (event) => {
    if (isAnimatingRef.current) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (
      prefersReducedMotion ||
      typeof document === 'undefined' ||
      typeof document.startViewTransition !== 'function'
    ) {
      onChange?.(nextTheme);
      return;
    }

    const buttonEl = event?.currentTarget;
    const rect = buttonEl?.getBoundingClientRect?.();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const y = rect ? rect.top + rect.height / 2 : 0;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const root = document.documentElement;
    isAnimatingRef.current = true;
    root.classList.add('sp-theme-rippling');

    const goingToLight = nextTheme === 'light';
    const styleEl = document.createElement('style');
    styleEl.id = 'sp-theme-ripple-vt';
    styleEl.textContent = goingToLight
      ? `::view-transition-old(root){z-index:1;animation:none;mix-blend-mode:normal;}` +
        `::view-transition-new(root){z-index:9999;animation:none;mix-blend-mode:normal;clip-path:circle(0px at ${x}px ${y}px);}`
      : `::view-transition-old(root){z-index:9999;animation:none;mix-blend-mode:normal;}` +
        `::view-transition-new(root){z-index:1;animation:none;mix-blend-mode:normal;}`;
    document.head.appendChild(styleEl);

    let activeAnim = null;
    let cleaned = false;
    let safetyTimer = null;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      if (safetyTimer) {
        clearTimeout(safetyTimer);
        safetyTimer = null;
      }
      try {
        activeAnim?.cancel();
      } catch {}
      styleEl.remove();
      root.classList.remove('sp-theme-rippling');
      isAnimatingRef.current = false;
    };

    safetyTimer = setTimeout(cleanup, 1100);

    let transition;
    try {
      transition = document.startViewTransition(() => {
        flushSync(() => {
          onChange?.(nextTheme);
        });
      });
    } catch {
      cleanup();
      onChange?.(nextTheme);
      return;
    }

    transition.ready
      .then(() => {
        const clipPath = goingToLight
          ? [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`]
          : [`circle(${endRadius}px at ${x}px ${y}px)`, `circle(0px at ${x}px ${y}px)`];

        activeAnim = root.animate(
          { clipPath },
          {
            duration: 700,
            easing: 'ease-in-out',
            fill: 'forwards',
            pseudoElement: goingToLight
              ? '::view-transition-new(root)'
              : '::view-transition-old(root)',
          }
        );
      })
      .catch(() => {});

    transition.finished.catch(() => {}).finally(cleanup);
  };

  return (
    <button
      type="button"
      className={`sp-theme-toggle-single${className ? ` ${className}` : ''}`}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-pressed={isDark}
      data-testid="dashboard-theme-toggle"
      data-theme-mode={theme}
      onClick={handleToggle}
    >
      {isDark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
    </button>
  );
}

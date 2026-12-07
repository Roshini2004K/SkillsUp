import { useCallback } from 'react';
import { useReducedMotion } from './useReducedMotion';

/**
 * Lightweight pointer-tracking hook for 3D card tilt and cursor-following radial glow.
 * Mutates CSS custom properties directly on the hovered card node to avoid React re-renders.
 *
 * @param {number} maxTiltDeg Maximum tilt angle in degrees along each axis (default 4).
 */
export function useCardTilt(maxTiltDeg = 4) {
  const reducedMotion = useReducedMotion();

  const onPointerMove = useCallback(
    (event) => {
      if (reducedMotion || event.pointerType === 'touch') return;
      const card = event.currentTarget;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const px = Math.max(0, Math.min(1, x / rect.width));
      const py = Math.max(0, Math.min(1, y / rect.height));

      const rx = (0.5 - py) * 2 * maxTiltDeg;
      const ry = (px - 0.5) * 2 * maxTiltDeg;

      card.style.setProperty('--mx', `${x.toFixed(1)}px`);
      card.style.setProperty('--my', `${y.toFixed(1)}px`);
      card.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
      card.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
    },
    [maxTiltDeg, reducedMotion]
  );

  const onPointerLeave = useCallback((event) => {
    const card = event.currentTarget;
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
  }, []);

  return { onPointerMove, onPointerLeave };
}

import { useEffect, useState } from 'react';
import { STATS_ITEMS } from '../data/sections';
import { useReveal } from '../hooks/useReveal';
import { useReducedMotion } from '../hooks/useReducedMotion';

function formatStat(value, decimals, suffix) {
  return (decimals ? value.toFixed(decimals) : Math.round(value).toLocaleString('en-IN')) + suffix;
}

export default function StatsSection() {
  const [ref, visible] = useReveal(0.2);
  const reducedMotion = useReducedMotion();
  const [values, setValues] = useState(() => STATS_ITEMS.map(() => '0'));

  useEffect(() => {
    if (!visible) return;

    if (reducedMotion) {
      setValues(STATS_ITEMS.map((item) => formatStat(item.target, item.decimals, item.suffix)));
      return;
    }

    const t0 = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const k = Math.min((now - t0) / 1400, 1);
      const eased = 1 - Math.pow(1 - k, 3);
      setValues(
        STATS_ITEMS.map((item) =>
          formatStat(item.target * eased, item.decimals, item.suffix)
        )
      );
      if (k < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [visible, reducedMotion]);

  return (
    <section className="stats" id="careers">
      <div ref={ref} className={`wrap row rv${visible ? ' in' : ''}`}>
        {STATS_ITEMS.map((item, idx) => (
          <div key={item.label}>
            <b>{values[idx]}</b>
            <span>{item.label}</span>
            <small>Sample data</small>
          </div>
        ))}
      </div>
    </section>
  );
}

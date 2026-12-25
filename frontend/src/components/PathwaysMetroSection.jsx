import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import '../styles/pathwayMetroMap.css';

const STATION_COORDS = [
  { key: 'certificate', x: 90, y: 320, alignRight: false },
  { key: 'diploma', x: 260, y: 320, alignRight: false },
  { key: 'pg-diploma', x: 450, y: 190, alignRight: false },
  { key: 'bachelors', x: 640, y: 190, alignRight: false },
  { key: 'masters', x: 880, y: 50, alignRight: true },
  { key: 'mba', x: 880, y: 320, alignRight: false },
  { key: 'short-course', x: 1060, y: 320, alignRight: false },
];

export default function PathwaysMetroSection({ qualificationPathways = [] }) {
  const sectionRef = useRef(null);
  const hasTriggeredRef = useRef(false);
  const [inView, setInView] = useState(false);

  const stations = useMemo(() => {
    const byKey = new Map(qualificationPathways.map((item) => [item.key, item]));
    const assignedKeys = new Set();
    const result = [];

    for (const slot of STATION_COORDS) {
      let item = byKey.get(slot.key);
      if (!item && slot.key === 'short-course') {
        item = qualificationPathways.find((q) => !assignedKeys.has(q.key));
      }
      if (item) {
        assignedKeys.add(item.key);
        result.push({ ...slot, ...item });
      }
    }

    return result;
  }, [qualificationPathways]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const el = sectionRef.current;
    if (!el) return undefined;

    if (
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      hasTriggeredRef.current = true;
      setInView(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !hasTriggeredRef.current) {
            hasTriggeredRef.current = true;
            setInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="qualification-pathways"
      ref={sectionRef}
      className={`pathway-section${inView ? ' is-in' : ''}`}
      aria-labelledby="qualification-pathways-heading"
    >
      <div className="pathway-container">
        <div className="pathway-header">
          <span className="pathway-badge">Qualification Pathways</span>
          <h2 id="qualification-pathways-heading" className="pathway-heading">
            Pathways Matched to Your Goals
          </h2>
          <p className="pathway-intro">
            Discover qualification levels currently supported by published online programmes—from
            short-term skill courses to full undergraduate and postgraduate degrees.
          </p>
        </div>

        {/* Desktop Metro Map (>= 900px) */}
        <div className="pathway-map-wrap">
          <div className="pathway-map-stage">
            <svg
              className="pathway-svg"
              viewBox="0 0 1152 400"
              aria-hidden="true"
            >
              <path
                d="M90 320 H260 L390 190 H640 L780 50 H880"
                pathLength="1"
                className="pathway-line pathway-line--orange"
              />
              <path
                d="M640 190 L770 320 H1060"
                pathLength="1"
                className="pathway-line pathway-line--purple"
              />
            </svg>

            {stations.map((station, idx) => {
              const delay = `${(idx * 0.4).toFixed(1)}s`;
              return (
                <Link
                  key={station.key}
                  to={station.to}
                  className={`pathway-station${station.alignRight ? ' pathway-station--right' : ''}`}
                  style={{
                    left: `${(station.x / 1152) * 100}%`,
                    top: `${(station.y / 400) * 100}%`,
                    '--station-delay': delay,
                  }}
                >
                  <span
                    className="pathway-station-dot"
                    aria-hidden="true"
                  />

                  <span className="pathway-station-label">
                    <span className="pathway-station-title">{station.label}</span>
                    <span className="pathway-station-count">
                      {station.count} available
                    </span>
                  </span>

                  <span className="pathway-tooltip" role="tooltip">
                    {station.description}
                    <span className="pathway-tooltip-cta">Filter {station.label} →</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Mobile / Tablet Stacked Vertical Line (< 900px) */}
        <div className="pathway-mobile-list">
          {stations.map((station) => (
            <Link key={station.key} to={station.to} className="pathway-mobile-item">
              <span className="pathway-mobile-dot" aria-hidden="true" />
              <div className="pathway-mobile-top">
                <h3 className="pathway-mobile-title">{station.label}</h3>
                <span className="pathway-mobile-count">{station.count} available</span>
              </div>
              <p className="pathway-mobile-desc">{station.description}</p>
              <span className="pathway-mobile-link">
                <span>Filter {station.label}</span>
                <ArrowRight size={14} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

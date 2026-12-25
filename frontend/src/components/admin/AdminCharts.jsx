import { AdminEmptyState } from './AdminShared';

export function DonutChartCard({
  id,
  title,
  subtitle,
  icon,
  segments = [],
  totalLabel = 'Total',
  emptyText = 'No records available yet.',
  onSegmentClick,
  action,
}) {
  const total = segments.reduce((acc, s) => acc + (Number(s.value) || 0), 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const arcs = segments
    .filter((s) => (Number(s.value) || 0) > 0)
    .map((s) => {
      const val = Number(s.value) || 0;
      const pct = total > 0 ? val / total : 0;
      const dashLength = pct * circumference;
      const arc = {
        ...s,
        dashArray: `${dashLength} ${circumference - dashLength}`,
        dashOffset: -cumulativeOffset,
      };
      cumulativeOffset += dashLength;
      return arc;
    });

  return (
    <section className="sp-card-box sp-admin-chart-card" aria-labelledby={id}>
      <div className="sp-admin-section-head">
        <div className="sp-admin-section-title-wrap">
          {icon && (
            <span className="sp-admin-section-icon" aria-hidden="true">
              {icon}
            </span>
          )}
          <div>
            <h2 id={id} className="sp-h3" style={{ margin: 0 }}>
              {title}
            </h2>
            {subtitle && (
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--sp-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {action}
      </div>

      {total === 0 ? (
        <AdminEmptyState title={emptyText} description="Chart will populate automatically from live platform records." />
      ) : (
        <div className="sp-admin-donut-wrap">
          <svg
            className="sp-admin-donut-svg"
            viewBox="0 0 160 160"
            role="img"
            aria-label={`${title}: ${total} ${totalLabel.toLowerCase()}`}
          >
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="var(--sp-border)"
              strokeWidth="22"
            />
            <g transform="rotate(-90 80 80)">
              {arcs.map((arc) => (
                <circle
                  key={arc.key}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth="22"
                  strokeDasharray={arc.dashArray}
                  strokeDashoffset={arc.dashOffset}
                  style={{ cursor: onSegmentClick ? 'pointer' : 'default', transition: 'opacity 0.15s ease' }}
                  onClick={() => onSegmentClick && onSegmentClick(arc)}
                >
                  <title>{`${arc.label}: ${arc.value}`}</title>
                </circle>
              ))}
            </g>
            <text
              x="80"
              y="76"
              textAnchor="middle"
              fill="var(--sp-ink)"
              fontSize="24"
              fontWeight="800"
            >
              {total}
            </text>
            <text
              x="80"
              y="95"
              textAnchor="middle"
              fill="var(--sp-muted)"
              fontSize="11"
              fontWeight="600"
            >
              {totalLabel}
            </text>
          </svg>

          <div className="sp-admin-chart-legend" role="list">
            {segments.map((seg) => {
              const val = Number(seg.value) || 0;
              const pct = total > 0 ? Math.round((val / total) * 100) : 0;
              return (
                <button
                  key={seg.key}
                  type="button"
                  role="listitem"
                  className="sp-admin-legend-row"
                  onClick={() => onSegmentClick && onSegmentClick(seg)}
                >
                  <span className="sp-admin-legend-left">
                    <span
                      className="sp-admin-legend-dot"
                      style={{ background: seg.color }}
                      aria-hidden="true"
                    />
                    <span style={{ fontWeight: 600 }}>{seg.label}</span>
                  </span>
                  <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>
                    {val} <span style={{ color: 'var(--sp-muted)', fontWeight: 500 }}>({pct}%)</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

export function HorizontalBarChartCard({
  id,
  title,
  subtitle,
  icon,
  items = [],
  emptyText = 'No records available yet.',
  onBarClick,
  action,
}) {
  const total = items.reduce((acc, it) => acc + (Number(it.value) || 0), 0);
  const maxVal = Math.max(1, ...items.map((it) => Number(it.value) || 0));

  return (
    <section className="sp-card-box sp-admin-chart-card" aria-labelledby={id}>
      <div className="sp-admin-section-head">
        <div className="sp-admin-section-title-wrap">
          {icon && (
            <span className="sp-admin-section-icon" aria-hidden="true">
              {icon}
            </span>
          )}
          <div>
            <h2 id={id} className="sp-h3" style={{ margin: 0 }}>
              {title}
            </h2>
            {subtitle && (
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--sp-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {action}
      </div>

      {total === 0 ? (
        <AdminEmptyState title={emptyText} description="Progress bars will appear once records are present." />
      ) : (
        <div className="sp-admin-hbar-list">
          {items.map((it) => {
            const val = Number(it.value) || 0;
            const widthPct = Math.round((val / maxVal) * 100);
            const sharePct = total > 0 ? Math.round((val / total) * 100) : 0;
            return (
              <button
                key={it.key}
                type="button"
                className="sp-admin-hbar-item"
                onClick={() => onBarClick && onBarClick(it)}
              >
                <div className="sp-admin-hbar-meta">
                  <span>{it.label}</span>
                  <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {val} <span style={{ color: 'var(--sp-muted)', fontWeight: 500 }}>({sharePct}%)</span>
                  </span>
                </div>
                <div className="sp-admin-hbar-track" aria-hidden="true">
                  <div
                    className="sp-admin-hbar-fill"
                    style={{ width: `${val > 0 ? Math.max(4, widthPct) : 0}%`, background: it.color }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function VerticalBarChartCard({
  id,
  title,
  subtitle,
  icon,
  items = [],
  emptyText = 'No records available yet.',
  onBarClick,
  action,
  wide = false,
}) {
  const total = items.reduce((acc, it) => acc + (Number(it.value) || 0), 0);
  const maxVal = Math.max(1, ...items.map((it) => Number(it.value) || 0));

  return (
    <section
      className={`sp-card-box sp-admin-chart-card${wide ? ' sp-admin-chart-card--wide' : ''}`}
      aria-labelledby={id}
    >
      <div className="sp-admin-section-head">
        <div className="sp-admin-section-title-wrap">
          {icon && (
            <span className="sp-admin-section-icon" aria-hidden="true">
              {icon}
            </span>
          )}
          <div>
            <h2 id={id} className="sp-h3" style={{ margin: 0 }}>
              {title}
            </h2>
            {subtitle && (
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--sp-muted)' }}>
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {action}
      </div>

      {total === 0 ? (
        <AdminEmptyState title={emptyText} description="Data will appear automatically as records are created." />
      ) : (
        <div className="sp-admin-vbar-chart" role="list" aria-label={title}>
          {items.map((it) => {
            const val = Number(it.value) || 0;
            const heightPct = Math.round((val / maxVal) * 100);
            return (
              <button
                key={it.key}
                type="button"
                role="listitem"
                className="sp-admin-vbar-col"
                onClick={() => onBarClick && onBarClick(it)}
                title={`${it.label}: ${val}`}
              >
                <span className="sp-admin-vbar-count">{val}</span>
                <div className="sp-admin-vbar-track" aria-hidden="true">
                  <div
                    className="sp-admin-vbar-fill"
                    style={{
                      height: `${val > 0 ? Math.max(6, heightPct) : 0}%`,
                      background: it.color || 'var(--sp-accent)',
                    }}
                  />
                </div>
                <span className="sp-admin-vbar-label">{it.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

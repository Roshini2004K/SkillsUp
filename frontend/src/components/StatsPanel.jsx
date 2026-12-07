import { useCountUp } from '../hooks/useCountUp';

function StatCell({ stat }) {
  const { ref, formatted } = useCountUp(stat.target, {
    duration: 1600,
    decimals: stat.decimals ?? 0,
  });

  const finalDisplay =
    stat.decimals > 0
      ? `${stat.target.toFixed(stat.decimals)}${stat.suffix}`
      : `${stat.target.toLocaleString('en-US')}${stat.suffix}`;

  return (
    <div ref={ref} className="ls-stat-cell">
      <div className="ls-stat-value" aria-label={`${finalDisplay} ${stat.label}`}>
        <span aria-hidden="true">
          {formatted}
          {stat.suffix}
        </span>
      </div>
      <p className="ls-stat-label">{stat.label}</p>
      {stat.note && <p className="ls-stat-note">{stat.note}</p>}
    </div>
  );
}

export default function StatsPanel({ stats = [] }) {
  return (
    <div className="ls-stats-panel" role="list" aria-label="Program highlights">
      {stats.map((stat) => (
        <div key={stat.id} role="listitem" className="ls-stats-slot">
          <StatCell stat={stat} />
        </div>
      ))}
    </div>
  );
}

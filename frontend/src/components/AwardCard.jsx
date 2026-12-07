import Card from './Card';

function TrophyIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 21h8M12 17v4" />
      <path d="M7 4h10v6a5 5 0 0 1-10 0V4z" />
      <path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />
    </svg>
  );
}

export default function AwardCard({ award, featured = false }) {
  if (featured) {
    return (
      <Card as="article" variant="navy" className="ls-award-featured">
        <div className="ls-award-featured-top">
          <span className="ls-award-icon-lg" aria-hidden="true">
            <TrophyIcon />
          </span>
          <span className="ls-sample-tag ls-sample-tag--dark">{award.tag}</span>
        </div>

        <p className="ls-award-badge">{award.badge}</p>
        <h3 className="ls-award-featured-title">{award.title}</h3>
        <p className="ls-award-issuer">{award.issuer}</p>
        <p className="ls-award-desc">{award.description}</p>

        <div className="ls-award-featured-foot">
          <span className="ls-award-year">{award.year}</span>
          <span className="ls-award-rule" aria-hidden="true" />
        </div>
      </Card>
    );
  }

  return (
    <Card as="article" variant="pro" className="ls-award-card">
      <div className="ls-award-card-head">
        <span className="ls-award-icon-sm" aria-hidden="true">
          <TrophyIcon />
        </span>
        <span className="ls-sample-tag">{award.tag}</span>
      </div>
      <h3 className="ls-award-title">{award.title}</h3>
      <p className="ls-award-issuer-sm">{award.issuer}</p>
      <p className="ls-award-desc-sm">{award.description}</p>
    </Card>
  );
}

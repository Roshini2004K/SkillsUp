import Card from './Card';

function StarIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2.8l2.75 5.58 6.15.9-4.45 4.34 1.05 6.13L12 16.86l-5.5 2.89 1.05-6.13L3.1 9.28l6.15-.9L12 2.8z" />
    </svg>
  );
}

export default function AchievementTile({ item, index = 0 }) {
  return (
    <Card
      as="article"
      variant="pro"
      className="ls-achievement-tile ls-stagger-item"
      style={{ '--stagger': `${index * 70}ms` }}
    >
      <div className="ls-achievement-top">
        <span className="ls-achievement-star" aria-hidden="true">
          <StarIcon />
        </span>
        <span className="ls-sample-tag">{item.tag}</span>
      </div>
      <h3 className="ls-achievement-title">{item.title}</h3>
      <p className="ls-achievement-sub">{item.subtitle}</p>
    </Card>
  );
}

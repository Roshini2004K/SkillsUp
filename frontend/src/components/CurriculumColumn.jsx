import Card from './Card';

export default function CurriculumColumn({ column, index = 0 }) {
  return (
    <Card
      as="article"
      variant="pro"
      className="ls-curr-col ls-stagger-item"
      style={{ '--stagger': `${index * 90}ms` }}
    >
      <div className="ls-curr-top-rule" aria-hidden="true" />
      <div className="ls-curr-meta">
        <span className="ls-curr-num" aria-hidden="true">
          {column.numeral}
        </span>
        <span className="ls-curr-tag">{column.tag}</span>
      </div>

      <h3 className="ls-curr-title">{column.title}</h3>
      <p className="ls-curr-summary">{column.summary}</p>

      <ul className="ls-curr-list">
        {column.items.map((item) => (
          <li key={item} className="ls-curr-item">
            <span className="ls-curr-bullet" aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

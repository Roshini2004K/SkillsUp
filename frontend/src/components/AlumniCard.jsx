import AlumniPhoto from './AlumniPhoto';
import Card from './Card';

export default function AlumniCard({ story, index = 0 }) {
  return (
    <Card
      as="article"
      variant="pro"
      className="ls-alumni-card ls-stagger-item"
      style={{ '--stagger': `${index * 90}ms` }}
    >
      <div className="ls-alumni-media">
        <div className="ls-alumni-zoom">
          <AlumniPhoto
            src={story.photo}
            alt={story.alt}
            initials={story.initials}
            tone={story.tone}
            objectPosition={story.photoPosition}
          />
        </div>
        <div className="ls-alumni-scrim" aria-hidden="true" />
        <span className="ls-alumni-chip">{story.badge}</span>
        <div className="ls-alumni-caption">
          <h3 className="ls-alumni-name">{story.name}</h3>
          <p className="ls-alumni-role">{story.role}</p>
        </div>
      </div>

      <div className="ls-alumni-body">
        <span className="ls-quote-mark" aria-hidden="true">
          &ldquo;
        </span>
        <blockquote className="ls-alumni-quote">{story.quote}</blockquote>
        <div className="ls-alumni-footer">
          <span className="ls-outcome-tag">{story.outcome}</span>
        </div>
      </div>
    </Card>
  );
}

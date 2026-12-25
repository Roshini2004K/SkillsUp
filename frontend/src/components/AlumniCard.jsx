import AlumniPhoto from './AlumniPhoto';
import Card from './Card';

const STITCH_TONES = ['primary', 'coral', 'orange'];

export default function AlumniCard({ story, index = 0, variant = 'default' }) {
  if (variant === 'stitch') {
    const tone = STITCH_TONES[index % STITCH_TONES.length];
    return (
      <article className={`sh-alumni-card is-tone-${tone}`}>
        <div className="sh-alumni-top">
          <div className="sh-alumni-head">
            <div className="sh-alumni-avatar">
              <AlumniPhoto
                src={story.photo}
                alt={story.alt}
                initials={story.initials}
                tone={story.tone}
                objectPosition={story.photoPosition}
              />
            </div>

            <div className="sh-alumni-meta">
              <h3>{story.name}</h3>
              <p>{story.role}</p>
            </div>
          </div>

          <blockquote className="sh-alumni-quote">&ldquo;{story.quote}&rdquo;</blockquote>
        </div>

        <div className="sh-alumni-foot">
          <span className="sh-alumni-pill">{story.cohort}</span>
          <span className="sh-alumni-outcome">{story.outcome}</span>
        </div>
      </article>
    );
  }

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

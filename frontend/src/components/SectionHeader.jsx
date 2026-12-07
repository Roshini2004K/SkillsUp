export default function SectionHeader({
  eyebrow,
  title,
  subtitle,
  headingId,
  as: HeadingTag = 'h2',
  variant = 'pro',
  action = null,
  className = '',
}) {
  if (variant === 'aurora') {
    return (
      <div className={`ls-sec-head ls-sec-head--aurora${className ? ` ${className}` : ''}`}>
        {eyebrow && (
          <div className="ls-aurora-pill">
            <span className="ls-gold-dot" aria-hidden="true" />
            <span>{eyebrow}</span>
          </div>
        )}
        <HeadingTag id={headingId} className="ls-aurora-heading">
          {title}
        </HeadingTag>
        {subtitle && <p className="ls-sec-sub">{subtitle}</p>}
      </div>
    );
  }

  return (
    <div className={`ls-sec-head ls-sec-head--pro${className ? ` ${className}` : ''}`}>
      <div className="ls-sec-head-copy">
        {eyebrow && (
          <div className="ls-eyebrow-row">
            <span className="ls-gold-rule" aria-hidden="true" />
            <span className="ls-eyebrow">{eyebrow}</span>
          </div>
        )}
        <HeadingTag id={headingId} className="ls-pro-heading">
          {title}
        </HeadingTag>
        {subtitle && <p className="ls-sec-sub">{subtitle}</p>}
      </div>
      {action && <div className="ls-sec-head-action">{action}</div>}
    </div>
  );
}

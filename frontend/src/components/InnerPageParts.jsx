import { Link } from 'react-router-dom';

function ActionButton({ cta, variant }) {
  if (!cta) return null;
  const cls = `sp-ip-btn ${variant}`;
  const inner = (
    <>
      <span>{cta.label}</span>
      <span className="sp-ip-arrow" aria-hidden="true">
        →
      </span>
    </>
  );

  if (cta.to) {
    return (
      <Link to={cta.to} className={cls}>
        {inner}
      </Link>
    );
  }
  if (cta.href) {
    return (
      <a href={cta.href} className={cls}>
        {inner}
      </a>
    );
  }
  return (
    <button type="button" className={cls} onClick={cta.onClick}>
      {inner}
    </button>
  );
}

/**
 * Shared Gradient Inner Page Banner with breadcrumb, H1, lead sentence,
 * two pill CTAs, and slow floating blurred blobs.
 */
export function InnerPageBanner({
  headingId,
  breadcrumbs = [],
  title,
  lead,
  primaryCta,
  secondaryCta,
}) {
  return (
    <section className="sp-ip-banner" aria-labelledby={headingId}>
      <span className="sp-ip-blob sp-ip-blob--1" aria-hidden="true" />
      <span className="sp-ip-blob sp-ip-blob--2" aria-hidden="true" />
      <span className="sp-ip-blob sp-ip-blob--3" aria-hidden="true" />

      <div className="sp-ip-container sp-ip-banner-inner">
        <nav aria-label="Breadcrumb" className="sp-ip-breadcrumb">
          <Link to="/">Home</Link>
          {breadcrumbs.map((crumb, idx) => (
            <span key={`${crumb.label}-${idx}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <span aria-hidden="true">/</span>
              {crumb.to ? (
                <Link to={crumb.to}>{crumb.label}</Link>
              ) : (
                <span aria-current="page">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>

        <h1 id={headingId} className="sp-ip-banner-title">
          {title}
        </h1>
        <p className="sp-ip-banner-lead">{lead}</p>

        <div className="sp-ip-banner-actions">
          <ActionButton cta={primaryCta} variant="sp-ip-btn--light" />
          <ActionButton cta={secondaryCta} variant="sp-ip-btn--outline-light" />
        </div>
      </div>
    </section>
  );
}

/**
 * Shared orange conversion band placed right before the footer across inner pages.
 */
export function OrangeCtaStrip({
  headingId = 'sp-orange-cta-heading',
  title = 'Ready to choose your MBA or Postgraduate Diploma track?',
  subtitle = 'Compare curricula, tuition plans across currencies, and get tailored admissions guidance.',
  primaryCta = { label: 'Explore all programmes', to: '/courses' },
  secondaryCta = { label: 'Talk to an advisor', to: '/contact' },
}) {
  return (
    <section className="sp-ip-orange-cta" aria-labelledby={headingId}>
      <div className="sp-ip-container sp-ip-orange-inner">
        <div>
          <h2 id={headingId} className="sp-ip-orange-title">
            {title}
          </h2>
          <p className="sp-ip-orange-sub">{subtitle}</p>
        </div>

        <div className="sp-ip-banner-actions">
          <ActionButton cta={primaryCta} variant="sp-ip-btn--dark" />
          <ActionButton cta={secondaryCta} variant="sp-ip-btn--light" />
        </div>
      </div>
    </section>
  );
}

import { useNavigate } from 'react-router-dom';
import { BRAND, FOOTER_COLUMNS } from '../data/degree';
import BrandLogo from './BrandLogo';

export default function Footer({
  variant = 'navy',
  brand = BRAND,
  columns = FOOTER_COLUMNS,
  onNavigate,
}) {
  const navigate = useNavigate();

  const handleLinkClick = (event, href) => {
    if (!href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) {
      return;
    }
    event.preventDefault();
    if (onNavigate) {
      onNavigate(href);
    } else {
      navigate(href);
    }
  };

  return (
    <footer className={`ls-footer ls-footer--${variant}`}>
      {variant === 'navy' && <div className="ls-footer-glow" aria-hidden="true" />}

      <div className="ls-container ls-footer-inner">
        <div className={variant === 'aurora' ? 'ls-footer-glass' : 'ls-footer-surface'}>
          <div className="ls-footer-grid">
            <div className="ls-footer-brand">
              <div className="ls-footer-logo-badge">
                <BrandLogo
                  tone={
                    variant === 'navy' || variant === 'aurora' || variant === 'stitch'
                      ? 'inverse'
                      : 'brand'
                  }
                  size="lg"
                />
              </div>
              <p className="ls-footer-tagline">{brand.tagline}</p>
            </div>

            {columns.map((col) => (
              <div key={col.heading} className="ls-footer-col">
                <h3 className="ls-footer-heading">{col.heading}</h3>
                <ul className="ls-footer-list">
                  {col.links.map((item) => (
                    <li key={item.label}>
                      <a
                        href={item.href}
                        className="ls-footer-link"
                        onClick={(e) => handleLinkClick(e, item.href)}
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <hr className="ls-footer-divider" />

          <div className="ls-footer-bottom">
            <p className="ls-footer-copy">{brand.copyright}</p>
            <div className="ls-footer-bottom-right">
              <div className="ls-footer-page-links">
                <a
                  href="/courses"
                  className="ls-footer-link"
                  onClick={(e) => handleLinkClick(e, '/courses')}
                >
                  Courses
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href="/faq"
                  className="ls-footer-link"
                  onClick={(e) => handleLinkClick(e, '/faq')}
                >
                  FAQ
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href="/terms"
                  className="ls-footer-link"
                  onClick={(e) => handleLinkClick(e, '/terms')}
                >
                  Terms
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href="/privacy"
                  className="ls-footer-link"
                  onClick={(e) => handleLinkClick(e, '/privacy')}
                >
                  Privacy
                </a>
              </div>
              <button
                type="button"
                className="ls-footer-top-btn"
                aria-label="Back to top"
                title="Back to top"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m18 15-6-6-6 6" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

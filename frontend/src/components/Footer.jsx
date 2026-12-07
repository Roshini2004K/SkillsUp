import { BRAND, FOOTER_COLUMNS } from '../data/degree';
import skillsPathLogo from '../assets/brand/skillspath-logo.png';

export default function Footer({
  variant = 'navy',
  brand = BRAND,
  columns = FOOTER_COLUMNS,
  onNavigate,
}) {
  const handleLinkClick = (event, href) => {
    if (!onNavigate || !href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) {
      return;
    }
    if (href.startsWith('#')) {
      const target = document.getElementById(href.slice(1));
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
    event.preventDefault();
    onNavigate(href);
  };

  return (
    <footer className={`ls-footer ls-footer--${variant}`}>
      {variant === 'navy' && <div className="ls-footer-glow" aria-hidden="true" />}

      <div className="ls-container ls-footer-inner">
        <div className={variant === 'aurora' ? 'ls-footer-glass' : 'ls-footer-surface'}>
          <div className="ls-footer-grid">
            <div className="ls-footer-brand">
              <div className="ls-footer-logo-badge">
                <img src={skillsPathLogo} alt={brand.name} className="ls-footer-logo-img" />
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
            <div className="ls-footer-page-links">
              <a
                href="/degree"
                className="ls-footer-link"
                onClick={(e) => handleLinkClick(e, '/degree')}
              >
                Aurora Light · Degree Validity
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="/program"
                className="ls-footer-link"
                onClick={(e) => handleLinkClick(e, '/program')}
              >
                Pro Light · Program Overview
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

import Footer from '../components/Footer';
import Navbar from '../components/Navbar';

export default function NotFoundPage({ onNavigate, missingPath = '' }) {
  const go = (href) => (event) => {
    if (!onNavigate) return;
    event.preventDefault();
    onNavigate(href);
  };

  return (
    <div className="ls-page ls-page--pro">
      <Navbar currentRoute="/404" onNavigate={onNavigate} />

      <main id="main-content" className="ls-main ls-notfound-main">
        <section className="ls-section ls-notfound-sec" aria-labelledby="notfound-heading">
          <div className="ls-container">
            <div className="ls-card ls-card--pro ls-notfound-card">
              <p className="ls-eyebrow">Error 404</p>
              <h1 id="notfound-heading" className="ls-pro-heading">
                We couldn&apos;t find that page
              </h1>
              <p className="ls-sec-sub">
                {missingPath
                  ? `The address "${missingPath}" does not match a page on SkillsPath University.`
                  : 'The link you followed may have moved or is no longer available.'}
              </p>

              <div className="ls-notfound-actions">
                <a href="/" className="ls-btn ls-btn--gradient" onClick={go('/')}>
                  Back to Home
                </a>
                <a href="/program" className="ls-btn ls-btn--ghost" onClick={go('/program')}>
                  Explore Programs
                </a>
                <a href="/degree" className="ls-btn ls-btn--ghost" onClick={go('/degree')}>
                  Degree Validity
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer variant="navy" onNavigate={onNavigate} />
    </div>
  );
}

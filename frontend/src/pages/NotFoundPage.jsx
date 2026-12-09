import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';

export default function NotFoundPage({ missingPath = '' }) {
  return (
    <div className="ls-page ls-page--pro">
      <Header alwaysSolid />

      <main id="main-content" className="ls-main ls-notfound-main sp-page-main">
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
                <Link to="/" className="ls-btn ls-btn--gradient">
                  Back to Home
                </Link>
                <Link to="/courses" className="ls-btn ls-btn--ghost">
                  Explore Courses
                </Link>
                <Link to="/contact" className="ls-btn ls-btn--ghost">
                  Contact Us
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer variant="navy" />
    </div>
  );
}

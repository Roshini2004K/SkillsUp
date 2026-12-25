import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { PUBLIC_FAQ_CATEGORIES, PUBLIC_FAQ_ITEMS } from '../../data/faq';
import '../../styles/faqAlumniPages.css';

function SearchIcon() {
  return (
    <svg
      className="sp-faq-search-icon"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function ChevronDownIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export default function FaqHelpCenter() {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [openIds, setOpenIds] = useState(() => new Set([PUBLIC_FAQ_ITEMS[0]?.id].filter(Boolean)));

  const cleanQ = query.trim().toLowerCase();

  const categoryCounts = useMemo(() => {
    const counts = { All: PUBLIC_FAQ_ITEMS.length };
    for (const item of PUBLIC_FAQ_ITEMS) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, []);

  const filteredItems = useMemo(() => {
    return PUBLIC_FAQ_ITEMS.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (cleanQ) {
        const haystack = `${item.question} ${item.answer} ${item.category}`.toLowerCase();
        if (!haystack.includes(cleanQ)) return false;
      }
      return true;
    });
  }, [selectedCategory, cleanQ]);

  const toggleItem = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => {
    setOpenIds(new Set(filteredItems.map((i) => i.id)));
  };

  const collapseAll = () => {
    setOpenIds(new Set());
  };

  return (
    <div className="sp-pub-modern" style={{ minHeight: '100vh', background: '#ffffff' }}>
      <Header alwaysSolid />

      <main id="main-content" style={{ paddingTop: '76px' }}>
        <section className="sp-faq-hero" aria-labelledby="faq-hero-title">
          <div className="sp-pub-wrap">
            <span className="sp-faq-eyebrow">SkillsPath Help Centre</span>
            <h1 id="faq-hero-title">
              Answers built around how <span className="sp-serif-accent">SkillsPath</span> works
            </h1>
            <p className="sp-faq-hero-lead">
              Search or browse 10 help categories covering 100% online university programmes across
              all qualification levels and academic disciplines, partner institutions, eligibility,
              applications, fees, payments, admissions, and My Learning access.
            </p>

            <div className="sp-faq-search-box">
              <label htmlFor="faq-search-input" className="sr-only">
                Search frequently asked questions
              </label>
              <SearchIcon />
              <input
                id="faq-search-input"
                type="search"
                className="sp-faq-search-input"
                placeholder="Search qualification levels, eligibility, documents, payments, My Learning..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  type="button"
                  className="sp-faq-search-clear"
                  onClick={() => setQuery('')}
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="sp-faq-body" aria-label="Frequently Asked Questions">
          <div className="sp-pub-wrap">
            <div className="sp-faq-layout">
              <aside className="sp-faq-sidebar" aria-label="FAQ Categories">
                <h2 className="sp-faq-sidebar-title">Categories</h2>
                <div className="sp-faq-cat-list" role="tablist" aria-label="Filter by FAQ category">
                  {PUBLIC_FAQ_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={selectedCategory === cat}
                      className={`sp-faq-cat-btn${selectedCategory === cat ? ' is-active' : ''}`}
                      onClick={() => setSelectedCategory(cat)}
                    >
                      <span>{cat}</span>
                      <span className="sp-faq-cat-count">{categoryCounts[cat] || 0}</span>
                    </button>
                  ))}
                </div>
              </aside>

              <div>
                <div className="sp-faq-toolbar">
                  <div className="sp-faq-status" role="status" aria-live="polite">
                    Showing {filteredItems.length}{' '}
                    {filteredItems.length === 1 ? 'question' : 'questions'}
                    {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
                    {cleanQ ? ` matching "${query.trim()}"` : ''}
                  </div>

                  {filteredItems.length > 0 && (
                    <div className="sp-faq-toolbar-actions">
                      <button type="button" className="sp-faq-mini-btn" onClick={expandAll}>
                        Expand All
                      </button>
                      <button type="button" className="sp-faq-mini-btn" onClick={collapseAll}>
                        Collapse All
                      </button>
                    </div>
                  )}
                </div>

                {filteredItems.length === 0 ? (
                  <div className="sp-alm-card" role="status">
                    <div>
                      <h3>No matching questions found</h3>
                      <p>
                        Try a different search term or reset your category filter to view all help
                        topics.
                      </p>
                    </div>
                    <div className="sp-alm-btn-row">
                      <button
                        type="button"
                        className="sp-alm-btn sp-alm-btn--primary"
                        onClick={() => {
                          setQuery('');
                          setSelectedCategory('All');
                        }}
                      >
                        Reset Filters
                      </button>
                      <Link to="/contact" className="sp-alm-btn sp-alm-btn--outline">
                        Contact Support
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="sp-faq-list">
                    {filteredItems.map((item) => {
                      const isOpen = openIds.has(item.id);
                      const panelId = `faq-panel-${item.id}`;
                      const triggerId = `faq-trigger-${item.id}`;
                      return (
                        <article
                          key={item.id}
                          className={`sp-faq-item${isOpen ? ' is-open' : ''}`}
                        >
                          <button
                            id={triggerId}
                            type="button"
                            className="sp-faq-trigger"
                            aria-expanded={isOpen}
                            aria-controls={panelId}
                            onClick={() => toggleItem(item.id)}
                          >
                            <span className="sp-faq-trigger-main">
                              <span className="sp-faq-item-cat">{item.category}</span>
                              <span className="sp-faq-question">{item.question}</span>
                            </span>
                            <span className="sp-faq-chevron">
                              <ChevronDownIcon />
                            </span>
                          </button>

                          <div
                            id={panelId}
                            role="region"
                            aria-labelledby={triggerId}
                            className="sp-faq-panel"
                          >
                            <div className="sp-faq-panel-inner">
                              <div className="sp-faq-answer-wrap">
                                <p className="sp-faq-answer">{item.answer}</p>
                                {Array.isArray(item.relatedLinks) && item.relatedLinks.length > 0 && (
                                  <div className="sp-faq-related">
                                    <span className="sp-faq-related-label">Related pages:</span>
                                    {item.relatedLinks.map((lnk) => (
                                      <Link
                                        key={lnk.href}
                                        to={lnk.href}
                                        className="sp-faq-related-link"
                                      >
                                        {lnk.label} →
                                      </Link>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}

                <div className="sp-faq-support-band">
                  <div>
                    <h2>Still need guidance on a programme or application?</h2>
                    <p>
                      Reach out to the SkillsPath support team or explore our published programmes
                      and admissions guide directly.
                    </p>
                  </div>
                  <div className="sp-alm-btn-row">
                    <Link to="/contact" className="sp-alm-btn sp-alm-btn--light">
                      Contact Support
                    </Link>
                    <Link to="/program" className="sp-alm-btn sp-alm-btn--ghost-light">
                      Explore Programmes
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer variant="navy" />
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FIELD_META } from '../../data/programs';
import { getFeeListNotice } from '../../data/fees.config';
import { usePlatform } from '../../context/PlatformContext';
import { formatCurrencyAmount } from '../../services/countryCurrencyService';
import { coursesService } from '../../services/domainServices';
import { downloadCourseBrochure } from '../../utils/brochure';
import {
  ArrowRightIcon,
  CheckIcon,
  DownloadIcon,
  GradCapIcon,
  LaptopIcon,
} from './Icons';

const DETAIL_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'curriculum', label: 'Curriculum' },
  { id: 'careers', label: 'Careers' },
];

export default function ProgramDetail({ program, onApply }) {
  const { countryCode } = usePlatform();
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedMode, setSelectedMode] = useState('Online');
  const [brochureDownloaded, setBrochureDownloaded] = useState(false);

  // Reset tab to Overview and ensure study mode is valid whenever another row is selected
  useEffect(() => {
    setActiveTab('overview');
    setBrochureDownloaded(false);
    if (!program?.hybrid) {
      setSelectedMode('Online');
    }
  }, [program?.id, program?.hybrid]);

  if (!program) return null;

  const fieldMeta = FIELD_META[program.field] || FIELD_META.Management;
  const [gradStart, gradEnd] = fieldMeta.gradient;
  const pricing = coursesService.getCoursePriceForCountry(program, countryCode);
  const instalmentBars = Math.min(program.months, 24);
  const badgeLabel = program.tag || program.field;

  const handleDownloadBrochure = () => {
    try {
      downloadCourseBrochure(program, countryCode);
      setBrochureDownloaded(true);
      window.setTimeout(() => setBrochureDownloaded(false), 2600);
    } catch {
      setBrochureDownloaded(false);
    }
  };

  return (
    <aside
      className="pg-detail"
      aria-label={`Details for ${program.title}`}
      style={{
        '--pg-grad-start': gradStart,
        '--pg-grad-end': gradEnd,
      }}
    >
      <div className="pg-detail-scroll">
        <div className="pg-detail-header">
          <span className="pg-detail-badge">{badgeLabel}</span>
          <h2 className="pg-detail-title">{program.title}</h2>
          <div className="pg-detail-uni-pill">Offered by {program.university}</div>
          <p className="pg-detail-tagline">{program.tagline}</p>
        </div>

        <div className="pg-detail-body">
          <div className="pg-seg" role="group" aria-label="Choose learning format">
            <button
              type="button"
              className={`pg-seg-btn${selectedMode === 'Online' ? ' is-active' : ''}`}
              aria-pressed={selectedMode === 'Online'}
              onClick={() => setSelectedMode('Online')}
            >
              <LaptopIcon />
              <span>Online</span>
            </button>

            <span
              className={`pg-seg-wrap${!program.hybrid ? ' is-disabled' : ''}`}
              data-tooltip={!program.hybrid ? 'Hybrid is not available for this program' : undefined}
            >
              <button
                type="button"
                className={`pg-seg-btn${selectedMode === 'Hybrid' && program.hybrid ? ' is-active' : ''}`}
                aria-pressed={selectedMode === 'Hybrid' && program.hybrid}
                disabled={!program.hybrid}
                title={!program.hybrid ? 'Hybrid is not available for this program' : undefined}
                onClick={() => {
                  if (program.hybrid) setSelectedMode('Hybrid');
                }}
              >
                <GradCapIcon />
                <span>Hybrid</span>
              </button>
            </span>
          </div>

          <div className="pg-facts">
            <div className="pg-fact">
              <span className="pg-fact-label">Level</span>
              <span className="pg-fact-val">{program.level}</span>
            </div>
            <div className="pg-fact">
              <span className="pg-fact-label">Duration</span>
              <span className="pg-fact-val">{program.months} months</span>
            </div>
            <div className="pg-fact">
              <span className="pg-fact-label">Field</span>
              <span className="pg-fact-val">{program.field}</span>
            </div>
          </div>

          <div className="pg-emi-card">
            <div className="pg-emi-top">
              <div>
                <div className="pg-emi-kicker">Monthly Instalment (0% EMI)</div>
                <div className="pg-emi-amount">
                  {formatCurrencyAmount(pricing.monthlyEmi, countryCode)} <span>/ month</span>
                </div>
              </div>
              <div className="pg-emi-total">
                <span className="pg-emi-total-label">Total Fee ({pricing.currency})</span>
                <strong>{formatCurrencyAmount(pricing.totalFee, countryCode)}</strong>
              </div>
            </div>
            <div
              className="pg-emi-bars"
              aria-hidden="true"
              style={{ '--pg-bar-count': instalmentBars }}
            >
              {Array.from({ length: instalmentBars }).map((_, idx) => (
                <span key={idx} className="pg-emi-bar" />
              ))}
            </div>
            <p className="pg-emi-caption">
              {program.months} instalments · 0% interest
            </p>
            <p className="pg-emi-caption pg-emi-notice">
              {getFeeListNotice(pricing.currency)}
            </p>
          </div>

          <div className="pg-tabs" role="tablist" aria-label="Program details sections">
            {DETAIL_TABS.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`pg-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`pg-panel-${tab.id}`}
                  className={`pg-tab${isSelected ? ' is-active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            id={`pg-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`pg-tab-${activeTab}`}
            className="pg-tab-panel"
          >
            {activeTab === 'overview' && (
              <div className="pg-overview">
                <div className="pg-detail-block">
                  <h3>Who it&apos;s for</h3>
                  <p>{fieldMeta.whoFor}</p>
                </div>

                <div className="pg-detail-block">
                  <h3>Program highlights</h3>
                  <ul className="pg-highlights">
                    {fieldMeta.highlights.map((item) => (
                      <li key={item}>
                        <span className="sp-icon-box sp-icon-box--2xs pg-check-ic" aria-hidden="true">
                          <CheckIcon />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                    <li>
                      <span className="sp-icon-box sp-icon-box--2xs pg-check-ic" aria-hidden="true">
                        <CheckIcon />
                      </span>
                      <span>
                        {selectedMode === 'Hybrid' && program.hybrid
                          ? 'Hybrid immersion: live online sessions paired with partner-campus weekend residencies'
                          : 'Flexible online format: live weekend classes with recorded access anytime'}
                      </span>
                    </li>
                  </ul>
                </div>
                <div className="pg-elig-card">
                  <span className="sp-icon-box sp-icon-box--sm pg-elig-ic" aria-hidden="true">
                    <GradCapIcon />
                  </span>
                  <div className="pg-detail-block">
                    <h3>Eligibility</h3>
                    <p>{fieldMeta.eligibility}</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'curriculum' && (
              <ol className="pg-curriculum">
                {fieldMeta.learn.map((moduleTitle, idx) => (
                  <li key={moduleTitle} className="pg-curr-item">
                    <span className="pg-curr-num">0{idx + 1}</span>
                    <span className="pg-curr-text">{moduleTitle}</span>
                  </li>
                ))}
              </ol>
            )}

            {activeTab === 'careers' && (
              <div className="pg-careers">
                <div className="pg-detail-block">
                  <h3>Career paths</h3>
                  <div className="pg-career-chips">
                    {fieldMeta.jobs.map((job) => (
                      <span key={job} className="pg-career-chip">
                        {job}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pg-detail-block">
                  <h3>Eligibility</h3>
                  <p>{fieldMeta.eligibility}</p>
                </div>
                <div className="pg-elig-card">
                  <span className="sp-icon-box sp-icon-box--sm pg-elig-ic" aria-hidden="true">
                    <GradCapIcon />
                  </span>
                  <div className="pg-detail-block">
                    <h3>Eligibility</h3>
                    <p>{fieldMeta.eligibility}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="pg-detail-footer">
        <Link
          to={`/courses/${program.slug}`}
          className="pg-btn pg-btn--outline"
        >
          <span>View Details</span>
        </Link>

        <button
          type="button"
          className="pg-btn pg-btn--primary"
          onClick={() => onApply?.(program)}
        >
          <span>Apply Now</span>
          <ArrowRightIcon />
        </button>
      </div>
      <div className="pg-detail-subfooter">
        <button
          type="button"
          className="pg-brochure-text-btn"
          onClick={handleDownloadBrochure}
        >
          {brochureDownloaded ? <CheckIcon /> : <DownloadIcon />}
          <span>{brochureDownloaded ? 'Brochure downloaded' : 'Download sample brochure'}</span>
        </button>
      </div>
    </aside>
  );
}

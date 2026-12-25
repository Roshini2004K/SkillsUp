import { useState } from 'react';
import { Compass, Eye } from 'lucide-react';
import '../styles/missionVisionVenn.css';

const ITEMS = {
  mission: {
    key: 'mission',
    title: 'Our Mission',
    icon: Compass,
    description:
      'To make 100% online higher-education programmes transparent, easy to compare, and straightforward to apply for—so learners can choose qualifications aligned with their academic background and career ambitions.',
  },
  vision: {
    key: 'vision',
    title: 'Our Vision',
    icon: Eye,
    description:
      'To widen access to credible, structured online university learning by giving learners dependable programme information, clear admission pathways, and a focused digital learning experience.',
  },
};

export default function MissionVisionVenn() {
  const [activeKey, setActiveKey] = useState('mission');
  const activeItem = ITEMS[activeKey];
  const ActiveIcon = activeItem.icon;

  return (
    <div className="mv-wrap">
      <div className="mv-venn" role="group" aria-label="Mission and Vision selector">
        <button
          type="button"
          className={`mv-circle mv-circle--mission${activeKey === 'mission' ? ' is-active' : ''}`}
          aria-pressed={activeKey === 'mission'}
          onClick={() => setActiveKey('mission')}
        >
          <span className="mv-circle-icon" aria-hidden="true">
            <Compass size={22} />
          </span>
          <span className="mv-circle-title">Our Mission</span>
          <span className="mv-circle-hint">
            {activeKey === 'mission' ? 'Selected' : 'Select'}
          </span>
        </button>

        <div className="mv-shared-hub" aria-hidden="true">
          <span className="mv-shared-label">Shared Purpose</span>
          <span className="mv-shared-sub">Clarity &amp; Learner Access</span>
        </div>

        <button
          type="button"
          className={`mv-circle mv-circle--vision${activeKey === 'vision' ? ' is-active' : ''}`}
          aria-pressed={activeKey === 'vision'}
          onClick={() => setActiveKey('vision')}
        >
          <span className="mv-circle-icon" aria-hidden="true">
            <Eye size={22} />
          </span>
          <span className="mv-circle-title">Our Vision</span>
          <span className="mv-circle-hint">
            {activeKey === 'vision' ? 'Selected' : 'Select'}
          </span>
        </button>
      </div>

      <div
        className={`mv-detail-card mv-detail-card--${activeItem.key}`}
        aria-live="polite"
      >
        <div key={activeItem.key} className="mv-detail-inner">
          <div className="mv-detail-head">
            <span
              className={`mv-detail-badge mv-detail-badge--${activeItem.key}`}
              aria-hidden="true"
            >
              <ActiveIcon size={18} />
            </span>
            <h3 className="mv-detail-title">{activeItem.title}</h3>
          </div>
          <p className="mv-detail-text">{activeItem.description}</p>
          <p className="mv-detail-shared">
            <strong>Shared Purpose:</strong> Transparent programme comparison and structured
            admission pathways work together so every learner can transition confidently into
            online higher education.
          </p>
        </div>
      </div>
    </div>
  );
}

import slide3 from '../../assets/hero/slide-3.png';
import { ABOUT_CONTENT } from '../../data/about';
import { ADVANTAGE_FEATURES } from '../../data/advantageFeatures';

const EXPERIENCE_ITEMS = [
  {
    title: 'Programme Learning Resources',
    description:
      'Access structured course outlines, reading guides, and digital study materials for your enrolled programme.',
    tone: 'primary',
    icon: 'book',
  },
  {
    title: 'Online Sessions (Where Available)',
    description:
      'Join scheduled online sessions or access recorded lectures according to your programme’s delivery arrangement.',
    tone: 'primary',
    icon: 'voice',
  },
  {
    title: 'Semester-Wise Learning',
    description:
      'Follow a structured semester or module progression from core foundations through specialist subjects.',
    tone: 'coral',
    icon: 'forum',
  },
  {
    title: 'Assessments and Academic Activities',
    description:
      'Complete assignments, case studies, and evaluations structured by your partner university.',
    tone: 'orange',
    icon: 'build',
  },
  {
    title: 'Learning Progress Tracking',
    description:
      'Track your admission status, confirmed enrolments, and programme milestones in your SkillsPath dashboard.',
    tone: 'primary',
    icon: 'book',
  },
  {
    title: 'Learner & Admission Support',
    description:
      'Receive guidance on programme selection, application documents, and portal onboarding.',
    tone: 'success',
    icon: 'support',
  },
];

function ExperienceIcon({ name }) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.85',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };

  switch (name) {
    case 'book':
      return (
        <svg {...props}>
          <path d="M12 7c-2-1.4-4.6-1.9-7.5-1.6-.6 0-1 .5-1 1.1v11.3c0 .6.5 1.1 1.1 1 2.8-.2 5.3.3 7.4 1.7V7z" />
          <path d="M12 7c2-1.4 4.6-1.9 7.5-1.6.6 0 1 .5 1 1.1v11.3c0 .6-.5 1.1-1.1 1-2.8-.2-5.3.3-7.4 1.7V7z" />
        </svg>
      );
    case 'voice':
      return (
        <svg {...props}>
          <circle cx="9.5" cy="7.5" r="3" />
          <path d="M4 19.5c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
          <path d="M17.5 8.5a4.5 4.5 0 0 1 0 6M20 6a8 8 0 0 1 0 11" />
        </svg>
      );
    case 'forum':
      return (
        <svg {...props}>
          <path d="M4 18.5 5.2 15A7.5 7.5 0 1 1 12 19a8.7 8.7 0 0 1-3.3-.6L4 18.5Z" />
          <path d="M9 11h6M9 14h4" />
        </svg>
      );
    case 'build':
      return (
        <svg {...props}>
          <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4l-5.3 5.3a1.5 1.5 0 0 0 2.1 2.1l5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.1-2.1 2.3-2.3Z" />
        </svg>
      );
    case 'support':
    default:
      return (
        <svg {...props}>
          <path d="M12 3 5 6v5.5c0 4.6 3 8.4 7 9.5 4-1.1 7-4.9 7-9.5V6l-7-3Z" />
          <path d="m9.2 12.2 2 2 3.8-4" />
        </svg>
      );
  }
}

export default function LearningExperience() {
  return (
    <section
      id="learning-experience"
      className="sh-exp"
      aria-labelledby="sh-exp-title"
    >
      <div className="sh-container">
        <div className="sh-exp__grid">
          <div className="sh-exp__copy">
            <div className="sh-exp__head">
              <h2 id="sh-exp-title" className="sh-sec-title">
                What Your <span className="sh-title-accent">Learning Experience</span> Includes
              </h2>
              <p className="sh-sec-lead">
                From organised study materials to progress tracking and learner support, every stage of your online learning is structured clearly.
              </p>
            </div>

            <div className="sh-exp__cards">
              {EXPERIENCE_ITEMS.map((item) => (
                <article
                  key={item.title}
                  className={`sh-exp__card is-tone-${item.tone}${item.wide ? ' is-wide' : ''}`}
                >
                  <span className="sh-exp__icon" aria-hidden="true">
                    <ExperienceIcon name={item.icon} />
                  </span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="sh-exp__media">
            <img
              src={slide3}
              alt="Postgraduate learners collaborating during a seminar project"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

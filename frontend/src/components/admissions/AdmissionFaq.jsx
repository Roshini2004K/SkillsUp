import { useState } from 'react';
import { ADMISSION_FAQS } from '../../data/admissionsPageData';
import { AdmissionIcon } from './AdmissionIcons';

const BG_QUESTION_MARKS = [
  { id: 'qm-1', className: 'sh-adm-faq-qm sh-adm-faq-qm--1' },
  { id: 'qm-2', className: 'sh-adm-faq-qm sh-adm-faq-qm--2' },
  { id: 'qm-3', className: 'sh-adm-faq-qm sh-adm-faq-qm--3' },
  { id: 'qm-4', className: 'sh-adm-faq-qm sh-adm-faq-qm--4' },
  { id: 'qm-5', className: 'sh-adm-faq-qm sh-adm-faq-qm--5' },
  { id: 'qm-6', className: 'sh-adm-faq-qm sh-adm-faq-qm--6' },
];

export default function AdmissionFaq() {
  const [openIndex, setOpenIndex] = useState(0);

  const toggleFaq = (idx) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section
      id="faq-section"
      className="sh-adm-faq-section"
      aria-labelledby="faq-section-heading"
    >
      <div className="sh-adm-faq-bg" aria-hidden="true">
        <span className="sh-adm-faq-glow sh-adm-faq-glow--lavender" />
        <span className="sh-adm-faq-glow sh-adm-faq-glow--peach" />
        <span className="sh-adm-faq-glow sh-adm-faq-glow--teal" />

        {BG_QUESTION_MARKS.map((qm) => (
          <span key={qm.id} className={qm.className}>
            ?
          </span>
        ))}
      </div>

      <div className="sh-adm-faq-container">
        <div className="sh-adm-faq-layout">
          <div className="sh-adm-faq-left">
            <span className="sh-adm-pill sh-adm-faq-pill">Frequently Asked Questions</span>
            <h2 id="faq-section-heading" className="sh-adm-faq-title">
              Admission Questions? We Have Answers.
            </h2>
            <p className="sh-adm-faq-intro">
              Find clear answers about eligibility, required documents, fee schedules, and the
              SkillsPath admission review process.
            </p>

            <div className="sh-adm-faq-help-card">
              <h3 className="sh-adm-faq-help-card__title">Still have a question?</h3>
              <p className="sh-adm-faq-help-card__desc">
                Send our admissions team a quick message and we&apos;ll help you choose the right
                programme and next step.
              </p>
              <a href="#enquiry-form" className="sh-adm-faq-enquiry-btn">
                <span className="sh-adm-faq-enquiry-btn__shine" aria-hidden="true" />
                <span className="sh-adm-faq-enquiry-btn__label">Send an enquiry</span>
                <span className="sh-adm-faq-enquiry-btn__arrow" aria-hidden="true">
                  <AdmissionIcon name="arrow_forward" />
                </span>
              </a>
            </div>
          </div>

          <div className="sh-adm-faq-list">
            {ADMISSION_FAQS.map((item, idx) => {
              const isOpen = openIndex === idx;
              const panelId = `adm-faq-${idx}`;
              const btnId = `adm-faq-btn-${idx}`;
              return (
                <div
                  key={item.q}
                  className={`sh-adm-faq-item${isOpen ? ' is-open' : ''}`}
                >
                  <button
                    id={btnId}
                    type="button"
                    className="sh-adm-faq-btn"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleFaq(idx)}
                  >
                    <span className="sh-adm-faq-q">{item.q}</span>
                    <span
                      className={`sh-adm-faq-plus${isOpen ? ' is-open' : ''}`}
                      aria-hidden="true"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </span>
                  </button>
                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={btnId}
                      className="sh-adm-faq-ans"
                    >
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

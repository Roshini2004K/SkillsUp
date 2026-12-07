import { SAMPLE_CERTIFICATE } from '../data/degree';

function CheckSvg() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 8.2l3 3 6-6.2" />
    </svg>
  );
}

function GradCapSvg() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 9.5L12 5l9.5 4.5L12 14 2.5 9.5z" />
      <path d="M6.5 11.7v4.4c0 1.4 2.5 2.7 5.5 2.7s5.5-1.3 5.5-2.7v-4.4" />
      <path d="M21 10v5.2" />
    </svg>
  );
}

export default function CertificateCard({ certificate = SAMPLE_CERTIFICATE }) {
  return (
    <div className="ls-cert-stage">
      <div className="ls-cert-float">
        <span className="ls-verified-chip">
          <CheckSvg />
          <span>{certificate.verifiedLabel}</span>
        </span>

        <div className="ls-conic-frame ls-conic-frame--cert">
          <article className="ls-cert-paper" aria-label="Sample degree certificate preview">
            <div className="ls-cert-shine" aria-hidden="true" />
            <div className="ls-cert-inner-rule" aria-hidden="true" />

            <p className="ls-cert-uni">{certificate.university}</p>
            <h2 className="ls-cert-degree">{certificate.degreeTitle}</h2>
            <p className="ls-cert-statement">{certificate.statement}</p>

            <div className="ls-cert-seal-wrap" aria-hidden="true">
              <span className="ls-cert-seal-ring" />
              <span className="ls-cert-seal">
                <GradCapSvg />
              </span>
            </div>

            <p className="ls-cert-meta">{certificate.footerNote}</p>
          </article>
        </div>
      </div>
    </div>
  );
}

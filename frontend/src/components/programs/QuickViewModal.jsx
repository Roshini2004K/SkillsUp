import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible QuickViewModal with focus trapping, Escape/backdrop close,
 * and full programme details (eligibility, required documents, fees, seats).
 */
export default function QuickViewModal({
  programme,
  formattedAnnualFee,
  formattedTotalFee,
  isCompared,
  onClose,
  onCompare,
}) {
  const modalRef = useRef(null);
  const closeBtnRef = useRef(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [programme?.id]);

  useEffect(() => {
    if (!programme) return undefined;

    const previousFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus close button when modal opens
    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 0);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = Array.from(
          modalRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previousFocus && typeof previousFocus.focus === 'function') {
        previousFocus.focus();
      }
    };
  }, [programme, onClose]);

  if (!programme) return null;

  const showBannerImage = Boolean(programme.banner_image_url) && !imgFailed;
  const applyUrl = `/apply?course=${encodeURIComponent(programme.slug)}`;
  const seatsLabel =
    programme.seats_available === 0
      ? 'Waitlist (0 seats left)'
      : `${programme.seats_available} of ${programme.seats_total} seats available`;

  return (
    <div
      className="fp-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="fp-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fp-modal-title"
      >
        <div className="fp-modal__banner">
          {showBannerImage && (
            <img
              src={programme.banner_image_url}
              alt={`${programme.title} banner`}
              width={680}
              height={200}
              className="fp-modal__banner-img"
              onError={() => setImgFailed(true)}
            />
          )}
          <div className="fp-modal__banner-overlay" aria-hidden="true" />

          <button
            ref={closeBtnRef}
            type="button"
            className="fp-modal__close"
            aria-label="Close quick view"
            onClick={onClose}
          >
            <X size={20} strokeWidth={2.2} aria-hidden="true" />
          </button>

          <div className="fp-modal__banner-copy">
            <span className="fp-modal__badge">{programme.category}</span>
            <h3 id="fp-modal-title" className="fp-modal__title">
              {programme.title}
            </h3>
            <p className="fp-modal__uni">
              {programme.university} · {programme.level}
            </p>
          </div>
        </div>

        <div className="fp-modal__content">
          <p className="fp-modal__desc">{programme.description}</p>

          <div className="fp-modal__stats">
            <div className="fp-modal__stat">
              <span className="fp-modal__stat-label">Intake Date</span>
              <span className="fp-modal__stat-value">{programme.intake_date}</span>
            </div>
            <div className="fp-modal__stat">
              <span className="fp-modal__stat-label">Learning Mode</span>
              <span className="fp-modal__stat-value">
                {programme.mode} · {programme.duration_months} months
              </span>
            </div>
            <div className="fp-modal__stat">
              <span className="fp-modal__stat-label">Fees Breakdown</span>
              <span className="fp-modal__stat-value">
                {formattedAnnualFee}/yr (Total: {formattedTotalFee})
              </span>
            </div>
            <div className="fp-modal__stat">
              <span className="fp-modal__stat-label">Seat Availability</span>
              <span className="fp-modal__stat-value">{seatsLabel}</span>
            </div>
          </div>

          <div className="fp-modal__block">
            <h4>Eligibility Criteria</h4>
            <p>{programme.full_eligibility || programme.eligibility}</p>
          </div>

          <div className="fp-modal__block">
            <h4>Required Documents</h4>
            <ul className="fp-modal__docs">
              {programme.required_documents.map((doc) => (
                <li key={doc}>{doc}</li>
              ))}
            </ul>
          </div>

          <div className="fp-modal__actions">
            <Link to={applyUrl} className="fp-btn fp-btn--primary" onClick={onClose}>
              Apply now <span aria-hidden="true">→</span>
            </Link>
            <button
              type="button"
              className="fp-btn fp-btn--outline"
              onClick={() => onCompare(programme.id)}
            >
              {isCompared ? 'Added to compare' : 'Compare'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, Heart } from 'lucide-react';
import { navigateFromCardClick } from '../../utils/cardNavigation';
import SeatRing from './SeatRing';

/**
 * ProgrammeCard ("banner with seat ring") displaying mandatory programme details,
 * animated hover states, favourite toggle, and quick-view trigger.
 */
export default function ProgrammeCard({
  programme,
  formattedFee,
  onToggleSave,
  onQuickView,
}) {
  const navigate = useNavigate();
  const [imgFailed, setImgFailed] = useState(false);
  const showBannerImage = Boolean(programme.banner_image_url) && !imgFailed;
  const courseUrl = `/courses/${programme.slug}`;
  const applyUrl = `/apply?course=${encodeURIComponent(programme.slug)}`;

  return (
    <article
      className="fp-card"
      style={{ cursor: 'pointer' }}
      onClick={(e) => navigateFromCardClick(e, navigate, courseUrl)}
    >
      <div className="fp-card__banner-wrap">
        <div className="fp-card__banner">
          {showBannerImage && (
            <img
              src={programme.banner_image_url}
              alt={`${programme.title} banner`}
              width={640}
              height={210}
              loading="lazy"
              className="fp-card__banner-img"
              onError={() => setImgFailed(true)}
            />
          )}
          <div className="fp-card__banner-overlay" aria-hidden="true" />

          <span className="fp-card__category">{programme.category}</span>

          <button
            type="button"
            className={`fp-card__fav${programme.is_saved ? ' is-saved' : ''}`}
            aria-label={
              programme.is_saved
                ? `Remove ${programme.title} from favourites`
                : `Save ${programme.title} to favourites`
            }
            aria-pressed={programme.is_saved}
            onClick={() => onToggleSave(programme.slug)}
          >
            <Heart
              size={18}
              strokeWidth={2.1}
              fill={programme.is_saved ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            className="fp-card__quick-view"
            aria-label={`Quick view ${programme.title}`}
            onClick={(e) => onQuickView(programme, e.currentTarget)}
          >
            <Eye size={16} strokeWidth={2.2} aria-hidden="true" />
            <span className="fp-card__quick-view-label">Quick view</span>
          </button>
        </div>

        <SeatRing
          seatsTotal={programme.seats_total}
          seatsAvailable={programme.seats_available}
        />
      </div>

      <div className="fp-card__body">
        <p className="fp-card__uni">{programme.university}</p>

        <h3 className="fp-card__title">
          <Link to={courseUrl} className="fp-card__title-link">
            {programme.title}
          </Link>
        </h3>

        <div className="fp-card__chips">
          <span className="fp-chip">{programme.duration_months} months</span>
          <span className="fp-chip">{programme.intake_date}</span>
          <span className="fp-chip">{programme.eligibility}</span>
          <span className="fp-chip">{programme.mode}</span>
        </div>

        <div className="fp-card__divider" aria-hidden="true" />

        <div className="fp-card__footer">
          <div>
            <span className="fp-card__fee-label">FEES</span>
            <span className="fp-card__fee-value">{formattedFee}</span>
            <span className="fp-card__fee-period">/yr</span>
          </div>

          <Link to={applyUrl} className="fp-card__apply">
            <span>Apply</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

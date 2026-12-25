/**
 * Circular conic-gradient seat availability indicator overlapping the card banner.
 */
export default function SeatRing({ seatsTotal = 60, seatsAvailable = 0 }) {
  const total = Math.max(1, Number(seatsTotal) || 60);
  const available = Math.max(0, Math.min(total, Number(seatsAvailable) || 0));
  const filledRatio = Math.min(1, Math.max(0, (total - available) / total));
  const fillDeg = Math.round(filledRatio * 360);

  const isWaitlist = available === 0;
  const isUrgent = available > 0 && available <= 10;

  const ringStyle = isWaitlist
    ? { background: '#D1D5DB' }
    : {
        background: `conic-gradient(var(--fp-orange) 0deg ${fillDeg}deg, #EEE9F5 ${fillDeg}deg 360deg)`,
      };

  return (
    <div
      className={`fp-seat-ring${isUrgent ? ' is-urgent' : ''}${isWaitlist ? ' is-waitlist' : ''}`}
      style={ringStyle}
      aria-label={
        isWaitlist
          ? 'Waitlist — 0 seats available'
          : `${available} of ${total} seats left`
      }
    >
      <div className="fp-seat-ring__inner">
        {isWaitlist ? (
          <span className="fp-seat-ring__waitlist">Waitlist</span>
        ) : (
          <>
            <span className="fp-seat-ring__count">{available}</span>
            <span className="fp-seat-ring__label">SEATS</span>
          </>
        )}
      </div>
    </div>
  );
}

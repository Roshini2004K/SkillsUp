import { useState } from 'react';

const PALETTES = {
  violet: { bg1: '#E5E1FF', bg2: '#C7C2FA', accent: '#4B3BFF', figure: '#2B2466', coat: '#1B1745' },
  blue: { bg1: '#DDECFD', bg2: '#B8D5FB', accent: '#2B7BF0', figure: '#1E3A6D', coat: '#122449' },
  navy: { bg1: '#EAE5D8', bg2: '#D7CEBA', accent: '#0A1A4A', figure: '#1A2B5A', coat: '#0A1A4A' },
};

/**
 * Renders a real alumni portrait when `src` is provided and loads cleanly.
 * Falls back to a neutral illustrated portrait placeholder when `src` is missing or fails.
 */
export default function AlumniPhoto({
  src,
  alt,
  initials = 'LU',
  tone = 'violet',
  objectPosition = 'center 12%',
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;
  const palette = PALETTES[tone] || PALETTES.violet;

  if (showImage) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className="ls-alumni-img"
        style={{ objectPosition }}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <div
      className="ls-alumni-placeholder"
      role="img"
      aria-label={alt}
      style={{
        '--ph-bg1': palette.bg1,
        '--ph-bg2': palette.bg2,
      }}
    >
      <svg viewBox="0 0 360 280" fill="none" className="ls-alumni-svg" aria-hidden="true">
        <defs>
          <linearGradient id={`ph-grad-${tone}-${initials}`} x1="0" y1="0" x2="360" y2="280" gradientUnits="userSpaceOnUse">
            <stop stopColor={palette.bg1} />
            <stop offset="1" stopColor={palette.bg2} />
          </linearGradient>
        </defs>
        <rect width="360" height="280" fill={`url(#ph-grad-${tone}-${initials})`} />
        <circle cx="290" cy="54" r="68" fill={palette.accent} opacity="0.12" />
        <circle cx="64" cy="210" r="82" fill="#FFFFFF" opacity="0.34" />
        {/* Architectural arch */}
        <path
          d="M96 280V146C96 99.6 133.6 62 180 62C226.4 62 264 99.6 264 146V280"
          fill="#FFFFFF"
          opacity="0.45"
        />
        {/* Illustrated portrait silhouette */}
        <circle cx="180" cy="118" r="38" fill={palette.figure} opacity="0.88" />
        <path
          d="M114 280C118 214 146 180 180 180C214 180 242 214 246 280H114Z"
          fill={palette.coat}
          opacity="0.9"
        />
        {/* Gold lapel accent */}
        <path
          d="M165 184L180 210L195 184"
          stroke="#FFC24B"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Monogram watermark */}
        <text
          x="312"
          y="46"
          textAnchor="end"
          fill={palette.figure}
          opacity="0.35"
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontSize="14"
          fontWeight="700"
          letterSpacing="2"
        >
          {initials}
        </text>
      </svg>
    </div>
  );
}

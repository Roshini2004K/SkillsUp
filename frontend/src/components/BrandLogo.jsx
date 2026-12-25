/**
 * SkillsPath brand mark: classical portico icon + bold "SkillsPath" wordmark
 * in our brand color (#420093), without the subtitle line.
 */
export default function BrandLogo({ tone = 'brand', size = 'md' }) {
  return (
    <span className={`sp-brand-logo sp-brand-logo--${tone} sp-brand-logo--${size}`}>
      <svg
        className="sp-brand-logo__ic"
        viewBox="0 0 24 24"
        fill="none"
        shapeRendering="geometricPrecision"
        aria-hidden="true"
      >
        <path
          d="M3.2 10L12 4.6L20.8 10H3.2Z"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinejoin="round"
        />
        <path
          d="M6.8 13V17.4M10.27 13V17.4M13.73 13V17.4M17.2 13V17.4"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
        />
        <path
          d="M3.6 20.4H20.4"
          stroke="currentColor"
          strokeWidth="1.95"
          strokeLinecap="round"
        />
      </svg>
      <span className="sp-brand-logo__text">SkillsPath</span>
    </span>
  );
}

const baseSvgProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '1.8',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true',
};

export function FieldIcon({ name, className = '' }) {
  switch (name) {
    case 'management':
      return (
        <svg {...baseSvgProps} className={className}>
          <path d="M4 20h16" />
          <rect x="5.5" y="12" width="3" height="8" rx="1" />
          <rect x="10.5" y="8" width="3" height="12" rx="1" />
          <rect x="15.5" y="4" width="3" height="16" rx="1" />
        </svg>
      );
    case 'finance':
      return (
        <svg {...baseSvgProps} className={className}>
          <path d="M3 17l6-6 4 4 7-8" />
          <path d="M15 7h5v5" />
          <path d="M3 20h18" />
        </svg>
      );
    case 'analytics':
      return (
        <svg {...baseSvgProps} className={className}>
          <rect x="6" y="6" width="12" height="12" rx="2.5" />
          <rect x="9.5" y="9.5" width="5" height="5" rx="1" />
          <path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" />
        </svg>
      );
    case 'marketing':
      return (
        <svg {...baseSvgProps} className={className}>
          <path d="M4 11v2a2 2 0 0 0 2 2h2l7.5 3.5a1 1 0 0 0 1.5-.9V6.4a1 1 0 0 0-1.5-.9L8 9H6a2 2 0 0 0-2 2z" />
          <path d="M8 15l1.2 4.2a1 1 0 0 0 1 .8h1.2" />
          <path d="M19.5 9.5a3.5 3.5 0 0 1 0 5" />
        </svg>
      );
    case 'design':
      return (
        <svg {...baseSvgProps} className={className}>
          <path d="M12 19l7-7 3 3-7 7-3-3z" />
          <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
          <path d="M2 2l7.586 7.586" />
          <circle cx="11" cy="11" r="2" />
        </svg>
      );
    case 'engineering':
      return (
        <svg {...baseSvgProps} className={className}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
    case 'healthcare':
      return (
        <svg {...baseSvgProps} className={className}>
          <path d="M12 21s-7-4.35-9.33-8.5C.8 9.2 2.7 5 6.5 5c2.1 0 3.7 1.1 4.5 2.4C11.8 6.1 13.4 5 15.5 5c3.8 0 5.7 4.2 3.83 7.5C19 16.65 12 21 12 21z" />
          <path d="M9 12h6M12 9v6" />
        </svg>
      );
    case 'law':
      return (
        <svg {...baseSvgProps} className={className}>
          <path d="M12 3v18" />
          <path d="M5 7h14" />
          <path d="M5 7l-2.5 5.5a2.5 2.5 0 0 0 5 0L5 7z" />
          <path d="M19 7l-2.5 5.5a2.5 2.5 0 0 0 5 0L19 7z" />
          <path d="M8 21h8" />
        </svg>
      );
    case 'technology':
    default:
      return (
        <svg {...baseSvgProps} className={className}>
          <path d="M7.5 18.5h9.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.2 9.4 3.8 3.8 0 0 0 7.5 18.5z" />
        </svg>
      );
  }
}

export function SearchIcon({ className = '' }) {
  return (
    <svg {...baseSvgProps} className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.6-3.6" />
    </svg>
  );
}

export function CloseIcon({ className = '' }) {
  return (
    <svg {...baseSvgProps} className={className}>
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}

export function LaptopIcon({ className = '' }) {
  return (
    <svg {...baseSvgProps} className={className}>
      <rect x="4" y="5" width="16" height="11" rx="2" />
      <path d="M2 19h20" />
    </svg>
  );
}

export function GradCapIcon({ className = '' }) {
  return (
    <svg {...baseSvgProps} className={className}>
      <path d="M2.5 9.5L12 5l9.5 4.5L12 14 2.5 9.5z" />
      <path d="M6.5 11.5v4.5c0 1.4 2.5 2.8 5.5 2.8s5.5-1.4 5.5-2.8v-4.5" />
      <path d="M21 10v5" />
    </svg>
  );
}

export function ChevronDownIcon({ className = '' }) {
  return (
    <svg {...baseSvgProps} className={className}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function ChevronRightIcon({ className = '' }) {
  return (
    <svg {...baseSvgProps} className={className}>
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

export function EmiCardIcon({ className = '' }) {
  return (
    <svg {...baseSvgProps} className={className}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="2.5" />
      <path d="M2.5 10h19" />
      <path d="M7 14.5h4" />
    </svg>
  );
}

export function FormatSwitchIcon({ className = '' }) {
  return (
    <svg {...baseSvgProps} className={className}>
      <rect x="3" y="4.5" width="13" height="9.5" rx="2" />
      <path d="M7 17h5" />
      <rect x="15" y="10.5" width="6" height="9.5" rx="1.5" />
    </svg>
  );
}

export function MentorIcon({ className = '' }) {
  return (
    <svg {...baseSvgProps} className={className}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
      <circle cx="16.8" cy="9.2" r="2.4" />
      <path d="M16.5 14a4.3 4.3 0 0 1 4 4.5" />
    </svg>
  );
}

export function DownloadIcon({ className = '' }) {
  return (
    <svg {...baseSvgProps} className={className}>
      <path d="M12 4v11" />
      <path d="M7.5 11.5L12 16l4.5-4.5" />
      <path d="M4 19.5h16" />
    </svg>
  );
}

export function ArrowRightIcon({ className = '' }) {
  return (
    <svg {...baseSvgProps} className={className}>
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </svg>
  );
}

export function CheckIcon({ className = '' }) {
  return (
    <svg {...baseSvgProps} className={className}>
      <path d="M5 12.5l4.2 4.2L19 7" />
    </svg>
  );
}

export function EmptyFilterIcon({ className = '' }) {
  return (
    <svg {...baseSvgProps} className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.6-3.6" />
      <path d="M8.5 11h5" />
    </svg>
  );
}

export function HeartIcon({ className = '', filled = false }) {
  return (
    <svg
      {...baseSvgProps}
      fill={filled ? 'currentColor' : 'none'}
      className={className}
    >
      <path d="M12 20.5s-7-4.35-9-9.1C1.7 8.3 3.5 5 6.8 5c1.9 0 3.6 1 5.2 2.9C13.6 6 15.3 5 17.2 5c3.3 0 5.1 3.3 3.8 6.4-2 4.75-9 9.1-9 9.1z" />
    </svg>
  );
}

export function CompareIcon({ className = '' }) {
  return (
    <svg {...baseSvgProps} className={className}>
      <path d="M16 3h5v5" />
      <path d="M4 20L21 3" />
      <path d="M21 16v5h-5" />
      <path d="M15 15l6 6" />
      <path d="M4 4l5 5" />
    </svg>
  );
}

export function ShareIcon({ className = '' }) {
  return (
    <svg {...baseSvgProps} className={className}>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="M8.7 13.4l6.6 3.9M15.3 6.7l-6.6 3.9" />
    </svg>
  );
}

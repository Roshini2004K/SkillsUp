const ICON_PROPS = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: '1.9',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true',
};

export function AdmissionIcon({ name, className = '' }) {
  const props = className ? { ...ICON_PROPS, className } : ICON_PROPS;

  switch (name) {
    case 'arrow_forward':
      return (
        <svg {...props}>
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </svg>
      );
    case 'explore':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <polygon points="15.5 8.5 13.7 13.7 8.5 15.5 10.3 10.3 15.5 8.5" />
        </svg>
      );
    case 'edit_document':
      return (
        <svg {...props}>
          <path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5L14 3.5z" />
          <path d="M14 3.5v5h5" />
          <path d="M9 13h6M9 16.5h4" />
        </svg>
      );
    case 'verified_user':
      return (
        <svg {...props}>
          <path d="M12 3l7 3v5c0 4.5-3 8.4-7 10-4-1.6-7-5.5-7-10V6l7-3z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'fact_check':
      return (
        <svg {...props}>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
          <path d="M7.5 9.5h4M7.5 13.5h4M14 11.5l1.5 1.5 3-3" />
        </svg>
      );
    case 'mark_email_read':
      return (
        <svg {...props}>
          <path d="M21 11.5V6.5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h7" />
          <path d="m3.5 7 8.5 5.5L20.5 7" />
          <path d="m15.5 17.5 2 2 4-4" />
        </svg>
      );
    case 'payments':
      return (
        <svg {...props}>
          <rect x="3" y="6" width="18" height="12" rx="2" />
          <circle cx="12" cy="12" r="2.5" />
          <path d="M6.5 12h.01M17.5 12h.01" />
        </svg>
      );
    case 'how_to_reg':
      return (
        <svg {...props}>
          <circle cx="9.5" cy="8" r="3.5" />
          <path d="M3.5 19c0-3 2.7-5 6-5 1.2 0 2.3.3 3.2.8" />
          <path d="m14.5 17.5 2 2 4-4" />
        </svg>
      );
    case 'school':
      return (
        <svg {...props}>
          <path d="M2.5 9.5 12 5l9.5 4.5L12 14 2.5 9.5z" />
          <path d="M6.5 11.7v4.6c0 1.5 2.5 2.9 5.5 2.9s5.5-1.4 5.5-2.9v-4.6" />
          <path d="M20.5 10v5" />
        </svg>
      );
    case 'work':
      return (
        <svg {...props}>
          <rect x="3" y="7" width="18" height="13" rx="2.2" />
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <path d="M3 12.5h18" />
          <path d="M10.5 12.5v1.5h3v-1.5" />
        </svg>
      );
    case 'description':
      return (
        <svg {...props}>
          <path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5L14 3.5z" />
          <path d="M14 3.5v5h5" />
          <path d="M8.5 13h7M8.5 16.5h7" />
        </svg>
      );
    case 'info':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </svg>
      );
    case 'badge':
      return (
        <svg {...props}>
          <rect x="3.5" y="5" width="17" height="14" rx="2" />
          <circle cx="9" cy="11" r="2" />
          <path d="M6.5 15.5c.6-1.2 1.6-1.8 2.5-1.8s1.9.6 2.5 1.8" />
          <path d="M14 10h4M14 14h4" />
        </svg>
      );
    case 'portrait':
      return (
        <svg {...props}>
          <rect x="4" y="3.5" width="16" height="17" rx="2" />
          <circle cx="12" cy="10" r="2.5" />
          <path d="M7.5 17.5c1-2.2 2.6-3.2 4.5-3.2s3.5 1 4.5 3.2" />
        </svg>
      );
    case 'workspace_premium':
      return (
        <svg {...props}>
          <circle cx="12" cy="9" r="5" />
          <path d="M9 13.2 8 20l4-2 4 2-1-6.8" />
        </svg>
      );
    case 'receipt_long':
      return (
        <svg {...props}>
          <path d="M6 3.5h12v17l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5v-17z" />
          <path d="M9 8.5h6M9 12h6M9 15.5h4" />
        </svg>
      );
    case 'folder_open':
      return (
        <svg {...props}>
          <path d="M3.5 7.5a2 2 0 0 1 2-2H10l2 2h6.5a2 2 0 0 1 2 2v1H3.5v-3z" />
          <path d="M3.5 10.5h17l-1.4 7a2 2 0 0 1-2 1.5H6.9a2 2 0 0 1-2-1.5l-1.4-7z" />
        </svg>
      );
    case 'send':
      return (
        <svg {...props}>
          <path d="m21 3-9.5 9.5" />
          <path d="M21 3 14 21l-3.5-7.5L3 10 21 3z" />
        </svg>
      );
    case 'check_circle':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" />
          <path d="m8.8 12.2 2.2 2.2 4.2-4.4" />
        </svg>
      );
    case 'expand_more':
      return (
        <svg {...props}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8" />
        </svg>
      );
  }
}

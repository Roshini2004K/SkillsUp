/**
 * Custom duotone SVG icons for each academic stream in the Academic Diversity showcase.
 * Uses `currentColor` for primary strokes and soft translucent fills for depth.
 */
export default function DisciplineIcon({ stream, size = 26 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 28 28',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    'aria-hidden': 'true',
  };

  switch (stream) {
    case 'Engineering':
      return (
        <svg {...common}>
          <rect x="7" y="7" width="14" height="14" rx="3.5" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" />
          <rect x="10.5" y="10.5" width="7" height="7" rx="1.5" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.5" />
          <path d="M11 3.5V7M17 3.5V7M11 21V24.5M17 21V24.5M3.5 11H7M3.5 17H7M21 11H24.5M21 17H24.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'Science':
      return (
        <svg {...common}>
          <path d="M11 4.5H17M12 4.5V9.8L6.8 19.2C5.9 20.8 7 22.8 8.9 22.8H19.1C21 22.8 22.1 20.8 21.2 19.2L16 9.8V4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8.5 16.5H19.5L21 19.2C21.7 20.5 20.8 22.2 19.2 22.2H8.8C7.2 22.2 6.3 20.5 7 19.2L8.5 16.5Z" fill="currentColor" fillOpacity="0.2" />
          <circle cx="12" cy="18.5" r="1.1" fill="currentColor" />
          <circle cx="16.2" cy="19.5" r="1.3" fill="currentColor" />
          <circle cx="14.5" cy="14" r="1" fill="currentColor" />
        </svg>
      );

    case 'Management':
      return (
        <svg {...common}>
          <rect x="4" y="8.5" width="20" height="14.5" rx="3.5" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" />
          <path d="M10 8.5V6.5C10 5.4 10.9 4.5 12 4.5H16C17.1 4.5 18 5.4 18 6.5V8.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M4 13.5C7.2 15.2 10.6 16 14 16C17.4 16 20.8 15.2 24 13.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <rect x="12.2" y="14.2" width="3.6" height="3" rx="1" fill="currentColor" />
        </svg>
      );

    case 'Commerce':
      return (
        <svg {...common}>
          <path d="M4.5 10.5L14 4.5L23.5 10.5H4.5Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M7.5 13V20.5M11.8 13V20.5M16.2 13V20.5M20.5 13V20.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M4 23H24" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="14" cy="8.2" r="1" fill="currentColor" />
        </svg>
      );

    case 'Medical':
      return (
        <svg {...common}>
          <path d="M14 23.2C14 23.2 4.5 17.5 4.5 10.6C4.5 7.3 7 4.8 10.1 4.8C12 4.8 13.4 5.7 14 6.9C14.6 5.7 16 4.8 17.9 4.8C21 4.8 23.5 7.3 23.5 10.6C23.5 17.5 14 23.2 14 23.2Z" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M7.5 13.5H10.8L12.5 10.2L14.8 16.2L16.7 12.5L18 13.5H20.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'Design':
      return (
        <svg {...common}>
          <path d="M14 4.5C8.6 4.5 4.5 8.5 4.5 13.7C4.5 18.8 8.5 22.8 13.3 22.8C14.8 22.8 15.8 21.8 15.8 20.5C15.8 19.9 15.5 19.4 15.2 19C14.9 18.6 14.7 18.1 14.8 17.6C15 16.7 15.8 16.2 16.8 16.2H18.8C21.6 16.2 23.5 14.2 23.5 11.7C23.5 7.6 19.3 4.5 14 4.5Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="9.2" cy="12" r="1.35" fill="currentColor" />
          <circle cx="12.5" cy="8.8" r="1.35" fill="currentColor" />
          <circle cx="17.2" cy="9.4" r="1.35" fill="currentColor" />
          <circle cx="19.5" cy="12.8" r="1.2" fill="currentColor" />
        </svg>
      );

    case 'Arts':
      return (
        <svg {...common}>
          <path d="M4.5 6.5C4.5 5.4 5.4 4.5 6.5 4.5H11C12.7 4.5 14 5.8 14 7.5V22.5C14 21.4 12.9 20.5 11.5 20.5H6.5C5.4 20.5 4.5 19.6 4.5 18.5V6.5Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M23.5 6.5C23.5 5.4 22.6 4.5 21.5 4.5H17C15.3 4.5 14 5.8 14 7.5V22.5C14 21.4 15.1 20.5 16.5 20.5H21.5C22.6 20.5 23.5 19.6 23.5 18.5V6.5Z" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M7.8 9.5H10.8M7.8 13H10.8M17.2 9.5H20.2M17.2 13H20.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case 'Law':
      return (
        <svg {...common}>
          <path d="M14 4.5V22.5M8.5 22.5H19.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M6.5 8.2H21.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M7.5 8.5L4.5 15C4.5 16.7 6 18 7.8 18C9.6 18 11 16.7 11 15L8 8.5" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M20 8.5L17 15C17 16.7 18.4 18 20.2 18C22 18 23.5 16.7 23.5 15L20.5 8.5" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );

    default:
      return (
        <svg {...common}>
          <rect x="5" y="5" width="18" height="18" rx="4" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" />
          <path d="M9.5 14H18.5M14 9.5V18.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
}

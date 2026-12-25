import { forwardRef } from 'react';

/**
 * Accessible authentication alert banner with icon support and ref forwarding for auto-scroll.
 */
const AuthAlert = forwardRef(function AuthAlert(
  { variant = 'error', message = '', children = null, style = {} },
  ref
) {
  if (!message && !children) return null;

  const isError = variant === 'error';
  const isWarn = variant === 'warn';
  const bg = isError ? '#fef2f2' : isWarn ? '#fffbeb' : '#f0fdf4';
  const border = isError ? '#fecaca' : isWarn ? '#fde68a' : '#bbf7d0';
  const color = isError ? '#991b1b' : isWarn ? '#92400e' : '#166534';

  return (
    <div
      ref={ref}
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      tabIndex={-1}
      className="sp-auth-banner"
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.6rem',
        padding: '0.72rem 0.9rem',
        borderRadius: '10px',
        background: bg,
        border: `1px solid ${border}`,
        color,
        fontSize: '0.84rem',
        lineHeight: 1.45,
        marginBottom: '0.85rem',
        outline: 'none',
        ...style,
      }}
    >
      <span aria-hidden="true" style={{ flexShrink: 0, marginTop: '1px', display: 'inline-flex' }}>
        {isError ? (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        ) : isWarn ? (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        ) : (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
        )}
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        {message && <div style={{ fontWeight: 600 }}>{message}</div>}
        {children}
      </div>
    </div>
  );
});

export default AuthAlert;

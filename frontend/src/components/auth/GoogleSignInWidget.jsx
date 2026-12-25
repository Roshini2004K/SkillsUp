import { useEffect, useRef, useState } from 'react';

export function loadGoogleIdentityScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve(window.google.accounts.id);
      return;
    }
    const existing = document.querySelector('script[data-sp-gsi="true"]');
    if (existing) {
      if (existing.dataset.spGsiState === 'error') {
        existing.remove();
      } else if (existing.dataset.spGsiState === 'loaded') {
        if (window.google?.accounts?.id) {
          resolve(window.google.accounts.id);
        } else {
          reject(new Error('Google Identity Services unavailable.'));
        }
        return;
      } else {
        existing.addEventListener('load', () => resolve(window.google?.accounts?.id), { once: true });
        existing.addEventListener('error', () => reject(new Error('Failed to load Google Identity Services.')), { once: true });
        return;
      }
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.spGsi = 'true';
    script.dataset.spGsiState = 'loading';
    script.onload = () => {
      script.dataset.spGsiState = 'loaded';
      resolve(window.google?.accounts?.id);
    };
    script.onerror = () => {
      script.dataset.spGsiState = 'error';
      reject(new Error('Failed to load Google Identity Services.'));
    };
    document.head.appendChild(script);
  });
}

export default function GoogleSignInWidget({
  clientId,
  configured,
  onCredential,
  disabled = false,
  label = 'Continue with Google',
}) {
  const containerRef = useRef(null);
  const [gsiReady, setGsiReady] = useState(false);
  const [gsiError, setGsiError] = useState('');

  useEffect(() => {
    if (!configured || !clientId || !containerRef.current) return undefined;
    let active = true;
    setGsiError('');
    loadGoogleIdentityScript()
      .then((gsi) => {
        if (!active || !gsi || !containerRef.current) return;
        try {
          gsi.initialize({
            client_id: clientId,
            callback: (resp) => {
              if (resp?.credential) {
                onCredential(resp.credential);
              } else {
                setGsiError('Google authentication did not return a valid credential.');
              }
            },
          });
          containerRef.current.innerHTML = '';
          const widgetWidth = Math.min(360, Math.max(240, (containerRef.current.clientWidth || 360) - 8));
          gsi.renderButton(containerRef.current, {
            theme: 'outline',
            size: 'large',
            width: widgetWidth,
            text: label.toLowerCase().includes('sign in') ? 'signin_with' : 'continue_with',
          });
          setGsiReady(true);
        } catch {
          setGsiReady(false);
          setGsiError('Google Sign-In failed to initialize for this origin.');
        }
      })
      .catch((err) => {
        if (!active) return;
        setGsiReady(false);
        setGsiError(err?.message || 'Google Sign-In failed to load.');
      });
    return () => {
      active = false;
    };
  }, [clientId, configured, label, onCredential]);

  if (!configured) {
    return (
      <div
        className="sp-auth-notice sp-auth-notice-muted"
        role="status"
        style={{
          padding: '0.85rem 1rem',
          borderRadius: '0.75rem',
          background: '#f8fafc',
          border: '1px dashed #cbd5e1',
          fontSize: '0.86rem',
          color: '#475569',
        }}
      >
        <div style={{ fontWeight: 700, color: '#1e293b', marginBottom: '0.2rem' }}>{label}</div>
        <div>
          Google Sign-In is not configured on this server yet (<code>GOOGLE_CLIENT_ID</code> is unset in{' '}
          <code>backend/.env</code>).
        </div>
      </div>
    );
  }

  return (
    <div style={{ opacity: disabled ? 0.6 : 1, pointerEvents: disabled ? 'none' : 'auto' }}>
      <div ref={containerRef} style={{ display: 'flex', justifyContent: 'center', minHeight: '44px' }} />
      {!gsiReady && !gsiError && (
        <div style={{ fontSize: '0.82rem', color: '#64748b', textAlign: 'center', marginTop: '0.35rem' }}>
          Loading Google Sign-In...
        </div>
      )}
      {gsiError && (
        <div className="sp-auth-alert sp-auth-alert-error" role="alert" style={{ marginTop: '0.5rem' }}>
          {gsiError}
        </div>
      )}
    </div>
  );
}

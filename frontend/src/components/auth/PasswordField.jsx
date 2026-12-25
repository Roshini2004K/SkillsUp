import { useMemo, useState } from 'react';

export function evaluatePasswordStrength(password = '') {
  const checks = {
    length: password.length >= 8,
    letter: /[A-Za-z]/.test(password),
    number: /\d/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };
  const score = Object.values(checks).filter(Boolean).length;
  let label = 'Too short';
  let color = '#dc2626';
  if (score === 2) {
    label = 'Fair';
    color = '#d97706';
  } else if (score === 3) {
    label = 'Good';
    color = '#2563eb';
  } else if (score === 4) {
    label = 'Strong';
    color = '#15803d';
  }
  return { checks, score, label, color, valid: checks.length && checks.letter && checks.number };
}

/**
 * Accessible password input with Show/Hide toggle and optional live strength feedback.
 */
export default function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder = '••••••••',
  autoComplete = 'current-password',
  required = true,
  showStrength = false,
  errorText = '',
  helperText = '',
}) {
  const [visible, setVisible] = useState(false);
  const strength = useMemo(() => evaluatePasswordStrength(value), [value]);

  return (
    <div className="sp-portal-field">
      {label && <label htmlFor={id}>{label}</label>}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          required={required}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(errorText)}
          aria-describedby={errorText ? `${id}-error` : undefined}
          style={{
            width: '100%',
            paddingRight: '4.5rem',
            ...(errorText
              ? { borderColor: '#dc2626', boxShadow: '0 0 0 3px rgba(220, 38, 38, 0.12)' }
              : {}),
          }}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Hide ${label || 'password'}` : `Show ${label || 'password'}`}
          aria-pressed={visible}
          style={{
            position: 'absolute',
            right: '0.5rem',
            background: 'transparent',
            border: '1px solid #cbd5e1',
            borderRadius: '0.375rem',
            padding: '0.2rem 0.5rem',
            fontSize: '0.75rem',
            fontWeight: 600,
            color: '#475569',
            cursor: 'pointer',
          }}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>

      {showStrength && value.length > 0 && (
        <div style={{ marginTop: '0.4rem' }} aria-live="polite">
          <div style={{ display: 'flex', gap: '4px', height: '4px', marginBottom: '0.25rem' }}>
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                style={{
                  flex: 1,
                  borderRadius: '999px',
                  background: strength.score >= step ? strength.color : '#e2e8f0',
                  transition: 'background 0.2s ease',
                }}
              />
            ))}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#475569', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.25rem' }}>
            <span style={{ fontWeight: 600, color: strength.color }}>Strength: {strength.label}</span>
            <span>8+ chars, letter &amp; number required</span>
          </div>
        </div>
      )}

      {helperText && !errorText && (
        <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '0.25rem' }}>{helperText}</div>
      )}
      {errorText && (
        <div style={{ fontSize: '0.78rem', color: '#b91c1c', marginTop: '0.25rem', fontWeight: 500 }}>{errorText}</div>
      )}
    </div>
  );
}

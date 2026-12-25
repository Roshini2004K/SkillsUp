import { useRef } from 'react';

/**
 * Accessible 6-digit OTP input with keyboard navigation and full paste support.
 */
export default function OtpCodeInput({
  id = 'otp-input',
  value = '',
  onChange,
  disabled = false,
  label = '6-digit verification code',
  errorText = '',
}) {
  const inputsRef = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');

  const updateAt = (index, nextChar) => {
    const clean = nextChar.replace(/\D/g, '');
    if (clean.length > 1) {
      const sliced = clean.slice(0, 6);
      onChange(sliced);
      const focusIdx = Math.min(5, sliced.length);
      inputsRef.current[focusIdx]?.focus();
      return;
    }
    const arr = [...digits];
    arr[index] = clean;
    onChange(arr.join(''));
    if (clean && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      e.preventDefault();
      const arr = [...digits];
      arr[index - 1] = '';
      onChange(arr.join(''));
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputsRef.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault();
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6);
    if (pasted) {
      e.preventDefault();
      onChange(pasted);
      const focusIdx = Math.min(5, pasted.length);
      inputsRef.current[focusIdx]?.focus();
    }
  };

  return (
    <div>
      <div role="group" aria-label={label} style={{ display: 'flex', gap: '0.45rem', flexWrap: 'nowrap' }}>
        {digits.map((d, idx) => (
          <input
            key={idx}
            ref={(el) => {
              inputsRef.current[idx] = el;
            }}
            id={idx === 0 ? id : `${id}-${idx}`}
            type="text"
            inputMode="numeric"
            autoComplete={idx === 0 ? 'one-time-code' : 'off'}
            maxLength={6}
            disabled={disabled}
            value={d}
            aria-label={`${label} digit ${idx + 1}`}
            aria-invalid={Boolean(errorText)}
            onChange={(e) => updateAt(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            onPaste={handlePaste}
            style={{
              width: '2.55rem',
              maxWidth: '100%',
              flex: '1 1 2.2rem',
              height: '2.85rem',
              textAlign: 'center',
              fontSize: '1.15rem',
              fontWeight: 700,
              borderRadius: '0.6rem',
              border: errorText ? '1.5px solid #dc2626' : '1.5px solid #cbd5e1',
              boxShadow: errorText ? '0 0 0 3px rgba(220, 38, 38, 0.12)' : 'none',
              background: disabled ? '#f1f5f9' : '#ffffff',
              color: '#0f172a',
            }}
          />
        ))}
      </div>
      {errorText && (
        <div role="alert" style={{ fontSize: '0.77rem', color: '#dc2626', marginTop: '0.3rem', fontWeight: 500 }}>
          {errorText}
        </div>
      )}
    </div>
  );
}

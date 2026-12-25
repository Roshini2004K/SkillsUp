export const COUNTRY_PHONE_OPTIONS = [
  { code: 'IN', dial: '+91', label: 'India (+91)' },
  { code: 'US', dial: '+1', label: 'United States (+1)' },
  { code: 'CA', dial: '+1', label: 'Canada (+1)' },
  { code: 'GB', dial: '+44', label: 'United Kingdom (+44)' },
  { code: 'AE', dial: '+971', label: 'UAE (+971)' },
  { code: 'SG', dial: '+65', label: 'Singapore (+65)' },
  { code: 'AU', dial: '+61', label: 'Australia (+61)' },
  { code: 'DE', dial: '+49', label: 'Germany (+49)' },
  { code: 'FR', dial: '+33', label: 'France (+33)' },
  { code: 'MY', dial: '+60', label: 'Malaysia (+60)' },
  { code: 'SA', dial: '+966', label: 'Saudi Arabia (+966)' },
  { code: 'NP', dial: '+977', label: 'Nepal (+977)' },
  { code: 'BD', dial: '+880', label: 'Bangladesh (+880)' },
  { code: 'LK', dial: '+94', label: 'Sri Lanka (+94)' },
];

export default function CountryPhoneField({
  idPrefix = 'phone',
  countryCode = 'IN',
  onCountryChange,
  phone = '',
  onPhoneChange,
  disabled = false,
  label = 'Mobile number',
  required = true,
  errorText = '',
}) {
  return (
    <div className="sp-portal-field">
      <label htmlFor={`${idPrefix}-number`}>{label}</label>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <select
          id={`${idPrefix}-country`}
          aria-label="Country code"
          value={countryCode}
          disabled={disabled}
          onChange={(e) => onCountryChange(e.target.value)}
          style={{ width: '8.75rem', flexShrink: 0 }}
        >
          {COUNTRY_PHONE_OPTIONS.map((opt) => (
            <option key={opt.code} value={opt.code}>
              {opt.label}
            </option>
          ))}
        </select>
        <input
          id={`${idPrefix}-number`}
          type="tel"
          required={required}
          disabled={disabled}
          value={phone}
          onChange={(e) => onPhoneChange(e.target.value)}
          placeholder="98765 43210"
          autoComplete="tel-national"
          aria-invalid={Boolean(errorText)}
          aria-describedby={errorText ? `${idPrefix}-error` : undefined}
          style={{
            flex: 1,
            minWidth: 0,
            ...(errorText
              ? { borderColor: '#dc2626', boxShadow: '0 0 0 3px rgba(220, 38, 38, 0.12)' }
              : {}),
          }}
        />
      </div>
      {errorText && (
        <div id={`${idPrefix}-error`} role="alert" style={{ fontSize: '0.77rem', color: '#dc2626', marginTop: '0.25rem', fontWeight: 500 }}>
          {errorText}
        </div>
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { PROGRAMS } from '../data/programs';
import { CALL_TIMES, COUNTRIES } from '../data/sections';

async function submitCallbackRequest(formData) {
  // Placeholder async request — replace with real endpoint when backend is connected
  await new Promise((resolve) => setTimeout(resolve, 900));
  return { ok: true, data: Object.fromEntries(formData.entries()) };
}

export default function ApplySection({ selectedProgramTitle }) {
  const [submitState, setSubmitState] = useState('idle'); // 'idle' | 'loading' | 'success' | 'error'
  const [statusMessage, setStatusMessage] = useState('');
  const [programChoice, setProgramChoice] = useState(selectedProgramTitle || PROGRAMS[0].title);
  const resetTimerRef = useRef(null);

  useEffect(() => {
    if (selectedProgramTitle) {
      setProgramChoice(selectedProgramTitle);
    }
  }, [selectedProgramTitle]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitState === 'loading') return;

    const form = e.currentTarget;
    const formData = new FormData(form);

    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }

    setSubmitState('loading');

    try {
      const response = await submitCallbackRequest(formData);
      if (!response?.ok) {
        throw new Error('Callback submission failed');
      }
      setSubmitState('success');
      setStatusMessage('Thank you. An advisor will call you soon. (Demo form: nothing was sent.)');
      form.reset();

      resetTimerRef.current = setTimeout(() => {
        setSubmitState('idle');
        resetTimerRef.current = null;
      }, 2000);
    } catch {
      setSubmitState('error');
    }
  };

  return (
    <section className="cta" id="apply">
      <div className="wrap two">
        <div>
          <div className="eyebrow">Talk to an advisor</div>
          <h2>Ready to start? Let’s plan your next step.</h2>
          <p className="sub">
            Share your details and an advisor will call you at a time that suits you. No obligation.
          </p>
          <p style={{ marginTop: 22 }}>
            <a className="btn ghost" href="#apply">
              Chat on WhatsApp
            </a>
          </p>
        </div>

        <form className="form" id="frm" onSubmit={handleSubmit}>
          <label>
            Full name
            <input name="fullName" required placeholder="Your name" />
          </label>
          <label>
            Email
            <input name="email" type="email" required placeholder="you@email.com" />
          </label>
          <label>
            Country
            <select name="country" required defaultValue="">
              <option value="">Select</option>
              {COUNTRIES.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </select>
          </label>
          <label>
            Phone
            <input name="phone" type="tel" required placeholder="+00 000 000 0000" />
          </label>
          <label>
            Program of interest
            <select
              name="program"
              id="pi"
              value={programChoice}
              onChange={(e) => setProgramChoice(e.target.value)}
            >
              {PROGRAMS.map((p) => (
                <option key={p.id} value={p.title}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Best time to call
            <select name="callTime" defaultValue={CALL_TIMES[0]}>
              {CALL_TIMES.map((time) => (
                <option key={time} value={time}>
                  {time}
                </option>
              ))}
            </select>
          </label>
          <button
            className={`btn pri full submit-btn${
              submitState === 'success' ? ' is-success' : ''
            }${submitState === 'loading' ? ' is-loading' : ''}`}
            type="submit"
            disabled={submitState === 'loading'}
            aria-busy={submitState === 'loading'}
            aria-live="polite"
          >
            {submitState === 'loading' && (
              <>
                <svg className="btn-ic spin" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 3a9 9 0 1 0 9 9" />
                </svg>
                <span>Sending</span>
              </>
            )}
            {submitState === 'success' && (
              <>
                <svg className="btn-ic" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 12l5 5l10 -10" />
                </svg>
                <span>Requested</span>
              </>
            )}
            {submitState === 'error' && <span>Try again</span>}
            {submitState === 'idle' && <span>Request a call back</span>}
          </button>
          <div className={`ok full${statusMessage ? ' show' : ''}`} id="ok" role="status">
            {statusMessage}
          </div>
        </form>
      </div>
    </section>
  );
}

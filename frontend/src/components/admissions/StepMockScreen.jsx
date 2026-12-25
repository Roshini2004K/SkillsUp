import { useEffect, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { Link } from 'react-router-dom';
import AnimatedButton from './AnimatedButton';

const SAMPLE_NAME = 'Priya Sharma';
const SAMPLE_EMAIL = 'priya@example.com';

function RegisterScreen({ revealed }) {
  const reducedMotion = useReducedMotion();
  const [nameText, setNameText] = useState(reducedMotion ? SAMPLE_NAME : '');
  const [emailText, setEmailText] = useState(reducedMotion ? SAMPLE_EMAIL : '');
  const [activeField, setActiveField] = useState(reducedMotion ? 'done' : 'name');

  useEffect(() => {
    if (reducedMotion) {
      setNameText(SAMPLE_NAME);
      setEmailText(SAMPLE_EMAIL);
      setActiveField('done');
      return undefined;
    }
    if (!revealed) return undefined;

    let cancelled = false;
    let timer = null;
    let nIdx = 0;
    let eIdx = 0;

    setNameText('');
    setEmailText('');
    setActiveField('name');

    const typeEmail = () => {
      if (cancelled) return;
      eIdx += 1;
      setEmailText(SAMPLE_EMAIL.slice(0, eIdx));
      if (eIdx < SAMPLE_EMAIL.length) {
        timer = window.setTimeout(typeEmail, 58);
      } else {
        setActiveField('email-done');
      }
    };

    const typeName = () => {
      if (cancelled) return;
      nIdx += 1;
      setNameText(SAMPLE_NAME.slice(0, nIdx));
      if (nIdx < SAMPLE_NAME.length) {
        timer = window.setTimeout(typeName, 65);
      } else {
        setActiveField('email');
        timer = window.setTimeout(typeEmail, 240);
      }
    };

    timer = window.setTimeout(typeName, 360);

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [revealed, reducedMotion]);

  return (
    <div className="adm-screen adm-screen--register">
      <div className="adm-screen-top">
        <span className="adm-screen-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="adm-screen-caption">Create account</span>
      </div>

      <div className="adm-mock-field">
        <span className="adm-mock-label">Full name</span>
        <div className="adm-mock-input">
          <span>{nameText}</span>
          {activeField === 'name' && !reducedMotion && <span className="adm-caret" aria-hidden="true" />}
        </div>
      </div>

      <div className="adm-mock-field">
        <span className="adm-mock-label">Email address</span>
        <div className="adm-mock-input">
          <span>{emailText}</span>
          {(activeField === 'email' || activeField === 'email-done') && !reducedMotion && (
            <span className="adm-caret" aria-hidden="true" />
          )}
        </div>
      </div>

      <div className="adm-hybrid-strip">
        <span className="adm-hybrid-tag">100% ONLINE</span>
        <span className="adm-hybrid-note">Online + campus sessions</span>
      </div>

      <AnimatedButton variant="orange" className="adm-mock-cta" showArrow={false} href="/register">
        Create account
      </AnimatedButton>
    </div>
  );
}

function UploadScreen({ revealed }) {
  const files = [
    { name: 'Degree certificate.pdf', status: 'done', delay: '220ms' },
    { name: 'Transcripts.pdf', status: 'done', delay: '440ms' },
    { name: 'Photo ID.jpg', status: 'progress', delay: '660ms' },
  ];

  return (
    <div className={`adm-screen adm-screen--upload${revealed ? ' is-live' : ''}`}>
      <div className="adm-screen-top">
        <span className="adm-screen-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="adm-screen-caption">Document upload</span>
      </div>

      <div className="adm-dropzone" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="adm-drop-ic">
          <path d="M12 16V5" />
          <path d="M7.5 9.5L12 5l4.5 4.5" />
          <path d="M4 18.5h16" />
        </svg>
        <span>Drop PDF or JPG files here</span>
      </div>

      <ul className="adm-files" aria-label="Example uploaded files">
        {files.map((file) => (
          <li key={file.name} className="adm-file-row" style={{ '--file-delay': file.delay }}>
            <span className="adm-file-name">{file.name}</span>
            {file.status === 'done' ? (
              <span className="adm-file-check" aria-label="Uploaded">
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M3.5 8.2l3 3 6-6.2" />
                </svg>
              </span>
            ) : (
              <span className="adm-file-prog" aria-label="Uploading">
                <i />
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PaymentScreen({ revealed }) {
  return (
    <div className={`adm-screen adm-screen--payment${revealed ? ' is-live' : ''}`}>
      <div className="adm-screen-top">
        <span className="adm-screen-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="adm-screen-caption">Choose a fee plan</span>
      </div>

      <div className="adm-plan-list">
        <div className="adm-plan-opt">
          <span className="adm-radio" aria-hidden="true" />
          <div className="adm-plan-copy">
            <strong>Pay in full</strong>
            <span>Single payment before term starts</span>
          </div>
        </div>

        <div className="adm-plan-opt is-selected">
          <span className="adm-radio is-checked" aria-hidden="true">
            <i />
          </span>
          <div className="adm-plan-copy">
            <strong>Pay in instalments</strong>
            <span>Instalment schedule · subject to eligibility</span>
          </div>
          <span className="adm-plan-pill">Popular</span>
        </div>
      </div>

      <AnimatedButton variant="black" className="adm-mock-cta" href="/fees">
        Continue to payment
      </AnimatedButton>
    </div>
  );
}

function WelcomeScreen({ revealed }) {
  return (
    <div className={`adm-screen adm-screen--welcome${revealed ? ' is-live' : ''}`}>
      <div className="adm-welcome-head">
        <span className="adm-welcome-tick" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M5.5 12.5l4.2 4.2L18.5 7.5" />
          </svg>
        </span>
        <div>
          <strong className="adm-welcome-title">Welcome to SkillsPath</strong>
          <span className="adm-welcome-sub">Your LearnSpace account is ready</span>
        </div>
      </div>

      <div className="adm-session-list">
        <div className="adm-session-row">
          <div>
            <strong>Live online class</strong>
            <span>LearnSpace · Tonight, 7:00 PM</span>
          </div>
          <Link to="/student/courses" className="adm-session-btn is-join">
            Join
          </Link>
        </div>

        <div className="adm-session-row">
          <div>
            <strong>Campus orientation</strong>
            <span>Partner centre · Weekend session</span>
          </div>
          <Link to="/admissions" className="adm-session-btn is-view">
            View
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function StepMockScreen({ type, revealed }) {
  return (
    <div className={`adm-screen-wrap${revealed ? ' is-revealed' : ''}`}>
      {type === 'register' && <RegisterScreen revealed={revealed} />}
      {type === 'upload' && <UploadScreen revealed={revealed} />}
      {type === 'payment' && <PaymentScreen revealed={revealed} />}
      {type === 'welcome' && <WelcomeScreen revealed={revealed} />}
    </div>
  );
}

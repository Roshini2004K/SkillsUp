import { useEffect, useRef, useState } from 'react';
import { QUICK_SEARCHES, SEARCH_SECTIONS } from '../data/navigation';
import { usePlatform } from '../context/PlatformContext';
import { formatCurrencyAmount } from '../services/countryCurrencyService';
import { coursesService, usePublishedCourses } from '../services/domainServices';
import { useReducedMotion } from '../hooks/useReducedMotion';

const TYPEWRITER_PHRASES = [
  'MBA in Finance',
  'PG Diploma in Data Analytics',
  'Executive MBA',
  'Fees and EMI',
];

export default function SearchOverlay({
  isOpen,
  query,
  onQueryChange,
  onClose,
  onSelectProgram,
  onSelectSection,
  containerRef,
}) {
  const { countryCode } = usePlatform();
  const { courses } = usePublishedCourses();
  const inputRef = useRef(null);
  const resultsRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const [placeholderText, setPlaceholderText] = useState('');

  // Auto-focus input after opening
  useEffect(() => {
    if (!isOpen) return;
    const id = setTimeout(() => {
      inputRef.current?.focus();
    }, 120);
    return () => clearTimeout(id);
  }, [isOpen]);

  // Typewriter placeholder loop: only runs while search is open
  useEffect(() => {
    if (!isOpen) {
      setPlaceholderText('');
      return;
    }

    if (reducedMotion) {
      setPlaceholderText(TYPEWRITER_PHRASES[0]);
      return;
    }

    let phraseIndex = 0;
    let charIndex = 0;
    let deleting = false;
    let timerId = null;

    const step = () => {
      const phrase = TYPEWRITER_PHRASES[phraseIndex];

      if (!deleting) {
        charIndex += 1;
        setPlaceholderText(`${phrase.slice(0, charIndex)}|`);
        if (charIndex >= phrase.length) {
          deleting = true;
          timerId = setTimeout(step, 1200);
        } else {
          timerId = setTimeout(step, 80);
        }
      } else {
        charIndex -= 1;
        setPlaceholderText(`${phrase.slice(0, charIndex)}|`);
        if (charIndex <= 0) {
          deleting = false;
          phraseIndex = (phraseIndex + 1) % TYPEWRITER_PHRASES.length;
          timerId = setTimeout(step, 180);
        } else {
          timerId = setTimeout(step, 35);
        }
      }
    };

    setPlaceholderText('|');
    timerId = setTimeout(step, 180);

    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, [isOpen, reducedMotion]);

  // Close when clicking outside navbar search container (toggle + input + results)
  useEffect(() => {
    if (!isOpen) return;
    const onMouseDown = (e) => {
      const host = containerRef?.current;
      if (host && !host.contains(e.target)) {
        onClose(true);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [isOpen, onClose, containerRef]);

  const trimmed = query.trim().toLowerCase();
  const tokens = trimmed ? trimmed.split(/\s+/) : [];

  const matchedPrograms = trimmed
    ? courses
        .filter((p) =>
          tokens.every((t) =>
            `${p.title} ${p.field} ${p.level} ${p.degree || ''} ${p.university || ''}`
              .toLowerCase()
              .includes(t)
          )
        )
        .slice(0, 5)
    : [];

  const matchedSections = trimmed
    ? SEARCH_SECTIONS.filter((s) =>
        tokens.every((t) => s.label.toLowerCase().includes(t))
      ).slice(0, 4)
    : [];

  const handleInputKeyDown = (e) => {
    if (e.key === 'Enter') {
      const firstResult = resultsRef.current?.querySelector('.ri');
      if (firstResult) firstResult.click();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const firstButton = resultsRef.current?.querySelector('button');
      if (firstButton) firstButton.focus();
    }
  };

  const handleResultsKeyDown = (e) => {
    const buttons = [...(resultsRef.current?.querySelectorAll('button') || [])];
    const idx = buttons.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      (buttons[idx + 1] || buttons[0])?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (idx <= 0) {
        inputRef.current?.focus();
      } else {
        buttons[idx - 1]?.focus();
      }
    }
  };

  return (
    <div className={`swrap${isOpen ? ' open' : ''}`}>
      <div className="sbox" id="sbox" role="search">
        <input
          ref={inputRef}
          id="sq"
          type="search"
          placeholder={placeholderText}
          aria-label="Search the site"
          autoComplete="off"
          tabIndex={isOpen ? 0 : -1}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={handleInputKeyDown}
        />
      </div>

      <div
        ref={resultsRef}
        className="sres"
        id="sres"
        aria-live="polite"
        onKeyDown={handleResultsKeyDown}
      >
        {!trimmed ? (
          <>
            <div className="sh">Popular searches</div>
            <div className="sq">
              {QUICK_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  className="tab"
                  tabIndex={isOpen ? 0 : -1}
                  onClick={() => {
                    onQueryChange(term);
                    inputRef.current?.focus();
                  }}
                >
                  {term}
                </button>
              ))}
            </div>
          </>
        ) : matchedPrograms.length || matchedSections.length ? (
          <>
            {matchedPrograms.length > 0 && (
              <>
                <div className="sh">Programs</div>
                {matchedPrograms.map((program) => (
                  <button
                    key={program.id}
                    type="button"
                    className="ri"
                    tabIndex={isOpen ? 0 : -1}
                    onClick={() => {
                      onSelectProgram(program);
                      onClose(true);
                    }}
                  >
                    <b>{program.title}</b>
                    <small>
                      {program.months} months ·{' '}
                      {formatCurrencyAmount(
                        coursesService.getCoursePriceForCountry(program, countryCode).totalFee,
                        countryCode
                      )}
                    </small>
                  </button>
                ))}
              </>
            )}
            {matchedSections.length > 0 && (
              <>
                <div className="sh">Sections</div>
                {matchedSections.map((section) => (
                  <button
                    key={section.label}
                    type="button"
                    className="ri"
                    tabIndex={isOpen ? 0 : -1}
                    onClick={() => {
                      onSelectSection(section.href);
                      onClose(true);
                    }}
                  >
                    <b>{section.label}</b>
                    <small>Go to section</small>
                  </button>
                ))}
              </>
            )}
          </>
        ) : (
          <div className="sn">
            No matches for “{trimmed}”. Try “MBA”, “analytics” or “fees”.
          </div>
        )}
      </div>
    </div>
  );
}
